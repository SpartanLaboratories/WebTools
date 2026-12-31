package com.spartanlabs.testing.component.webtools.udp

import ch.qos.logback.classic.Level
import com.spartanlabs.testing.support.webtools.udp.FakeConnection
import com.spartanlabs.testing.support.webtools.udp.FakePeriodicSchedule
import com.spartanlabs.testing.support.webtools.udp.captureLogsOf
import com.spartanlabs.testing.support.webtools.udp.hasEventAt
import com.spartanlabs.testing.support.webtools.udp.hasWarnContaining
import com.spartanlabs.testing.support.webtools.udp.unlimitedWarnings
import com.spartanlabs.webtools.udp.Admission
import com.spartanlabs.webtools.udp.HandshakeCoordinator
import com.spartanlabs.webtools.udp.ReliableChannelEngine
import com.spartanlabs.webtools.udp.ReliableMessageTooLargeException
import com.spartanlabs.webtools.udp.ReliableWindowFullException
import com.spartanlabs.webtools.udp.ReliableWireFormat
import com.spartanlabs.webtools.udp.TransportWireFormat
import com.spartanlabs.webtools.udp.UdpChannel
import org.junit.jupiter.api.Tag
import java.net.InetAddress
import java.net.InetSocketAddress
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue

// Level 2 - the reliable-channel seam wired into HandshakeCoordinator (§3.3/§3.4 of the
// Stage-3 plan), over recording fakes and a synchronous dispatch, so no socket or thread
// is involved. Mirrors HandshakeCoordinatorTest's shape for the reliable plane specifically.
@Tag("component")
class HandshakeCoordinatorReliableTest {

    private val loopback: InetAddress = InetAddress.getLoopbackAddress()
    private val originA = InetSocketAddress(loopback, 40101)
    private val originB = InetSocketAddress(loopback, 40102)

    private val keepAliveSchedule = FakePeriodicSchedule()
    private val probeSchedule = FakePeriodicSchedule()
    private val retransmitSchedule = FakePeriodicSchedule()

    private fun newCoordinator(
        reliableMaxMessageBytes: Int = UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES,
        sender: (bytes: ByteArray, to: InetSocketAddress) -> Result<Unit> = { _, _ -> Result.success(Unit) },
    ) = HandshakeCoordinator(
        newConnection = { name, peer, _ -> FakeConnection(name, peer) },
        sender = sender,
        onRegistered = {},
        admit = { _, _, _ -> Admission.Admitted },
        dispatch = { it() },
        onDisconnect = { _, _ -> },
        idleTimeoutMillis = 0L,
        keepAliveSchedule = keepAliveSchedule,
        probeSchedule = probeSchedule,
        retransmitSchedule = retransmitSchedule,
        reliableMaxMessageBytes = reliableMaxMessageBytes,
        warningLimit = unlimitedWarnings(),
    )

    private fun reliableFrame(
        seq: Int = 0,
        payload: ByteArray = byteArrayOf(1),
        channel: Byte = ReliableWireFormat.DEFAULT_RELIABLE_CHANNEL,
    ): ByteArray =
        ReliableWireFormat.reliableDataDatagram(
            seq = seq,
            ack = 0xFFFF,
            ackBitfield = 0,
            payload = payload,
            channel = channel,
        )

    @Test
    fun `an inbound 0xA0 from a registered origin creates exactly one engine and arms exactly one schedule`() {
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")

        assertTrue(coordinator.accept(originA, reliableFrame(seq = 0), "").isSuccess)
        assertTrue(coordinator.accept(originA, reliableFrame(seq = 1), "").isSuccess)

        assertEquals(1, retransmitSchedule.scheduleCalls.count { it.key == originA })
    }

    @Test
    fun `its payload reaches the bound reliable handler and not the bytes text handler`() {
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")
        val reliableReceived = mutableListOf<ByteArray>()
        val bytesReceived = mutableListOf<ByteArray>()
        coordinator.bindReliable(originA) { reliableReceived += it }
        coordinator.bindBytes(originA, bytesReceived::add)

        coordinator.accept(originA, reliableFrame(payload = byteArrayOf(9)), "")

        assertEquals(listOf(listOf<Byte>(9)), reliableReceived.map { it.toList() })
        assertTrue(bytesReceived.isEmpty())
    }

