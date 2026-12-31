package com.spartanlabs.webtools.udp

import org.slf4j.LoggerFactory
import java.net.InetSocketAddress

/**
 * The heart of [MultiConnectionUDPServer], with the socket pulled out behind
 * injected collaborators so it can be tested with no real I/O. It is seven things
 * at once:
 *
 * - the **handshake state machine** - an unframed `Iam` line is parsed once and
 *   routed. A **malformed** line (a missing or empty name, or a present-but-empty
 *   credential) is answered `REFUSED malformed` whatever the state of its origin:
 *   it never reaches [admit], registers nothing, supersedes nothing, fires no
 *   [onRegistered], and does not tear down, supersede or re-screen a registration
 *   its origin already holds (that registration's liveness stamp is still refreshed,
 *   as for every inbound datagram - see the liveness tracker below). A well-formed
 *   retransmit from a known origin just re-sends
 *   `REGISTERED 2` (no re-screening). A well-formed first `Iam` from a new origin is
 *   screened by [admit] before anything else; on [Admission.Refused] the server
 *   replies `REFUSED <reason>`, registers nothing, and does not fire [onRegistered].
 *   Otherwise it registers a [Connection] and replies `REGISTERED 2` (the accepted
 *   reply plus the framed-transport wire major); a first `Iam` from a name that is
 *   already registered under a different, now-stale origin (e.g. after a NAT
 *   rebind) supersedes it - but only once [admit] has admitted the newcomer, so a
 *   refused name-spoof cannot evict the incumbent - the stale registration is
 *   terminated and removed before the new one is added;
 * - the **inbound-datagram router** - [accept] classifies every datagram on its
 *   [DatagramType] tag (byte 0): a `0x80` keepalive (dropped), a `0x81`/`0x82`
 *   probe, or a `0x90` unreliable frame whose stripped payload is handed to the
 *   dispatch executor for the bound handler - only on channel `0x00`; a `0x90`,
 *   `0xA0` or `0xA1` on any other channel is dropped with a warning. An unframed
 *   `Iam` (byte 0 `< 0x80`) is routed by the handshake state machine above; any other unframed
 *   datagram is dropped with a warning (a pre-`2.0` sender);
 * - the [ClientChannel] implementation the connections it mints delegate to for
 *   sending, binding, and deregistering;
 * - the **liveness tracker** - when constructed with a positive
 *   [idleTimeoutMillis] it stamps [Registration.lastInboundAt] and clears the
 *   [Registration.timedOut] latch on every inbound datagram, and
 *   [sweepIdleConnections] reports connections idle beyond the threshold via
 *   `onDisconnect(_, TIMEOUT)`. It also routes the
 *   `SUPERSEDED` / `TERMINATED` reasons through the same callback;
 * - the **keepalive scheduler seam** - [scheduleKeepAlive] arms an idle-aware
 *   `0x80` keepalive timer per connection (refreshing off
 *   [Registration.lastOutboundAt], which [send] stamps once any keepalive is
 *   armed), cancelled on [deregister] or a same-name supersede;
 * - the **link-quality probe seam** - [scheduleProbe] arms a periodic `0x81`
 *   probe timer per connection (an 8-byte big-endian sequence), folds each
 *   `0x82` reply into the connection's [Registration.linkQuality] estimator,
 *   answers an inbound `0x81` from a registered origin with an `0x82`, and is
 *   cancelled on [deregister] or a same-name supersede;
 * - the **reliable-ordered channel seam** - an inbound `0xA0`/`0xA1` on channel
 *   `0x00` (one on any other channel is dropped before it reaches the engine), or a
 *   `sendReliable`/`bindReliable` call, lazily mints a per-connection
 *   [ReliableChannelEngine] and arms its `mcups-retransmit` tick
 *   ([reliableEngineFor]); delivered payloads reach [Registration.onReliable]
 *   via the dispatch executor, in order ([deliverReliable]); the engine is
 *   closed and its tick cancelled on [deregister] or a same-name supersede.
 *
 * @param newConnection builds the connection for a new client, given its name,
 * handshake origin, and the [ClientChannel] it should delegate to (always `this`)
 * @param sender sends raw bytes to a client endpoint; its [Result] is propagated
 * @param onRegistered invoked exactly once per newly registered client, after its
 * `REGISTERED 2` reply has been sent - never for a retransmitted handshake
 * @param admit the pre-accept screen for a first well-formed `Iam` from an unknown
 * origin, given the parsed name (never empty), origin, and opaque credential (`""`
 * only when the client sent none; a present-but-empty slot is malformed and never
 * reaches it). Invoked inline on the listener thread before any supersede or
 * registration; expected to return promptly. [Admission.Refused] short-circuits to a
 * `REFUSED <reason>` reply with nothing registered; a thrown exception drops the
 * handshake.
 * @param dispatch hands a block to the server's single-threaded dispatch executor
 * @param onDisconnect invoked when a registered connection stops being
 * addressable (`TIMEOUT` / `SUPERSEDED` / `TERMINATED`); called inline, so it is
 * expected to marshal onto the dispatch executor itself
 * @param idleTimeoutMillis idle threshold in milliseconds; `0`
 * disables liveness tracking entirely - no per-datagram refresh, no sweep
 * @param keepAliveSchedule the timer seam backing [scheduleKeepAlive] /
 * [cancelKeepAlive]; a [PeriodicScheduler] in production, a fake in tests
 * @param probeSchedule the timer seam backing [scheduleProbe] / [cancelProbe]; a
 * separate [PeriodicScheduler] instance in production, a fake in tests
 * @param retransmitSchedule the timer seam backing the per-connection reliable
 * retransmit tick ([reliableEngineFor]); a separate [PeriodicScheduler] instance
 * in production, a fake in tests
 * @param reliableMaxMessageBytes the configured reliable-message-size cap
 * ([ClientChannel.reliableMaxMessageBytes])
 * @param warningLimit bounds the repeated warnings of this coordinator and of every
 * [ReliableChannelEngine] it mints: the warnings for a dropped datagram, a malformed `Iam` and a
 * throwing [admit] go through it
 */
