package com.spartanlabs.webtools.udp

import org.slf4j.LoggerFactory

/**
 * The reliable-ordered channel's orchestrator: wires [ReliableRetransmitBuffer]
 * (send side), [ReliableReorderBuffer] (receive side), and
 * [ReliableRtoEstimator] (RTO) together into the `sendReliable` /
 * `onInboundDatagram` / `onRetransmitTick` seam that [HandshakeCoordinator]
 * (server side) and [MultiConnectionUDPClient] (client side) drive against the
 * real socket. Entirely socket-free itself: outbound bytes go through the
 * injected [sendRaw], and this engine never creates a retransmit-tick executor
 * of its own - [onRetransmitTick] is shaped as `() -> Unit` precisely so each
 * side can hand `engine::onRetransmitTick` straight to
 * `PeriodicSchedule.scheduleTick(key, DEFAULT_RETRANSMIT_TICK_MILLIS, tick)`.
 *
 * `@Synchronized` throughout, same discipline as [LinkQualityTracker]. The
 * engine is the sole entry point into its sub-buffers, so lock order is
 * always engine -> buffer, never reversed - no deadlock risk.
 *
 * @param sendRaw puts one already-framed datagram on the wire; its [Result]
 * is inspected but never propagated out of this engine - a failed send here
 * is logged and left for the next retransmit tick to retry
 * @param warningLimit bounds the warnings of [onInboundDatagram]; shared with the engine's owner
 * @param windowSize the fixed in-flight window, shared with the receive-side
 * reorder window (design doc OD-3 - unifying them is what structurally
 * prevents the stale-ring-slot bug [ReliableRetransmitBuffer] documents).
 * Exposed as a read-only property so a caller can report [windowSize] as the
 * in-flight count of a [ReliableWindowFullException] on [SendOutcome.WindowFull]
 * - the window being full means exactly this many messages are unacked.
 * @param rtoFloorMillis the minimum RTO [ReliableRtoEstimator] will ever return
 * @param rtoCapMillis the maximum RTO/backoff ceiling, shared by the estimator
 * and by [ReliableRetransmitBuffer]'s per-message backoff
 * @param channel the reliable channel id every frame this engine emits carries
 * @param nanoClock monotonic time source; injectable for deterministic tests
 */
