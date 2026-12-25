package com.spartanlabs.testing.component.webtools.udp

import com.spartanlabs.testing.support.webtools.udp.FakePeriodicSchedule
import com.spartanlabs.testing.support.webtools.udp.ScheduleMethod
import com.spartanlabs.testing.support.webtools.udp.unlimitedWarnings
import com.spartanlabs.webtools.udp.DatagramType
import com.spartanlabs.webtools.udp.MultiConnectionUDPClient
import com.spartanlabs.webtools.udp.MultiConnectionUDPServer
import com.spartanlabs.webtools.udp.TransportWireFormat
import com.spartanlabs.webtools.udp.UdpChannel
import org.junit.jupiter.api.Tag
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.SocketTimeoutException
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertNull
import kotlin.test.assertTrue

// Level 2 - the client's link-quality probe tick in isolation, driven through the injected
// PeriodicSchedule seam (FakePeriodicSchedule) with no real timer. A real client socket is
// bound so a tick's PING can be observed at a fake peer, and a PONG can be fed back over a
// real loopback listen (the known compromise noted in the plan - the client has no
// injectable send seam).
@Tag("component")
@Suppress("DEPRECATION") // exercises the still-working, now-deprecated push/actuate/send/start primitives on purpose
class MultiConnectionUDPClientProbeTest {

    private val loopback: InetAddress = InetAddress.getLoopbackAddress()
    private val opened = mutableListOf<DatagramSocket>()
    private val clients = mutableListOf<MultiConnectionUDPClient>()

    private fun fakePeer(): DatagramSocket = DatagramSocket().also { opened += it }

    private fun newClient(peerPort: Int, probe: FakePeriodicSchedule): MultiConnectionUDPClient =
        MultiConnectionUDPClient(
            loopback,
            peerPort,
            MultiConnectionUDPServer.DEFAULT_RECEIVE_BUFFER_BYTES,
            FakePeriodicSchedule(),
            probe,
            FakePeriodicSchedule(),
            UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES,
            unlimitedWarnings(),
        ).also { clients += it }

    @AfterTest
    fun cleanup() {
        clients.forEach { runCatching { it.stop() } }
        opened.forEach { runCatching { it.close() } }
    }

    private fun DatagramSocket.nextBytes(timeoutMillis: Int): ByteArray? {
        soTimeout = timeoutMillis
        val packet = DatagramPacket(ByteArray(256), 256)
        return try {
            receive(packet)
            packet.data.copyOf(packet.length)
        } catch (_: SocketTimeoutException) {
            null
        }
    }

    /** Receives one datagram and sends [transform] of its raw bytes straight back to the sender. */
    private fun DatagramSocket.answerOnce(timeoutMillis: Int, transform: (ByteArray) -> ByteArray): Boolean {
        soTimeout = timeoutMillis
        val packet = DatagramPacket(ByteArray(256), 256)
        return try {
            receive(packet)
            val reply = transform(packet.data.copyOf(packet.length))
            send(DatagramPacket(reply, reply.size, packet.socketAddress))
            true
        } catch (_: SocketTimeoutException) {
            false
        }
    }

    @Test
    fun `startProbe records exactly one schedule for the server endpoint at the given interval, via scheduleTick`() {
        val peer = fakePeer()
        val probe = FakePeriodicSchedule()
        val client = newClient(peer.localPort, probe)

        assertTrue(client.startProbe(300L).isSuccess)

        val call = probe.scheduleCalls.single()
        assertEquals(InetSocketAddress(loopback, peer.localPort), call.key)
        assertEquals(300L, call.intervalMillis)
        assertEquals(ScheduleMethod.TICK, call.via, "the probe must arm via scheduleTick, not schedule (Issue #34)")
    }

    @Test
    fun `startProbe below the 250ms floor fails with no schedule call, exactly at the floor succeeds via scheduleTick`() {
        val peer = fakePeer()
        val probe = FakePeriodicSchedule()
        val client = newClient(peer.localPort, probe)

        val below = client.startProbe(249L)
        assertTrue(below.isFailure)
        assertIs<IllegalArgumentException>(below.exceptionOrNull())
        assertTrue(probe.scheduleCalls.isEmpty(), "a rejected interval must arm nothing")

        val atFloor = client.startProbe(250L)
        assertTrue(atFloor.isSuccess)
        assertEquals(ScheduleMethod.TICK, probe.scheduleCalls.single().via)
    }