@Suppress("TooManyFunctions", "LongParameterList")
internal class HandshakeCoordinator(
    private val newConnection: (name: String, peer: InetSocketAddress, channel: ClientChannel) -> Connection,
    private val sender: (bytes: ByteArray, to: InetSocketAddress) -> Result<Unit>,
    private val onRegistered: (Connection) -> Unit,
    private val admit: (name: String, peer: InetSocketAddress, credential: String) -> Admission,
    private val dispatch: (block: () -> Unit) -> Unit,
    private val onDisconnect: (connection: Connection, reason: DisconnectReason) -> Unit,
    private val idleTimeoutMillis: Long,
    private val keepAliveSchedule: PeriodicSchedule,
    private val probeSchedule: PeriodicSchedule,
    private val retransmitSchedule: PeriodicSchedule,
    override val reliableMaxMessageBytes: Int,
    private val warningLimit: RepeatedWarningLimit,
) : ClientChannel {
    private val registrations = Registrations()

    private val livenessTracked = idleTimeoutMillis > 0L

    /**
     * Flipped `true` the first time [scheduleKeepAlive] runs and never flipped
     * back. While `false`, [send] does no extra per-datagram work.
     */
    @Volatile
    private var keepAliveTracked = false

    /** Cleared by [stopNotifying] so `stop()` teardown fires no disconnect callbacks. */
    @Volatile
    private var notifyingDisconnects = true

    /** Suppresses every disconnect callback from here on - used by `stop()` teardown. */
    fun stopNotifying() {
        notifyingDisconnects = false
    }

    /** How many clients have completed the handshake. */
    val size: Int get() = registrations.size

    /**
     * A stable snapshot of every completed handshake, oldest first.
     * @return an immutable copy, safe to iterate while new handshakes arrive
     */
    fun snapshot(): List<Registration> = registrations.snapshot()

    //region Inbound routing

    /**
     * The single entry point the listener loop calls for every inbound datagram.
     * Classifies before acting on the [DatagramType] tag (byte 0): a `0x80`
     * keepalive is dropped (success, no dispatch); a `0x81`/`0x82` probe is
     * answered / folded; a `0x90` frame from a registered origin has its stripped
     * payload routed to the bound handler; an `0xA0`/`0xA1` from a registered
     * origin is fed to that connection's [ReliableChannelEngine]
     * ([reliableEngineFor]). A `0x90`, `0xA0` or `0xA1` from an unregistered
     * origin is dropped at DEBUG; one from a registered origin whose channel byte
     * (byte 1) is not `0x00` is dropped with a warning - nothing is delivered, no
     * acknowledgement in it is applied, and no engine is created for it. An
     * unframed datagram (byte 0 `< 0x80`) is split once on U+0020 and parsed
     * ([HandshakeProtocol.parseHandshake]): a first token other than `Iam` is
     * dropped with a warning (a pre-`2.0` sender); a malformed `Iam` is answered
     * `REFUSED malformed` from any origin and adds, supersedes or tears down no
     * registration; a well-formed `Iam` runs the handshake state machine inline. When idle
     * detection is enabled, `accept` also stamps the origin's last-inbound time
     * and clears any prior TIMEOUT latch, before classifying - for every datagram
     * from a registered origin, dropped or not.
     *
     * @param origin the datagram's post-NAT source - where any reply is addressed
     * @param bytes the exact-length datagram body; the tag switch works off
     * `bytes[0]` and, for a `0x90` frame, the stripped payload is what reaches a
     * bound bytes handler
     * @param text the trimmed datagram text - consulted only for the unframed
     * `Iam` handshake-bootstrap branch; it must already be trimmed, because the
     * coordinator does not trim again
     * @return [Result.success] if handled or harmlessly ignored - including a
     * malformed `Iam` whose `REFUSED malformed` reply went out - or [Result.failure]
     * if a reply could not be delivered, [admit] threw, or a bound handler could not be
     * handed to [dispatch] (for example after the server's dispatch executor has shut
     * down)
     */
    fun accept(origin: InetSocketAddress, bytes: ByteArray, text: String): Result<Unit> {
        if (livenessTracked) registrations.findByOrigin(origin)?.let {
            // nanoTime(), not currentTimeMillis(): a monotonic clock so an NTP/DST/manual
            // wall-clock step cannot fabricate a timeout or mask a real one.
            it.lastInboundAt = System.nanoTime() // stamp receipt; sibling of the un-latch below
            it.timedOut = false // inbound traffic un-latches a previously-notified peer
        }
        return classify(origin, bytes, text)
    }

    @Suppress("CyclomaticComplexMethod", "LongMethod")
    private fun classify(origin: InetSocketAddress, bytes: ByteArray, text: String): Result<Unit> {
        // Byte 0 is authoritative: control vs. application is a tag switch, never a token match.
        val byte0 = bytes.getOrNull(0)?.toInt()?.and(0xFF)
        return when (DatagramType.ofTagByte(bytes.getOrNull(0))) {
            DatagramType.KEEPALIVE ->
                Result.success(Unit).also { log.trace("Keepalive from {}", origin) }

            DatagramType.PROBE_PING -> {
                val reg = registrations.findByOrigin(origin)
                val seq = TransportWireFormat.probeSequenceOf(bytes)
                when {
                    reg == null ->
                        Result.success(Unit).also { log.debug("PING from unregistered {}, dropped", origin) }

                    seq == null ->
                        Result.success(Unit).also {
                            warningLimit.warn(
                                log, DatagramWarning.MALFORMED_PROBE, "Malformed 0x81 probe from {}, dropping", origin,
                            )
                        }

                    else -> send(TransportWireFormat.probePongDatagram(seq), origin)
                }
            }

            DatagramType.PROBE_PONG -> {
                // A short/garbage 0x82: ignore rather than throw on the listener thread.
                TransportWireFormat.probeSequenceOf(bytes)
                    ?.let { seq -> registrations.findByOrigin(origin)?.linkQuality?.completeProbe(seq) }
                Result.success(Unit)
            }

            DatagramType.UNRELIABLE -> {
                val payload = TransportWireFormat.unreliablePayloadOf(bytes)
                if (payload == null) {
                    Result.success(Unit).also {
                        warningLimit.warn(
                            log, DatagramWarning.MALFORMED_UNRELIABLE,
                            "Malformed 0x90 datagram from {}, dropping", origin,
                        )
                    }
                } else {
                    deliverData(
                        origin, TransportWireFormat.unreliableChannelOf(bytes), payload,
                        String(payload, Charsets.UTF_8).trim(),
                    )
                }
            }

            DatagramType.RELIABLE_DATA, DatagramType.RELIABLE_ACK -> {
                val reg = registrations.findByOrigin(origin)
                val channel = ReliableWireFormat.reliableChannelOf(bytes)
                when {
                    reg == null ->
                        Result.success(Unit).also {
                            log.debug("Reliable datagram from unregistered {}, dropped", origin)
                        }

                    // Issue #40: after origin screening, before engine creation/ack processing.
                    // Duplicated verbatim at the other three receive-branch channel checks -
                    // HandshakeCoordinator.deliverData, and MultiConnectionUDPClient.receiveLoop's
                    // UNRELIABLE and reliable branches - rather than extracted; see
                    // docs/plans/40-channel-byte-guard/architecture.md §6 for why.
                    channel != null && channel != ReliableWireFormat.DEFAULT_RELIABLE_CHANNEL ->
                        Result.success(Unit).also {
                            warningLimit.warn(
                                log, DatagramWarning.UNSUPPORTED_RELIABLE_CHANNEL,
                                "Reliable datagram on unsupported channel 0x{} from {}; " +
                                    "sender may be a newer 2.x, dropping",
                                Integer.toHexString(channel.toUByte().toInt()), origin,
                            )
                        }

                    else -> {
                        // never throws (Stage 2 contract)
                        val delivered = reliableEngineFor(reg).onInboundDatagram(bytes)
                        deliverReliable(reg, delivered)
                    }
                }
            }

            // ofTagByte(null) for a reserved same-major tag (0x83+/0xA2-0xAF) or an unframed byte 0.
            null -> when {
                byte0 != null && byte0 >= TransportWireFormat.FIRST_FRAMED_TAG ->
                    Result.success(Unit).also {
                        warningLimit.warn(
                            log, DatagramWarning.RESERVED_TAG,
                            "Unhandled datagram type 0x{} from {}, dropping", Integer.toHexString(byte0), origin,
                        )
                    }

                // The one split of the trimmed text. It sits after the reserved-tag drop above, so a
                // >= 0x80 datagram is never split, and one token list serves recognition and parsing.
                else -> routeUnframed(origin, text.split(' '))
            }
        }
    }

    /**
     * Two-argument [accept] overload retained for callers that only have the
     * datagram text - delegates with `bytes` derived from a UTF-8 encode of [text].
     *
     * @param origin the datagram's post-NAT source - where any reply is addressed
     * @param text the datagram text, already trimmed: unlike the real receive path
     * (`CommonChannel` trims once), this overload does not trim, so a caller must pass
     * trimmed text
     * @return the same [Result] the three-argument [accept] returns for these bytes
     */
    fun accept(origin: InetSocketAddress, text: String): Result<Unit> =
        accept(origin, text.toByteArray(Charsets.UTF_8), text)

    //endregion

    //region Handshake state machine

    /**
     * Routes one unframed datagram, already split on U+0020, by the outcome of
     * [HandshakeProtocol.parseHandshake]. The `when` is exhaustive, so a new
     * [HandshakeParse] arm cannot go unrouted.
     *
     * @param origin the datagram's post-NAT source - where any reply is addressed
     * @param tokens the trimmed datagram text split on a single U+0020
     * @return [Result.success] for a dropped non-handshake; the reply send's [Result]
     * for a malformed line ([refuseMalformed]); otherwise what [handleHandshake] returns
     */
    private fun routeUnframed(origin: InetSocketAddress, tokens: List<String>): Result<Unit> =
        when (val parsed = HandshakeProtocol.parseHandshake(tokens)) {
            HandshakeParse.NotAHandshake ->
                Result.success(Unit).also {
                    warningLimit.warn(
                        log, DatagramWarning.UNFRAMED,
                        "Unframed datagram from {}; sender may be pre-2.0, dropping", origin,
                    )
                }

            is HandshakeParse.Malformed -> refuseMalformed(origin, parsed.defect)

            is HandshakeParse.Valid -> {
                val extra = HandshakeProtocol.extraTokenCount(tokens)
                if (extra > 0) log.debug("Ignoring {} extra handshake token(s)", extra)
                handleHandshake(origin, parsed.handshake)
            }
        }

    /**
     * Answers a malformed `Iam` with the fixed
     * [HandshakeProtocol.MALFORMED_REFUSAL_DATAGRAM], whatever the state of [origin].
     * Changes no registration itself: nothing is added, superseded or torn down,
     * [admit] is not consulted and [onRegistered] does not fire. (Before routing,
     * [accept] has already refreshed a registered origin's liveness stamp, as it does
     * for every inbound datagram.) The registry is read once, only to say in the log
     * whether [origin] holds a registration (which is kept).
     *
     * Logs one warning with a fixed message template, at WARN, or at DEBUG when [warningLimit] holds it
     * back; each [HandshakeDefect] is counted by itself, and its count line quotes only the defect's
     * fixed words and label. The warning's arguments are the origin (rendered from the socket address),
     * [defect]'s fixed label and the registered flag. No line, at either level, carries the received
     * line, its tokens, the name or the credential, which are untrusted input (CR/LF, access tokens) and
     * stay out of the log.
     *
     * @param origin the datagram's post-NAT source - where the refusal is addressed
     * @param defect which slot of the line is defective
     * @return the reply send's [Result], as the [Admission.Refused] path does: a
     * `REFUSED` that went out is a successful server action, not a failure;
     * [Result.failure] only if the reply could not be delivered
     */
    private fun refuseMalformed(origin: InetSocketAddress, defect: HandshakeDefect): Result<Unit> {
        warningLimit.warn(
            log, defect,
            "Refusing malformed handshake from {} ({}); origin registered: {}",
            origin, defect.label, registrations.findByOrigin(origin) != null,
        )
        return send(HandshakeProtocol.MALFORMED_REFUSAL_DATAGRAM, origin)
    }

    /**
     * Handles a well-formed [handshake] from [origin]: a retransmit from a known
     * origin repeats `REGISTERED 2`; a first `Iam` from an unknown origin goes
     * through [admitAndRegister].
     *
     * @param origin the datagram's post-NAT source
     * @param handshake the parsed name and credential
     * @return the repeat reply's send [Result], or what [admitAndRegister] returns
     */
    private fun handleHandshake(origin: InetSocketAddress, handshake: Handshake): Result<Unit> {
        if (registrations.findByOrigin(origin) != null) {
            // Retransmitted Iam from a known origin - repeat the token it already earned.
            // No re-screening: admit() runs once, at first registration - re-running a
            // non-deterministic admit() (e.g. a capacity gate) on a stray retransmit could
            // refuse an already-admitted client and desync the two sides.
            log.info("Repeating handshake reply for already-registered origin {}", origin)
            return send(HandshakeProtocol.REGISTERED_DATAGRAM, origin)
        }
        return admitAndRegister(origin, handshake)
    }

    /**
     * Screens a first well-formed `Iam` from an unknown [origin] with [admit], then
     * supersedes any same-name registration, registers the newcomer, sends
     * `REGISTERED 2` and fires [onRegistered]. The registration is added before the
     * send, so a send that fails leaves a registration whose [onRegistered] never
     * fired - a known defect, tracked as #49.
     *
     * @param origin the datagram's post-NAT source
     * @param handshake the parsed name and credential
     * @return [Result.failure] if [admit] threw or a reply could not be delivered;
     * otherwise the send [Result] (a `REFUSED` that went out is a success)
     */
    @Suppress("ReturnCount")
    private fun admitAndRegister(origin: InetSocketAddress, handshake: Handshake): Result<Unit> {
        val (name, credential) = handshake
        // Screen the newcomer BEFORE supersede / registration / reply. Because this runs
        // ahead of findByName(name), a Refused newcomer never reaches the supersede code,
        // so an attacker spoofing an existing name from a fresh origin cannot evict the
        // legitimate incumbent.
        val admission = runCatching { admit(name, origin, credential) }.getOrElse { cause ->
            warningLimit.warn(
                log, DatagramWarning.ADMIT_THREW,
                "admit(...) threw for '{}' from {} - dropping the handshake", name, origin, cause,
            )
            return Result.failure(cause)
        }
        if (admission is Admission.Refused) {
            log.info("Refused handshake for '{}' from {}: {}", name, origin, admission.reason)
            // A REFUSED datagram that went out is a successful server action, not a failure.
            return send(
                HandshakeWireFormat.refusedMessage(admission.reason).toByteArray(Charsets.UTF_8),
                origin,
            )
        }

        // A same-name registration under a different origin is a stale entry (e.g. a NAT
        // rebind), not a distinct client - supersede it directly against Registrations,
        // rather than relying solely on stale.connection.terminate(), so pruning stays
        // correct even for fakes whose terminate() doesn't reach back into this registry.
        registrations.findByName(name)?.let { stale ->
            log.info("Superseding stale registration for '{}': {} -> {}", name, stale.origin, origin)
            registrations.removeByOrigin(stale.origin)
            keepAliveSchedule.cancel(stale.origin)
            probeSchedule.cancel(stale.origin)
            retransmitSchedule.cancel(stale.origin)
            stale.reliable?.close() // D7: a supersede resets the reliable channel - fresh engine, fresh sequence space
            if (notifyingDisconnects) onDisconnect(stale.connection, DisconnectReason.SUPERSEDED)
            stale.connection.terminate()
                .onFailure { log.warn("Failed to terminate superseded connection '{}'", name, it) }
        }
        val connection = newConnection(name, origin, this)
        // FIXME(#49): registers before the REGISTERED 2 send. If that send fails, the origin stays registered but
        // onRegistered never runs, not even when the client repeats its Iam. The handshake must complete then too.
        registrations.add(Registration(connection))
        log.info("Registered connection '{}' for {}", name, origin)
        return send(HandshakeProtocol.REGISTERED_DATAGRAM, origin).map { onRegistered(connection) }
    }

    //endregion

    //region Delivery to bound handlers

    /**
     * Delivers a `0x90` payload to [origin]'s bound handler. Screening order: [origin] must be
     * registered (otherwise dropped at DEBUG), then [channel] must be
     * [TransportWireFormat.DEFAULT_UNRELIABLE_CHANNEL] (otherwise dropped with a warning), and only
     * then is a handler selected. Every drop returns [Result.success].
     */
    @Suppress("ReturnCount")
    private fun deliverData(origin: InetSocketAddress, channel: Byte?, bytes: ByteArray, text: String): Result<Unit> {
        val registration = registrations.findByOrigin(origin)
            ?: return Result.success(Unit).also { log.debug("Dropped datagram from unregistered {}", origin) }
        // Issue #40: after origin screening, before handler selection. Duplicated verbatim at the
        // other three receive-branch channel checks - HandshakeCoordinator.classify's
        // RELIABLE_DATA/RELIABLE_ACK branch, and MultiConnectionUDPClient.receiveLoop's UNRELIABLE
        // and reliable branches - rather than extracted; see
        // docs/plans/40-channel-byte-guard/architecture.md §6 for why.
        if (channel != null && channel != TransportWireFormat.DEFAULT_UNRELIABLE_CHANNEL) {
            return Result.success(Unit).also {
                warningLimit.warn(
                    log, DatagramWarning.UNSUPPORTED_UNRELIABLE_CHANNEL,
                    "Unreliable datagram on unsupported channel 0x{} from {}; sender may be a newer 2.x, dropping",
                    Integer.toHexString(channel.toUByte().toInt()), origin,
                )
            }
        }
        // A bytes handler, if bound, wins over a text handler - the two are mutually
        // exclusive in practice (bind/bindBytes null the other) but check bytes first.
        val bytesHandler = registration.onBytes
        val textHandler = registration.onMessage
        // Hand delivery to the single-threaded executor so a slow handler never stalls the
        // listener thread (and therefore the handshake). The inner runCatching keeps a
        // throwing handler from killing the dispatch thread.
        return when {
            bytesHandler != null -> runCatching {
                dispatch {
                    runCatching { bytesHandler(bytes) }.onFailure { log.warn("Handler for {} threw", origin, it) }
                }
            }

            textHandler != null -> runCatching {
                dispatch {
                    runCatching { textHandler(text) }.onFailure { log.warn("Handler for {} threw", origin, it) }
                }
            }

            else -> Result.success(Unit).also { log.debug("No handler bound for {}, dropping", origin) }
        }
    }

    /**
     * Returns [reg]'s [ReliableChannelEngine], minting one and arming its
     * `mcups-retransmit` tick on first use (§3.3): created lazily on the
     * *first* of an app-thread `sendReliable`/`bindReliable` or an inbound
     * channel-`0x00` `0xA0`/`0xA1` for [reg] - trigger (2) is not optional, or a
     * peer whose application never opens the channel would never ack, wedging
     * the sender's window. An inbound datagram on any other channel is dropped
     * before this is called, so it never creates an engine. `@Synchronized` so a
     * listener-thread inbound and an app-thread send cannot mint two engines for
     * one peer.
     */
    @Synchronized
    private fun reliableEngineFor(reg: Registration): ReliableChannelEngine {
        reg.reliable?.let { return it }
        val engine = ReliableChannelEngine(sendRaw = { send(it, reg.origin) }, warningLimit = warningLimit)
        reg.reliable = engine
        retransmitSchedule.scheduleTick(reg.origin, ReliableChannelEngine.DEFAULT_RETRANSMIT_TICK_MILLIS) {
            engine.onRetransmitTick()
        }.onFailure { log.warn("Could not arm the retransmit tick for {}", reg.origin, it) }
        log.info("Opened reliable-ordered channel for {}", reg.origin)
        return engine
    }

    /**
     * Mirrors [deliverData] for the reliable plane: hands each of [payloads] to
     * the dispatch executor, in order, wrapped in `runCatching` so a throwing
     * handler cannot kill `mcups-dispatch`. DEBUG-logs and drops when
     * [Registration.onReliable] is unbound - the right shape for "the peer is
     * using a feature I am not listening to" (§3.3).
     */
    private fun deliverReliable(reg: Registration, payloads: List<ByteArray>): Result<Unit> {
        val handler = reg.onReliable
        if (handler == null) {
            if (payloads.isNotEmpty()) {
                log.debug("No reliable handler bound for {}, dropping {} payload(s)", reg.origin, payloads.size)
            }
            return Result.success(Unit)
        }
        return payloads.fold(Result.success(Unit)) { delivered, payload ->
            delivered.flatMap {
                runCatching {
                    dispatch {
                        runCatching { handler(payload) }
                            .onFailure { log.warn("Reliable handler for {} threw", reg.origin, it) }
                    }
                }
            }
        }
    }

    //endregion

    //region ClientChannel and scheduler shutdown

    override fun send(bytes: ByteArray, to: InetSocketAddress): Result<Unit> {
        // Only pay the origin scan once a keepalive is armed anywhere (default-cost-zero,
        // mirroring livenessTracked); keepAliveTracked never flips back to false.
        if (keepAliveTracked) registrations.findByOrigin(to)?.let { it.lastOutboundAt = System.nanoTime() }
        return sender(bytes, to)
    }

    override fun scheduleKeepAlive(peer: InetSocketAddress, intervalMillis: Long): Result<Unit> {
        keepAliveTracked = true
        return keepAliveSchedule.schedule(peer, intervalMillis) {
            val reg = registrations.findByOrigin(peer) ?: return@schedule
            if (KeepAlive.isDue(reg.lastOutboundAt, System.nanoTime(), intervalMillis)) {
                send(TransportWireFormat.keepaliveDatagram(), peer)
                    .onFailure { log.warn("Scheduled keepalive to {} failed", peer, it) }
            }
        }
    }

    override fun cancelKeepAlive(peer: InetSocketAddress): Result<Unit> =
        runCatching { keepAliveSchedule.cancel(peer) }

    /** Shuts the keepalive scheduler; called by `MultiConnectionUDPServer.stop()`. */
    fun shutKeepAlive() {
        keepAliveSchedule.shutdown()
    }

    override fun scheduleProbe(peer: InetSocketAddress, intervalMillis: Long): Result<Unit> {
        // The floor check runs before any state is touched: writing probeIntervalMillis first would let a
        // rejected call switch off loss aging on a probe that is already running. MultiConnectionUDPClient.startProbe
        // makes the same check; keep the two alike.
        return runCatching {
            require(intervalMillis >= TransportWireFormat.MIN_PROBE_INTERVAL_MILLIS) {
                "intervalMillis must be >= ${TransportWireFormat.MIN_PROBE_INTERVAL_MILLIS}, was $intervalMillis"
            }
        }.flatMap {
            val reg = registrations.findByOrigin(peer)
                ?: return@flatMap Result.failure(IllegalStateException("No registration for $peer"))
            val tracker = reg.linkQuality ?: LinkQualityTracker().also { created -> reg.linkQuality = created }
            tracker.probeIntervalMillis = intervalMillis
            probeSchedule.scheduleTick(peer, intervalMillis) {
                // Re-fetch: a concurrent terminate()/supersede may have dropped the registration.
                val live = registrations.findByOrigin(peer)?.linkQuality ?: return@scheduleTick
                live.sweep()
                send(TransportWireFormat.probePingDatagram(live.beginProbe()), peer)
                    .onFailure { log.warn("Scheduled probe to {} failed", peer, it) }
            }
        }
    }

    override fun cancelProbe(peer: InetSocketAddress): Result<Unit> =
        runCatching { probeSchedule.cancel(peer) }

    override fun linkQualityOf(peer: InetSocketAddress): LinkQuality? =
        registrations.findByOrigin(peer)?.linkQuality?.snapshot()

    /** Shuts the probe scheduler; called by `MultiConnectionUDPServer.stop()`. */
    fun shutProbe() {
        probeSchedule.shutdown()
    }

    /** Shuts the retransmit scheduler; called by `MultiConnectionUDPServer.stop()`. */
    fun shutRetransmit() {
        retransmitSchedule.shutdown()
    }

    override fun bind(peer: InetSocketAddress, onMessage: (String) -> Unit) {
        registrations.findByOrigin(peer)?.let {
            it.onMessage = onMessage
            it.onBytes = null
        }
    }

    override fun bindBytes(peer: InetSocketAddress, onMessage: (ByteArray) -> Unit) {
        registrations.findByOrigin(peer)?.let {
            it.onBytes = onMessage
            it.onMessage = null
        }
    }

    override fun deregister(peer: InetSocketAddress) {
        val reg = registrations.findByOrigin(peer)
        if (registrations.removeByOrigin(peer)) {
            keepAliveSchedule.cancel(peer)
            probeSchedule.cancel(peer)
            retransmitSchedule.cancel(peer)
            reg?.reliable?.close() // design §7.7: teardown discards un-acked reliable data
            log.info("Deregistered connection for {}", peer)
            if (notifyingDisconnects && reg != null) {
                onDisconnect(reg.connection, DisconnectReason.TERMINATED)
            }
        }
    }

    @Suppress("ReturnCount")
    override fun sendReliable(peer: InetSocketAddress, bytes: ByteArray): Result<Unit> {
        val reg = registrations.findByOrigin(peer)
            ?: return Result.failure(IllegalStateException("No registration for $peer"))
        if (bytes.size > reliableMaxMessageBytes) {
            log.warn(
                "Reliable send to {} of {} byte(s) exceeds the {}-byte cap",
                peer, bytes.size, reliableMaxMessageBytes,
            )
            return Result.failure(ReliableMessageTooLargeException(bytes.size, reliableMaxMessageBytes))
        }
        val engine = reliableEngineFor(reg)
        return when (engine.sendReliable(bytes)) {
            is ReliableChannelEngine.SendOutcome.Accepted -> Result.success(Unit)
            ReliableChannelEngine.SendOutcome.WindowFull -> {
                log.debug("Reliable in-flight window full for {}", peer)
                Result.failure(ReliableWindowFullException(engine.windowSize))
            }
        }
    }

    override fun bindReliable(peer: InetSocketAddress, onMessage: (ByteArray) -> Unit): Result<Unit> {
        val reg = registrations.findByOrigin(peer)
            ?: return Result.failure(IllegalStateException("No registration for $peer"))
        reg.onReliable = onMessage
        reliableEngineFor(reg) // arm the tick even for the receive-only case (§3.3)
        return Result.success(Unit)
    }

    //endregion

    //region Liveness

    /**
     * Reports every registered connection that has been idle beyond
     * [idleTimeoutMillis] via `onDisconnect(_, TIMEOUT)`, at most once per idle
     * period (the [Registration.timedOut] latch). Notify-only: an overdue
     * registration is left in place. Safe to call repeatedly from the scheduled
     * liveness sweep; throw-safe per callback.
     */
    fun sweepIdleConnections() {
        val now = System.nanoTime()
        registrations.snapshot().forEach { reg ->
            if (reg.timedOut) return@forEach
            if (!Liveness.isOverdue(reg.lastInboundAt, now, idleTimeoutMillis)) return@forEach
            // A concurrent terminate()/supersede may have removed it since the snapshot.
            if (registrations.findByOrigin(reg.origin) == null) return@forEach
            reg.timedOut = true
            log.info(
                "Connection '{}' ({}) has been idle beyond {} ms - notifying",
                reg.connection.name, reg.origin, idleTimeoutMillis,
            )
            runCatching { onDisconnect(reg.connection, DisconnectReason.TIMEOUT) }
                .onFailure { log.warn("onDisconnect(TIMEOUT) failed for '{}'", reg.connection.name, it) }
        }
    }

    //endregion

    //region Server-wide fan-out

    /**
     * Binds [onMessage] as the handler on every registered connection, stopping at
     * the first failure. No socket is started.
     * @param onMessage the callback each connection invokes for every datagram it receives
     * @return [Result.success] if every connection was actuated, or the first failure
     */
    @Suppress("DEPRECATION")
    // calls the now-deprecated Connection.actuate; backs the still-current MultiConnectionUDPServer.start
    fun actuateAll(onMessage: (message: String) -> Unit): Result<Unit> =
        registrations.snapshot().fold(Result.success(Unit)) { actuated, registration ->
            actuated.flatMap { registration.connection.actuate(onMessage) }
        }

    /**
     * Binds [onMessage] as the raw-bytes handler on every registered connection,
     * stopping at the first failure. Mirror of [actuateAll] for the binary path.
     * @param onMessage the callback each connection invokes with an exact-length
     * copy of every datagram it receives
     * @return [Result.success] if every connection was actuated, or the first failure
     */
    @Suppress("DEPRECATION")
    // calls the now-deprecated Connection.actuateBytes; backs the still-current MultiConnectionUDPServer.startBytes
    fun actuateAllBytes(onMessage: (ByteArray) -> Unit): Result<Unit> =
        registrations.snapshot().fold(Result.success(Unit)) { actuated, registration ->
            actuated.flatMap { registration.connection.actuateBytes(onMessage) }
        }

    /**
     * Binds [onMessage] as the reliable-ordered handler on every registered
     * connection. Unlike [actuateAll], **every** connection is attempted even if
     * an earlier one failed - a single peer's full in-flight window (or a
     * not-yet-open channel) is routine and must not stop the rest from being
     * bound; only the reported [Result] short-circuits to the first failure.
     * @param onMessage the callback each connection invokes with the exact-length
     * payload of every reliable message it receives, once, in send order
     * @return [Result.success] if every connection was actuated, or the first failure
     */
    fun actuateAllReliable(onMessage: (ByteArray) -> Unit): Result<Unit> =
        registrations.snapshot().fold(Result.success(Unit)) { actuated, registration ->
            val outcome = bindReliable(registration.origin, onMessage)
            actuated.flatMap { outcome }
        }

    /**
     * Sends a message to every registered client's endpoint, stopping at the first failure.
     * @param message the text to send to every client
     * @return [Result.success] if the message reached every client, or the first failure
     */
    fun broadcast(message: String): Result<Unit> = broadcast(message.toByteArray(Charsets.UTF_8))

    /**
     * Sends [bytes] verbatim to every registered client's endpoint, stopping at
     * the first failure. Raw-bytes mirror of [broadcast]`(String)`. A payload
     * above the OS datagram limit fails the [Result] for that client (cause
     * logged) rather than being sent.
     * @param bytes the raw payload to send to every client
     * @return [Result.success] if the datagram reached every client, or the first failure
     */
    fun broadcast(bytes: ByteArray): Result<Unit> {
        // Frame once, then fan out - the shared send seam must not double-frame.
        val datagram = TransportWireFormat.unreliableDatagram(bytes)
        return registrations.snapshot().fold(Result.success(Unit)) { sent, registration ->
            sent.flatMap { send(datagram, registration.connection.peer) }
        }
    }

    /**
     * Sends [bytes] reliably to every registered client. Unlike [broadcast],
     * which short-circuits at the first failure, **every** peer is attempted
     * even if an earlier one failed - a single peer's full in-flight window is
     * routine and must not stop the broadcast from reaching everyone else; only
     * the reported [Result] is the first failure (mirrors [terminateAll]'s fold).
     * @param bytes the raw payload to send reliably to every client
     * @return [Result.success] if every send was accepted, or the first failure
     */
    fun broadcastReliable(bytes: ByteArray): Result<Unit> =
        registrations.snapshot().fold(Result.success(Unit)) { sent, registration ->
            val outcome = sendReliable(registration.origin, bytes)
            sent.flatMap { outcome }
        }

    /**
     * Terminates every registered connection. Every connection is terminated even
     * if an earlier one failed; only the reported [Result] short-circuits to the
     * first failure.
     * @return [Result.success] if every connection terminated cleanly, or the first failure
     */
    fun terminateAll(): Result<Unit> =
        registrations.snapshot().fold(Result.success(Unit)) { terminated, registration ->
            registration.connection.terminate().let { outcome -> terminated.flatMap { outcome } }
        }

    //endregion

    private companion object {
        private val log = LoggerFactory.getLogger(HandshakeCoordinator::class.java)
    }
}