    @Test
    fun `the text bytes handler still receives 0x90 traffic while a reliable handler is bound`() {
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")
        val reliableReceived = mutableListOf<ByteArray>()
        val bytesReceived = mutableListOf<ByteArray>()
        coordinator.bindReliable(originA) { reliableReceived += it }
        coordinator.bindBytes(originA, bytesReceived::add)

        val framed = TransportWireFormat.unreliableDatagram(byteArrayOf(5))
        coordinator.accept(originA, framed, "")

        assertEquals(listOf(listOf<Byte>(5)), bytesReceived.map { it.toList() })
        assertTrue(reliableReceived.isEmpty())
    }

    @Test
    fun `an inbound 0xA0 from an unregistered origin creates no engine and no schedule`() {
        val coordinator = newCoordinator()

        assertTrue(coordinator.accept(originA, reliableFrame(), "").isSuccess)

        assertTrue(retransmitSchedule.scheduleCalls.isEmpty())
    }

    @Test
    fun `an inbound channel-0x01 0xA0 or 0xA1 with no engine yet is dropped with a WARN and arms no schedule`() {
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")

        captureLogsOf(HandshakeCoordinator::class.java) { events ->
            assertTrue(coordinator.accept(originA, reliableFrame(channel = 0x01), "").isSuccess)
            assertTrue(events.hasWarnContaining("Reliable datagram on unsupported channel 0x1 from"))
        }
        assertTrue(retransmitSchedule.scheduleCalls.isEmpty())

        val ack = ReliableWireFormat.reliableAckDatagram(ack = 0, ackBitfield = 0, channel = 0x01)
        captureLogsOf(HandshakeCoordinator::class.java) { events ->
            assertTrue(coordinator.accept(originA, ack, "").isSuccess)
            assertTrue(events.hasWarnContaining("Reliable datagram on unsupported channel 0x1 from"))
        }
        assertTrue(retransmitSchedule.scheduleCalls.isEmpty())
    }

    @Test
    fun `a channel-0xFF 0xA0 logs the masked hex byte, never the sign-extended int`() {
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")

        captureLogsOf(HandshakeCoordinator::class.java) { events ->
            assertTrue(coordinator.accept(originA, reliableFrame(channel = 0xFF.toByte()), "").isSuccess)
            assertTrue(events.hasWarnContaining("Reliable datagram on unsupported channel 0xff from"))
            assertTrue(
                events.none { it.formattedMessage.contains("ffffffff") },
                "must mask to a single byte, not sign-extend",
            )
        }
    }

    @Test
    fun `a channel-0x01 0xA0 seq 0 does not deliver - the following channel-0x00 0xA0 seq 0 delivers exactly once`() {
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")
        val received = mutableListOf<ByteArray>()
        coordinator.bindReliable(originA) { received += it }

        assertTrue(
            coordinator.accept(originA, reliableFrame(seq = 0, payload = byteArrayOf(1), channel = 0x01), "").isSuccess,
        )
        assertTrue(coordinator.accept(originA, reliableFrame(seq = 0, payload = byteArrayOf(2)), "").isSuccess)

        assertEquals(listOf(listOf<Byte>(2)), received.map { it.toList() })
    }

    @Test
    fun `no ack is applied from a channel-0x01 0xA1 or a channel-0x01 0xA0 piggyback - the window stays full`() {
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")
        repeat(256) { i -> assertTrue(coordinator.sendReliable(originA, byteArrayOf(i.toByte())).isSuccess) }

        val standaloneAck = ReliableWireFormat.reliableAckDatagram(ack = 0, ackBitfield = 0, channel = 0x01)
        assertTrue(coordinator.accept(originA, standaloneAck, "").isSuccess)
        assertIs<ReliableWindowFullException>(
            coordinator.sendReliable(originA, byteArrayOf(1)).exceptionOrNull(),
            "a channel-0x01 standalone ack must not free the window",
        )

        // Built directly, not via reliableFrame(): that helper hardcodes ack = 0xFFFF (the
        // nothing-received sentinel), which would free no slot even if the guard were missing -
        // this frame must carry ack = 0 so that only the guard keeps the window full.
        val piggybackAck = ReliableWireFormat.reliableDataDatagram(
            seq = 0, ack = 0, ackBitfield = 0, payload = byteArrayOf(9), channel = 0x01,
        )
        assertTrue(coordinator.accept(originA, piggybackAck, "").isSuccess)
        assertIs<ReliableWindowFullException>(
            coordinator.sendReliable(originA, byteArrayOf(1)).exceptionOrNull(),
            "a channel-0x01 0xA0 piggybacking ack=0 must not free the window either",
        )
    }

