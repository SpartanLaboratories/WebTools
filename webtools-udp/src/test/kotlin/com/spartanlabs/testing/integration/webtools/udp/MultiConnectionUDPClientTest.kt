package com.spartanlabs.testing.integration.webtools.udp

import com.spartanlabs.testing.support.webtools.udp.captureLogsOf
import com.spartanlabs.testing.support.webtools.udp.collectLogsOf
import com.spartanlabs.testing.support.webtools.udp.countedRepeats
import com.spartanlabs.testing.support.webtools.udp.fullWarnings
import com.spartanlabs.testing.support.webtools.udp.hasWarnContaining
import com.spartanlabs.webtools.udp.DatagramWarning
import com.spartanlabs.webtools.udp.HandshakeWireFormat
import com.spartanlabs.webtools.udp.MultiConnectionUDPClient
import com.spartanlabs.webtools.udp.TransportWireFormat
import org.junit.jupiter.api.Tag
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.InetSocketAddress
import java.util.concurrent.ConcurrentLinkedQueue
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertContains
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertTrue

// Level 3 - real sockets, real threads: MultiConnectionUDPClient exercised against a fake
// peer DatagramSocket standing in for the server side of the handshake and session.
@Tag("integration")
@Suppress("DEPRECATION") // exercises the still-working, now-deprecated push/actuate/send/start primitives on purpose
class MultiConnectionUDPClientTest {

    private val loopback: InetAddress = InetAddress.getLoopbackAddress()
    private val opened = mutableListOf<DatagramSocket>()
    private val clients = mutableListOf<MultiConnectionUDPClient>()

    private fun fakePeer(): DatagramSocket = DatagramSocket().also { opened += it }

    private fun newClient(peerPort: Int): MultiConnectionUDPClient =
        MultiConnectionUDPClient(loopback, peerPort).also { clients += it }

    private fun DatagramSocket.receiveText(
        timeoutMillis: Int = RECEIVE_TIMEOUT_MILLIS,
    ): Pair<InetSocketAddress, String> {
        soTimeout = timeoutMillis
        val packet = DatagramPacket(ByteArray(RECEIVE_BUFFER_BYTES), RECEIVE_BUFFER_BYTES)
        receive(packet)
        val origin = InetSocketAddress(packet.address, packet.port)
        return origin to String(packet.data, 0, packet.length, Charsets.UTF_8).trim()
    }

    private fun DatagramSocket.sendTo(target: InetSocketAddress, text: String) {
        val out = text.toByteArray(Charsets.UTF_8)
        send(DatagramPacket(out, out.size, target.address, target.port))
    }

    private fun DatagramSocket.sendBytesTo(target: InetSocketAddress, bytes: ByteArray) {
        send(DatagramPacket(bytes, bytes.size, target.address, target.port))
    }

    /** Sends [text] to [target] framed as an 0x90 unreliable application datagram. */
    private fun DatagramSocket.sendFramedTo(target: InetSocketAddress, text: String) =
        sendBytesTo(target, TransportWireFormat.unreliableDatagram(text.toByteArray(Charsets.UTF_8)))

    /** Sends [bytes] to [target] framed as an 0x90 unreliable application datagram. */
    private fun DatagramSocket.sendFramedBytesTo(target: InetSocketAddress, bytes: ByteArray) =
        sendBytesTo(target, TransportWireFormat.unreliableDatagram(bytes))

    private fun DatagramSocket.receiveBytes(timeoutMillis: Int = RECEIVE_TIMEOUT_MILLIS): ByteArray {
        soTimeout = timeoutMillis
        val packet = DatagramPacket(ByteArray(RECEIVE_BUFFER_BYTES), RECEIVE_BUFFER_BYTES)
        receive(packet)
        return packet.data.copyOf(packet.length)
    }

    /** Handshakes [client] against [peer], replying REGISTERED 2, returning the client's origin. */
    private fun handshakeSucceeds(client: MultiConnectionUDPClient, peer: DatagramSocket): InetSocketAddress {
        var origin: InetSocketAddress? = null
        val thread = Thread {
            val (from, _) = peer.receiveText()
            origin = from
            peer.sendTo(from, HandshakeWireFormat.registeredMessage())
        }.apply { start() }
        assertTrue(client.handshake("alice").isSuccess)
        thread.join(RECEIVE_TIMEOUT_MILLIS.toLong())
        return origin!!
    }

