package com.spartanlabs.testing.integration.webtools.udp

import com.spartanlabs.testing.support.webtools.udp.FakeOneShotSchedule
import com.spartanlabs.testing.support.webtools.udp.captureLogsOf
import com.spartanlabs.testing.support.webtools.udp.countedRepeats
import com.spartanlabs.testing.support.webtools.udp.fullWarnings
import com.spartanlabs.testing.support.webtools.udp.hasWarnContaining
import com.spartanlabs.testing.support.webtools.udp.unlimitedWarnings
import com.spartanlabs.webtools.udp.CommonChannel
import com.spartanlabs.webtools.udp.DatagramWarning
import com.spartanlabs.webtools.udp.MultiConnectionUDPServer
import com.spartanlabs.webtools.udp.RepeatedWarningLimit
import org.junit.jupiter.api.Tag
import java.net.InetAddress
import java.net.InetSocketAddress
import java.net.SocketException
import kotlin.test.Test
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertIs
import kotlin.test.assertTrue

// Level 3 - CommonChannel over real loopback UDP sockets.
@Tag("integration")
class CommonChannelTest {

    private val loopback: InetAddress = InetAddress.getLoopbackAddress()

    @Test
    fun `localPort reflects the bound port`() {
        val channel = CommonChannel(0, unlimitedWarnings())
        try {
            assertTrue(channel.localPort in 1..65535)
        } finally {
            channel.closeResult()
        }
    }

    @Test
    fun `send then receive round-trips text and the real source address`() {
        val receiver = CommonChannel(0, unlimitedWarnings())
        val sender = CommonChannel(0, unlimitedWarnings())
        try {
            val to = InetSocketAddress(loopback, receiver.localPort)
            assertTrue(sender.send("hello".toByteArray(), to).isSuccess)

            val inbound = receiver.receive(ByteArray(1024)).getOrThrow()
            assertEquals("hello", inbound.text)
            assertEquals(sender.localPort, inbound.origin.port)
        } finally {
            receiver.closeResult()
            sender.closeResult()
        }
    }

    @Test
    fun `receive exposes the exact datagram bytes alongside the trimmed text`() {
        val receiver = CommonChannel(0, unlimitedWarnings())
        val sender = CommonChannel(0, unlimitedWarnings())
        try {
            val to = InetSocketAddress(loopback, receiver.localPort)
            val raw = " x \n".toByteArray(Charsets.UTF_8)
            assertTrue(sender.send(raw, to).isSuccess)

            val inbound = receiver.receive(ByteArray(1024)).getOrThrow()
            assertEquals("x", inbound.text)
            assertContentEquals(raw, inbound.bytes)
        } finally {
            receiver.closeResult()
            sender.closeResult()
        }
    }

    @Test
    fun `inbound bytes is an independent copy - a later receive does not mutate the first result`() {
        val receiver = CommonChannel(0, unlimitedWarnings())
        val sender = CommonChannel(0, unlimitedWarnings())
        try {
            val to = InetSocketAddress(loopback, receiver.localPort)
            val buffer = ByteArray(1024)

            sender.send("first".toByteArray(), to)
            val first = receiver.receive(buffer).getOrThrow()
            sender.send("second-longer".toByteArray(), to)
            receiver.receive(buffer).getOrThrow()

            assertContentEquals("first".toByteArray(), first.bytes)
        } finally {
            receiver.closeResult()
            sender.closeResult()
        }
    }

    @Test
    fun `a datagram larger than 1024 bytes is received whole`() {
        val receiver = CommonChannel(0, unlimitedWarnings())
        val sender = CommonChannel(0, unlimitedWarnings())
        try {
            val to = InetSocketAddress(loopback, receiver.localPort)
            val big = ByteArray(4096) { (it % 251).toByte() }
            assertTrue(sender.send(big, to).isSuccess)

            val inbound = receiver.receive(ByteArray(65507)).getOrThrow()
            assertEquals(4096, inbound.bytes.size)
            assertContentEquals(big, inbound.bytes)
        } finally {
            receiver.closeResult()
            sender.closeResult()
        }
    }