@Suppress("LongParameterList")
internal class ReliableChannelEngine(
    private val sendRaw: (ByteArray) -> Result<Unit>,
    private val warningLimit: RepeatedWarningLimit,
    val windowSize: Int = 256,
    rtoFloorMillis: Long = 200L,
    private val rtoCapMillis: Long = 5_000L,
    private val channel: Byte = ReliableWireFormat.DEFAULT_RELIABLE_CHANNEL,
    private val nanoClock: () -> Long = System::nanoTime,
) {
    /** The outcome of [sendReliable]. */
    sealed interface SendOutcome {
        /** The message was buffered and put on the wire (or will be, on the next retransmit tick). */
        data class Accepted(val seq: Int) : SendOutcome

        /** The in-flight window is full; the caller should back off. */
        data object WindowFull : SendOutcome
    }

    private val retransmitBuffer = ReliableRetransmitBuffer(windowSize, nanoClock)
    private val reorderBuffer = ReliableReorderBuffer(windowSize)
    private val rtoEstimator = ReliableRtoEstimator(rtoFloorMillis, rtoCapMillis)

    // The RFC 1122 §4.2.3.2 delayed-ack guard: true whenever an 0xA0 has arrived (fresh or
    // duplicate) since this side last emitted an ack (piggybacked or standalone). Duplicates
    // MUST set this too - if our ack was lost, the peer's retransmit arrives as a duplicate, and
    // a guard keyed only on state change would never re-ack, wedging the peer forever.
    private var ackPending = false

    /**
     * Buffers [payload] for reliable delivery and, on acceptance, sends a
     * fresh `0xA0` frame immediately, piggybacking the current ack/bitfield
     * for the reverse direction.
     * @param payload the application message to send reliably
     * @return [SendOutcome.Accepted] with the assigned seq, or [SendOutcome.WindowFull]
     * if [windowSize] messages are already in flight
     */
    @Synchronized
    fun sendReliable(payload: ByteArray): SendOutcome =
        when (val offer = retransmitBuffer.offer(payload, rtoEstimator.currentRtoMillis(), nanoClock())) {
            is ReliableRetransmitBuffer.OfferResult.WindowFull -> SendOutcome.WindowFull
            is ReliableRetransmitBuffer.OfferResult.Accepted -> {
                val (ack, ackBitfield) = reorderBuffer.ackAndBitfield()
                sendRaw(ReliableWireFormat.reliableDataDatagram(offer.seq, ack, ackBitfield, payload, channel))
                    .onFailure {
                        // Already buffered - swallow and let the next onRetransmitTick retry it.
                        log.warn("Send of reliable seq {} failed, retrying on the next retransmit tick", offer.seq, it)
                    }
                ackPending = false // this 0xA0 piggybacks the current ack, whether or not the send itself succeeded
                SendOutcome.Accepted(offer.seq)
            }
        }

    /**
     * Feeds one inbound `0xA0`/`0xA1` datagram to the engine: ack/bitfield
     * processing always runs first (forwarding never-retransmitted samples to
     * the RTO estimator, per Karn's algorithm), then, for `0xA0`, the payload
     * is handed to the reorder buffer. Never throws - a malformed or
     * unrecognized [datagram] is logged as a warning through [warningLimit] and yields an empty list.
     *
     * Precondition: the caller has already screened [datagram]'s origin and channel byte -
     * this engine never reads the channel byte itself and has no origin of its own to check.
     * An `0xA0`/`0xA1` whose channel byte is not [ReliableWireFormat.DEFAULT_RELIABLE_CHANNEL]
     * must be dropped by the caller before it ever reaches here.
     * @param datagram one received datagram, tag byte included
     * @return every payload newly deliverable in order as of this call, oldest first
     */
    @Synchronized
    fun onInboundDatagram(datagram: ByteArray): List<ByteArray> =
        when (DatagramType.ofTagByte(datagram.getOrNull(0))) {
            DatagramType.RELIABLE_DATA -> {
                val header = ReliableWireFormat.reliableDataHeaderOf(datagram)
                val payload = ReliableWireFormat.reliablePayloadOf(datagram)
                if (header == null || payload == null) {
                    warningLimit.warn(
                        log, DatagramWarning.MALFORMED_RELIABLE_DATA, "Malformed 0xA0 reliable-data datagram, dropping",
                    )
                    emptyList()
                } else {
                    // Set unconditionally - including for a duplicate or out-of-window 0xA0 - so a
                    // lost ack's retransmit (which arrives as a duplicate) always re-arms a fresh
                    // ack, rather than wedging the peer forever (§3.6).
                    ackPending = true
                    applyAck(header.ack, header.ackBitfield)
                    val outcome = reorderBuffer.onReceive(header.seq, payload)
                    (outcome as? ReliableReorderBuffer.ReceiveOutcome.Delivered)?.messages.orEmpty()
                }
            }

            DatagramType.RELIABLE_ACK -> {
                val header = ReliableWireFormat.reliableAckHeaderOf(datagram)
                if (header == null) {
                    warningLimit.warn(
                        log, DatagramWarning.MALFORMED_RELIABLE_ACK, "Malformed 0xA1 reliable-ack datagram, dropping",
                    )
                } else {
                    applyAck(header.ack, header.ackBitfield)
                }
                emptyList()
            }

            else -> {
                warningLimit.warn(
                    log, DatagramWarning.UNRECOGNIZED_BY_ENGINE,
                    "Unrecognized or malformed datagram fed to the reliable engine, dropping",
                )
                emptyList()
            }
        }

    /** Removes every entry `(ack, ackBitfield)` covers, feeding never-retransmitted samples to the RTO estimator. */
    private fun applyAck(ack: Int, ackBitfield: Int) {
        retransmitBuffer.onAck(ack, ackBitfield, nanoClock())
            .forEach { sample -> rtoEstimator.onRttSample(sample.rttMillis) }
    }

    /**
     * Resends every in-flight entry whose RTO has elapsed (at most
     * [MAX_RETRANSMITS_PER_TICK] per call), each carrying the current
     * ack/bitfield, and clears [ackPending]. With nothing to resend but inbound
     * data still to acknowledge, sends one standalone `0xA1` instead and clears
     * [ackPending]. With neither, it sends nothing. [MultiConnectionUDPClient]
     * and [HandshakeCoordinator] hand it to [PeriodicSchedule.scheduleTick].
     */
    @Synchronized
    fun onRetransmitTick() {
        val due = retransmitBuffer.dueForRetransmit(nanoClock(), rtoCapMillis, MAX_RETRANSMITS_PER_TICK)
        val (ack, ackBitfield) = reorderBuffer.ackAndBitfield()
        if (due.isNotEmpty()) {
            due.forEach { entry ->
                sendRaw(ReliableWireFormat.reliableDataDatagram(entry.seq, ack, ackBitfield, entry.payload, channel))
                    .onFailure { log.warn("Retransmit of reliable seq {} failed", entry.seq, it) }
            }
            ackPending = false
        } else if (ackPending && (ack != SENTINEL_ACK || ackBitfield != SENTINEL_ACK_BITFIELD)) {
            sendRaw(ReliableWireFormat.reliableAckDatagram(ack, ackBitfield, channel))
                .onFailure { log.warn("Standalone reliable ack send failed", it) }
            ackPending = false
        }
    }

    /** Discards every in-flight and buffered message; per design doc §7.7, teardown drops un-acked data. */
    @Synchronized
    fun close() {
        retransmitBuffer.clear()
        reorderBuffer.clear()
        ackPending = false
    }

    companion object {
        private val log = LoggerFactory.getLogger(ReliableChannelEngine::class.java)

        // ReliableReorderBuffer.ackAndBitfield()'s documented pre-first-receipt sentinel.
        private const val SENTINEL_ACK = 0xFFFF
        private const val SENTINEL_ACK_BITFIELD = 0

        /** How often [onRetransmitTick] runs, in milliseconds. Retransmissions and standalone acks wait for it. */
        // Also how late a retransmission can be: 25% of the 200 ms RTO floor. A longer tick slows recovery from loss.
        const val DEFAULT_RETRANSMIT_TICK_MILLIS = 50L

        /** The most in-flight entries one [onRetransmitTick] call resends; the rest wait for the next tick. */
        // Bounds how long one tick holds the engine's lock, which the listener thread needs in onInboundDatagram.
        // A larger value can stall that thread longer when a peer with a full window stops answering.
        const val MAX_RETRANSMITS_PER_TICK = 32
    }
}