    @AfterTest
    fun cleanup() {
        clients.forEach { runCatching { it.stop() } }
        clients.clear()
        opened.forEach { runCatching { it.close() } }
        opened.clear()
    }

    @Test
    fun `constructing binds an ephemeral local port`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        assertTrue(client.localPort in 1..65535)
    }

    @Test
    fun `handshake against a peer that replies REGISTERED succeeds`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        handshakeSucceeds(client, peer)
    }

    @Test
    fun `handshake against a peer that replies something else fails with the expected message`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        val thread = Thread {
            val (from, _) = peer.receiveText()
            peer.sendTo(from, "NOPE")
        }.apply { start() }
        val result = client.handshake("bob")
        thread.join(RECEIVE_TIMEOUT_MILLIS.toLong())
        assertTrue(result.isFailure)
        assertContains(result.exceptionOrNull()?.message.orEmpty(), "Expected 'REGISTERED' but got 'NOPE'")
    }

    @Test
    fun `handshake against a peer that never replies fails on timeout`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        val result = client.handshake("carol", timeoutMillis = SHORT_TIMEOUT_MILLIS)
        assertTrue(result.isFailure)
        assertIs<java.net.SocketTimeoutException>(result.exceptionOrNull())
    }

    @Test
    fun `after start an app datagram from the peer is delivered to onMessage asynchronously`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        val origin = handshakeSucceeds(client, peer)
        val received = ConcurrentLinkedQueue<String>()
        assertTrue(client.start { received += it }.isSuccess)

        peer.sendFramedTo(origin, "hello")
        awaitQueueContains(received, "hello")
    }

    @Test
    fun `a 0x80 keepalive from the peer is consumed silently and a following real message still arrives`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        val origin = handshakeSucceeds(client, peer)
        val received = ConcurrentLinkedQueue<String>()
        assertTrue(client.start { received += it }.isSuccess)

        peer.sendBytesTo(origin, TransportWireFormat.keepaliveDatagram())
        peer.sendFramedTo(origin, "still-here")
        awaitQueueContains(received, "still-here")
        assertFalse(received.contains("KA"))
    }

    @Test
    fun `send frames the payload as an 0x90 unreliable datagram to the server address and port`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        assertTrue(client.send("hello-server").isSuccess)
        assertContentEquals(
            TransportWireFormat.unreliableDatagram("hello-server".toByteArray(Charsets.UTF_8)),
            peer.receiveBytes(),
        )
    }

    @Test
    fun `sendKeepAlive puts the exact 0x80 keepalive bytes on the wire`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        assertTrue(client.sendKeepAlive().isSuccess)
        assertContentEquals(TransportWireFormat.keepaliveDatagram(), peer.receiveBytes())
    }

    @Test
    fun `a send from one thread succeeds while the listener thread is concurrently blocked in receive`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        handshakeSucceeds(client, peer)
        assertTrue(client.start { }.isSuccess)

        // The listener thread is now blocked in socket.receive(); a concurrent send must still work.
        assertTrue(client.send("concurrent-send").isSuccess)
        assertContentEquals(
            TransportWireFormat.unreliableDatagram("concurrent-send".toByteArray(Charsets.UTF_8)),
            peer.receiveBytes(),
        )
    }

    @Test
    fun `a throwing onMessage does not kill the dispatch thread or the listener`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        val origin = handshakeSucceeds(client, peer)
        val received = ConcurrentLinkedQueue<String>()
        assertTrue(
            client.start { message ->
                if (message == "boom") error("boom")
                received += message
            }.isSuccess,
        )

        peer.sendFramedTo(origin, "boom")
        peer.sendFramedTo(origin, "after-throw")
        awaitQueueContains(received, "after-throw")
    }

    @Test
    fun `several messages sent back-to-back are delivered in order`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        val origin = handshakeSucceeds(client, peer)
        val received = ConcurrentLinkedQueue<Int>()
        val done = CountDownLatch(BURST)
        assertTrue(
            client.start { message ->
                received += message.toInt()
                done.countDown()
            }.isSuccess,
        )

        repeat(BURST) { i -> peer.sendFramedTo(origin, i.toString()) }
        assertTrue(done.await(5, TimeUnit.SECONDS), "all $BURST messages delivered")
        assertEquals((0 until BURST).toList(), received.toList())
    }

    @Test
    fun `stop joins the listener closes the socket and a send afterward fails`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        handshakeSucceeds(client, peer)
        assertTrue(client.start { }.isSuccess)
        val boundPort = client.localPort

        assertTrue(client.stop().isSuccess)
        assertTrue(client.send("after-stop").isFailure)

        // The port is released.
        DatagramSocket(boundPort).use { /* bind succeeds */ }
    }

    @Test
    fun `calling stop twice returns success both times`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        handshakeSucceeds(client, peer)
        assertTrue(client.start { }.isSuccess)

        assertTrue(client.stop().isSuccess)
        assertTrue(client.stop().isSuccess)
    }

    @Test
    fun `a send racing a concurrent stop does not throw and fails cleanly if the socket is already closing`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        handshakeSucceeds(client, peer)
        assertTrue(client.start { }.isSuccess)

        var stopResult: Result<Unit>? = null
        val stopper = Thread { stopResult = client.stop() }.apply { start() }
        // Hammer send() while stop() is concurrently closing the socket; every call must
        // return a Result rather than throw, regardless of whether it wins the race. Collecting
        // every result (instead of discarding them) is itself the assertion that none of the
        // 200 calls let an exception escape - a throw here would fail the test via .map itself.
        val racingResults = (1..200).map { client.send("racing-send") }
        stopper.join(RECEIVE_TIMEOUT_MILLIS.toLong())

        assertEquals(200, racingResults.size)
        assertTrue(stopResult?.isSuccess == true)
        // stop()'s join() waits up to a second before close() even runs, so the 200 racing
        // sends above almost always finish first and win the race - asserting one of them
        // failed would be flaky. Once stopper.join() above has returned, though, stop() has
        // unconditionally run to completion and the socket is closed for certain, so this
        // send() deterministically proves the "fails cleanly once closing" half of the
        // contract without depending on race timing.
        assertTrue(client.send("after-stop").isFailure)
    }

    @Test
    fun `send bytes frames the exact payload as an 0x90 datagram, outer spaces and an embedded zero kept`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        val payload = byteArrayOf(0x20, 0x41, 0x00, 0x42, 0x20)

        assertTrue(client.send(payload).isSuccess)

        assertContentEquals(TransportWireFormat.unreliableDatagram(payload), peer.receiveBytes())
    }

    @Test
    fun `after startBytes an inbound framed datagram is delivered with no trim and exact length`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        val origin = handshakeSucceeds(client, peer)
        val received = ConcurrentLinkedQueue<ByteArray>()
        assertTrue(client.startBytes { received += it }.isSuccess)

        val payload = byteArrayOf(0x20, -0x3D, 0x28, 0x20) // spaces around invalid UTF-8 (C3 28)
        peer.sendFramedBytesTo(origin, payload)
        awaitQueueContainsBytes(received, payload)
    }

    @Test
    fun `a binary payload ending in newline or space survives intact via startBytes`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        val origin = handshakeSucceeds(client, peer)
        val received = ConcurrentLinkedQueue<ByteArray>()
        assertTrue(client.startBytes { received += it }.isSuccess)

        val payload = byteArrayOf(0x00, 0x7F, 0x0A)
        peer.sendFramedBytesTo(origin, payload)
        awaitQueueContainsBytes(received, payload)
    }

    @Test
    fun `a bare 0x80 keepalive is still dropped when the listener was armed with startBytes`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        val origin = handshakeSucceeds(client, peer)
        val received = ConcurrentLinkedQueue<ByteArray>()
        assertTrue(client.startBytes { received += it }.isSuccess)

        peer.sendBytesTo(origin, TransportWireFormat.keepaliveDatagram())
        peer.sendFramedBytesTo(origin, byteArrayOf(0x00, 0x01))
        awaitQueueContainsBytes(received, byteArrayOf(0x00, 0x01))
        assertFalse(received.any { it.contentEquals("KA".toByteArray()) })
    }

    @Test
    fun `a configured receiveBufferBytes reaches the listener loop - a larger datagram is truncated and warned`() {
        val peer = fakePeer()
        val client = MultiConnectionUDPClient(loopback, peer.localPort, 2048).also { clients += it }
        val origin = handshakeSucceeds(client, peer)
        val received = ConcurrentLinkedQueue<String>()

        captureLogsOf(MultiConnectionUDPClient::class.java) { events ->
            assertTrue(client.start { received += it }.isSuccess)
            peer.sendFramedTo(origin, "z".repeat(4096))
            awaitQueueNotEmpty(received)

            assertTrue(
                received.first().toByteArray(Charsets.UTF_8).size <= 2048,
                "delivered text truncated to the buffer",
            )
            val deadline = System.currentTimeMillis() + 2000
            while (!events.hasWarnContaining("may have been truncated") && System.currentTimeMillis() < deadline) {
                Thread.sleep(20)
            }
            assertTrue(events.hasWarnContaining("may have been truncated"), "truncation WARN was logged")
        }
    }

    @Test
    fun `two truncated datagrams give one WARN, and stop writes a count of 1`() {
        val peer = fakePeer()
        val client = MultiConnectionUDPClient(loopback, peer.localPort, 2048).also { clients += it }
        val origin = InetSocketAddress(loopback, client.localPort)
        val received = ConcurrentLinkedQueue<String>()
        assertTrue(client.start { received += it }.isSuccess)

        collectLogsOf(MultiConnectionUDPClient::class.java) { collector ->
            repeat(2) { peer.sendFramedTo(origin, "z".repeat(4096)) }
            val deadline = System.currentTimeMillis() + RECEIVE_TIMEOUT_MILLIS
            while (received.size < 2 && System.currentTimeMillis() < deadline) Thread.sleep(20)
            assertEquals(2, received.size, "both truncated datagrams are still delivered")

            assertTrue(client.stop().isSuccess)

            assertTrue(collector.await { it.countedRepeats(DatagramWarning.POSSIBLY_TRUNCATED.phrase) == 1L })
            assertEquals(
                1,
                collector.events.fullWarnings(
                    "Datagram from {} filled the {}-byte receive buffer and may have been truncated",
                ),
            )
        }
    }

    @Test
    fun `send String still round-trips as UTF-8 inside the 0x90 frame`() {
        val peer = fakePeer()
        val client = newClient(peer.localPort)
        assertTrue(client.send("hello-server").isSuccess)
        val framed = peer.receiveBytes()
        assertEquals("hello-server", String(TransportWireFormat.unreliablePayloadOf(framed)!!, Charsets.UTF_8))
    }

    private fun awaitQueueContainsBytes(
        queue: ConcurrentLinkedQueue<ByteArray>,
        value: ByteArray,
        timeoutMillis: Long = 5000,
    ) {
        val deadline = System.currentTimeMillis() + timeoutMillis
        while (queue.none { it.contentEquals(value) } && System.currentTimeMillis() < deadline) {
            Thread.sleep(20)
        }
        assertTrue(queue.any { it.contentEquals(value) }, "expected bytes to be delivered within ${timeoutMillis}ms")
    }

    private fun awaitQueueNotEmpty(queue: ConcurrentLinkedQueue<*>, timeoutMillis: Long = 5000) {
        val deadline = System.currentTimeMillis() + timeoutMillis
        while (queue.isEmpty() && System.currentTimeMillis() < deadline) Thread.sleep(20)
        assertTrue(queue.isNotEmpty(), "expected a delivery within ${timeoutMillis}ms")
    }

    private fun <T> awaitQueueContains(queue: ConcurrentLinkedQueue<T>, value: T, timeoutMillis: Long = 5000) {
        val deadline = System.currentTimeMillis() + timeoutMillis
        while (!queue.contains(value) && System.currentTimeMillis() < deadline) {
            Thread.sleep(20)
        }
        assertTrue(queue.contains(value), "expected $value to be delivered within ${timeoutMillis}ms, saw $queue")
    }

    private companion object {
        const val RECEIVE_BUFFER_BYTES = 1024
        const val RECEIVE_TIMEOUT_MILLIS = 5000
        const val SHORT_TIMEOUT_MILLIS = 200
        const val BURST = 50
    }
}