    @Test
    fun `receive logs a warning when a datagram fills a sub-maximum buffer`() {
        val receiver = CommonChannel(0, unlimitedWarnings())
        val sender = CommonChannel(0, unlimitedWarnings())
        try {
            val to = InetSocketAddress(loopback, receiver.localPort)
            assertTrue(sender.send(ByteArray(4096) { 1 }, to).isSuccess)

            captureLogsOf(CommonChannel::class.java) { events ->
                val inbound = receiver.receive(ByteArray(1024)).getOrThrow()
                assertEquals(1024, inbound.bytes.size)
                assertTrue(events.hasWarnContaining("may have been truncated"))
            }
        } finally {
            receiver.closeResult()
            sender.closeResult()
        }
    }

    @Test
    fun `two datagrams that fill a sub-maximum buffer give one WARN, and closing the limit writes a count of 1`() {
        val limit = RepeatedWarningLimit(10_000L, FakeOneShotSchedule())
        val receiver = CommonChannel(0, limit)
        val sender = CommonChannel(0, unlimitedWarnings())
        try {
            val to = InetSocketAddress(loopback, receiver.localPort)
            repeat(2) { assertTrue(sender.send(ByteArray(4096) { 1 }, to).isSuccess) }

            captureLogsOf(CommonChannel::class.java) { events ->
                repeat(2) { assertEquals(1024, receiver.receive(ByteArray(1024)).getOrThrow().bytes.size) }
                assertEquals(
                    1,
                    events.fullWarnings(
                        "Datagram from {} filled the {}-byte receive buffer and may have been truncated",
                    ),
                )

                limit.close()
                assertEquals(1L, events.countedRepeats(DatagramWarning.POSSIBLY_TRUNCATED.phrase))
            }
        } finally {
            receiver.closeResult()
            sender.closeResult()
        }
    }

    @Test
    fun `receive does not warn at a full-size 65507 buffer`() {
        val receiver = CommonChannel(0, unlimitedWarnings())
        val sender = CommonChannel(0, unlimitedWarnings())
        try {
            val to = InetSocketAddress(loopback, receiver.localPort)
            assertTrue(sender.send(ByteArray(4096) { 1 }, to).isSuccess)

            captureLogsOf(CommonChannel::class.java) { events ->
                receiver.receive(ByteArray(MultiConnectionUDPServer.MAX_UDP_PAYLOAD_BYTES)).getOrThrow()
                assertTrue(events.none { it.formattedMessage.contains("may have been truncated") })
            }
        } finally {
            receiver.closeResult()
            sender.closeResult()
        }
    }

    @Test
    fun `receive after close yields a SocketException failure`() {
        val channel = CommonChannel(0, unlimitedWarnings())
        channel.closeResult()

        val result = channel.receive(ByteArray(64))

        assertTrue(result.isFailure)
        assertIs<SocketException>(result.exceptionOrNull())
    }

    @Test
    fun `a send on one thread while another is blocked in receive both succeed on the same socket`() {
        val channel = CommonChannel(0, unlimitedWarnings())
        val peer = java.net.DatagramSocket(0)
        try {
            val peerAddr = InetSocketAddress(loopback, peer.localPort)
            // Peer echoes whatever it gets straight back to the channel's port.
            val echo = Thread {
                val p = java.net.DatagramPacket(ByteArray(64), 64)
                peer.receive(p)
                peer.send(java.net.DatagramPacket(p.data, p.length, p.socketAddress))
            }.apply { start() }

            // Thread B sends on the channel while thread A (this one) is about to block in receive.
            val sender = Thread {
                Thread.sleep(150)
                assertTrue(channel.send("ping".toByteArray(), peerAddr).isSuccess)
            }.apply { start() }

            val inbound = channel.receive(ByteArray(1024)).getOrThrow()
            sender.join()
            echo.join()
            assertEquals("ping", inbound.text)
        } finally {
            channel.closeResult()
            peer.close()
        }
    }
}