    @Test
    fun `control - a channel-0x00 0xA1 ack does free the window, per ReliableRetransmitBuffer onAck`() {
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")
        repeat(256) { i -> assertTrue(coordinator.sendReliable(originA, byteArrayOf(i.toByte())).isSuccess) }

        val ack = ReliableWireFormat.reliableAckDatagram(ack = 0, ackBitfield = 0)
        assertTrue(coordinator.accept(originA, ack, "").isSuccess)

        assertTrue(
            coordinator.sendReliable(originA, byteArrayOf(1)).isSuccess,
            "a channel-0x00 ack must free exactly one window slot",
        )
    }

    @Test
    fun `a truncated 0xA0 on a non-zero channel is dropped by the channel guard, not the malformed check`() {
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")
        val truncated = byteArrayOf(0xA0.toByte(), 0x01, 0x00)

        captureLogsOf(HandshakeCoordinator::class.java) { coordinatorEvents ->
            captureLogsOf(ReliableChannelEngine::class.java) { engineEvents ->
                assertTrue(coordinator.accept(originA, truncated, "").isSuccess)
                assertTrue(coordinatorEvents.hasWarnContaining("Reliable datagram on unsupported channel 0x1 from"))
                assertTrue(engineEvents.none { it.formattedMessage.contains("Malformed 0xA0") })
            }
        }
        assertTrue(retransmitSchedule.scheduleCalls.isEmpty())
    }

    @Test
    fun `a truncated 0xA0 with no channel byte or channel 0x00 still reaches the engine's malformed check`() {
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")

        captureLogsOf(ReliableChannelEngine::class.java) { events ->
            assertTrue(coordinator.accept(originA, byteArrayOf(0xA0.toByte()), "").isSuccess)
            assertTrue(events.hasWarnContaining("Malformed 0xA0"))
        }
        captureLogsOf(ReliableChannelEngine::class.java) { events ->
            assertTrue(coordinator.accept(originA, byteArrayOf(0xA0.toByte(), 0x00, 0x00), "").isSuccess)
            assertTrue(events.hasWarnContaining("Malformed 0xA0"))
        }
    }

    @Test
    fun `a channel-0x01 0xA0 from an unregistered origin keeps the DEBUG drop, arming no schedule`() {
        val coordinator = newCoordinator()
        val framed = reliableFrame(channel = 0x01)

        captureLogsOf(HandshakeCoordinator::class.java, Level.DEBUG) { events ->
            assertTrue(coordinator.accept(originA, framed, "").isSuccess)
            assertTrue(events.none { it.formattedMessage.contains("on unsupported channel") })
            assertTrue(events.hasEventAt(Level.DEBUG, "Reliable datagram from unregistered"))
        }
        assertTrue(retransmitSchedule.scheduleCalls.isEmpty())
    }

    @Test
    fun `sendReliable to an unregistered peer fails with IllegalStateException`() {
        val coordinator = newCoordinator()

        val result = coordinator.sendReliable(originA, byteArrayOf(1))

        assertTrue(result.isFailure)
        assertIs<IllegalStateException>(result.exceptionOrNull())
    }

    @Test
    fun `an oversize sendReliable fails with ReliableMessageTooLargeException and puts nothing on the wire`() {
        var sent = 0
        val coordinator = newCoordinator(reliableMaxMessageBytes = 4, sender = { _, _ -> sent++; Result.success(Unit) })
        coordinator.accept(originA, "Iam alice")
        sent = 0 // discard the REGISTERED reply the handshake above just sent

        val result = coordinator.sendReliable(originA, ByteArray(5))

        assertTrue(result.isFailure)
        assertIs<ReliableMessageTooLargeException>(result.exceptionOrNull())
        assertEquals(0, sent, "nothing must reach the wire for an oversize reliable send")
    }