    @Test
    fun `no-arg startProbe schedules at the default probe interval`() {
        val peer = fakePeer()
        val probe = FakePeriodicSchedule()
        val client = newClient(peer.localPort, probe)

        assertTrue(client.startProbe().isSuccess)

        assertEquals(
            TransportWireFormat.DEFAULT_PROBE_INTERVAL_MILLIS,
            probe.scheduleCalls.single().intervalMillis,
        )
    }

    @Test
    fun `each tick sends exactly one 0x81 PROBE_PING with a strictly increasing sequence`() {
        val peer = fakePeer()
        val probe = FakePeriodicSchedule()
        val client = newClient(peer.localPort, probe)
        assertTrue(client.startProbe(300L).isSuccess)
        val endpoint = InetSocketAddress(loopback, peer.localPort)

        probe.tick(endpoint)
        val first = peer.nextBytes(500)
        assertNull(peer.nextBytes(200), "the tick sends exactly one 0x81 PROBE_PING")
        probe.tick(endpoint)
        val second = peer.nextBytes(500)

        assertTrue(first != null && first[0] == DatagramType.PROBE_PING.tag, "was ${first?.toList()}")
        assertTrue(second != null && second[0] == DatagramType.PROBE_PING.tag, "was ${second?.toList()}")
        val t1 = TransportWireFormat.probeSequenceOf(first!!)!!
        val t2 = TransportWireFormat.probeSequenceOf(second!!)!!
        assertTrue(t2 > t1, "sequences must strictly increase: $t1 then $t2")
    }

    @Test
    fun `a matching PROBE_PONG populates linkQuality and a garbage 0x82 does not`() {
        val peer = fakePeer()
        val probe = FakePeriodicSchedule()
        val client = newClient(peer.localPort, probe)
        assertTrue(client.start { }.isSuccess)
        assertTrue(client.startProbe(300L).isSuccess)
        val endpoint = InetSocketAddress(loopback, peer.localPort)

        // Garbage reply first: neither throws nor populates.
        probe.tick(endpoint)
        assertTrue(peer.answerOnce(500) { byteArrayOf(DatagramType.PROBE_PONG.tag, 1, 2) })
        Thread.sleep(150)
        assertNull(client.linkQuality(), "a garbage (short) 0x82 does not populate")

        // Now a correct echo.
        probe.tick(endpoint)
        assertTrue(
            peer.answerOnce(500) { ping ->
                TransportWireFormat.probePongDatagram(TransportWireFormat.probeSequenceOf(ping)!!)
            },
        )

        val deadline = System.currentTimeMillis() + 2_000
        while (client.linkQuality() == null && System.currentTimeMillis() < deadline) Thread.sleep(20)
        val snap = client.linkQuality()
        assertTrue(snap != null, "a matching PROBE_PONG populates linkQuality")
        assertTrue(snap!!.rttMillis in 0.0..2_000.0, "a plausible small RTT, was ${snap.rttMillis}")
        assertEquals(0.0, snap.packetLossRatio, 0.001)
    }

    @Test
    fun `a repeat startProbe re-arms the same key - last call wins`() {
        val peer = fakePeer()
        val probe = FakePeriodicSchedule()
        val client = newClient(peer.localPort, probe)
        val endpoint = InetSocketAddress(loopback, peer.localPort)

        assertTrue(client.startProbe(300L).isSuccess)
        assertTrue(client.startProbe(500L).isSuccess)

        assertEquals(listOf(300L, 500L), probe.scheduleCalls.map { it.intervalMillis })
        assertTrue(probe.scheduleCalls.all { it.key == endpoint })
        assertEquals(500L, probe.scheduled.getValue(endpoint).intervalMillis)
    }

    @Test
    fun `stopProbe cancels the server endpoint and stop shuts the probe scheduler`() {
        val peer = fakePeer()
        val probe = FakePeriodicSchedule()
        val client = newClient(peer.localPort, probe)
        val endpoint = InetSocketAddress(loopback, peer.localPort)
        assertTrue(client.startProbe(300L).isSuccess)

        assertTrue(client.stopProbe().isSuccess)
        assertEquals(listOf(endpoint), probe.cancels)

        assertTrue(client.stop().isSuccess)
        assertEquals(1, probe.shutdownCalls)
    }

    @Test
    fun `startProbe after stop fails and records no new live schedule`() {
        val peer = fakePeer()
        val probe = FakePeriodicSchedule(failAfterShutdown = true)
        val client = newClient(peer.localPort, probe)
        assertTrue(client.stop().isSuccess)

        val result = client.startProbe(300L)

        assertTrue(result.isFailure)
        assertIs<IllegalStateException>(result.exceptionOrNull())
        assertTrue(probe.scheduled.isEmpty(), "no live schedule after stop")
    }
}