    @Test
    fun `a window-full sendReliable reports the engine's actual window size, never a spurious 0`() {
        // §12 B3: reliableEngineFor(reg) is bound to a val first and its windowSize reported,
        // rather than re-reading reg.reliable?.windowSize ?: 0 - which a concurrent deregister
        // or supersede could null between the send and the failure. No seam exists to override
        // ReliableChannelEngine's default windowSize (256) via HandshakeCoordinator.
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")
        val windowSize = 256
        repeat(windowSize) { i -> assertTrue(coordinator.sendReliable(originA, byteArrayOf(i.toByte())).isSuccess) }

        val result = coordinator.sendReliable(originA, byteArrayOf(1))

        val failure = assertIs<ReliableWindowFullException>(result.exceptionOrNull())
        assertEquals(windowSize, failure.inFlight, "must report the engine's real window size, not a spurious 0")
    }

    @Test
    fun `deregister cancels the tick and closes the engine`() {
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")
        coordinator.accept(originA, reliableFrame(), "")

        coordinator.deregister(originA)

        assertEquals(listOf(originA), retransmitSchedule.cancels)

        // A fresh registration under the same origin gets a fresh engine (sequence restarts at 0).
        coordinator.accept(originA, "Iam alice")
        val received = mutableListOf<ByteArray>()
        coordinator.bindReliable(originA) { received += it }
        assertTrue(coordinator.accept(originA, reliableFrame(seq = 0, payload = byteArrayOf(7)), "").isSuccess)
        assertEquals(listOf(listOf<Byte>(7)), received.map { it.toList() })
    }

    @Test
    fun `a same-name supersede resets the channel - the new registration gets a fresh engine`() {
        val coordinator = newCoordinator()
        coordinator.accept(originA, "Iam alice")
        coordinator.accept(originA, reliableFrame(seq = 0), "")
        coordinator.accept(originA, reliableFrame(seq = 1), "")

        // Supersede: same name "alice", new origin.
        coordinator.accept(originB, "Iam alice")

        assertEquals(listOf(originA), retransmitSchedule.cancels)
        val received = mutableListOf<ByteArray>()
        coordinator.bindReliable(originB) { received += it }
        // seq 0 on a fresh engine must deliver immediately - a stale reorder-buffer expectation
        // (next seq 2, carried over from the superseded registration) would instead buffer it.
        assertTrue(coordinator.accept(originB, reliableFrame(seq = 0, payload = byteArrayOf(3)), "").isSuccess)
        assertEquals(listOf(listOf<Byte>(3)), received.map { it.toList() })
    }

    // --- reliable broadcast fold (actuateAllReliable / broadcastReliable), mirroring
    // HandshakeCoordinatorTest's coverage of actuateAll / broadcast / terminateAll ---

    @Test
    fun `actuateAllReliable and broadcastReliable are no-op successes with no registrations`() {
        val coordinator = newCoordinator()

        assertTrue(coordinator.actuateAllReliable { }.isSuccess)
        assertTrue(coordinator.broadcastReliable(byteArrayOf(1)).isSuccess)
    }

    @Test
    fun `one peer's full window does not stop broadcastReliable reaching the other peer`() {
        val sentTo = mutableListOf<InetSocketAddress>()
        val coordinator = newCoordinator(sender = { _, to -> sentTo += to; Result.success(Unit) })
        // originA registers first - Registrations.snapshot() is oldest-first, so this is the
        // registration broadcastReliable's fold visits first (mirrors
        // MultiConnectionUDPReliableBroadcastE2ETest's "stalled handshakes first" setup).
        coordinator.accept(originA, "Iam alice")
        coordinator.accept(originB, "Iam bob")
        val windowSize = 256
        repeat(windowSize) { i -> assertTrue(coordinator.sendReliable(originA, byteArrayOf(i.toByte())).isSuccess) }
        sentTo.clear()

        val result = coordinator.broadcastReliable(byteArrayOf(9))

        // broadcastReliable's fold evaluates each peer's sendReliable into a val before flatMap
        // (never short-circuiting, unlike broadcast's), so originA's window-full failure must not
        // stop originB from being attempted and sent to.
        assertTrue(result.isFailure, "the fold must surface originA's window-full failure")
        val failure = assertIs<ReliableWindowFullException>(result.exceptionOrNull())
        assertEquals(windowSize, failure.inFlight, "must report originA's real window size")
        assertTrue(originB in sentTo, "originB must still be attempted/sent despite originA's window being full")
    }
}
