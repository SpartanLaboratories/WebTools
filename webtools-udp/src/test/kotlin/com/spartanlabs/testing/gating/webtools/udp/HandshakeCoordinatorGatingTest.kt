package com.spartanlabs.testing.gating.webtools.udp

import com.spartanlabs.testing.support.webtools.udp.FakeConnection
import com.spartanlabs.testing.support.webtools.udp.FakePeriodicSchedule
import com.spartanlabs.testing.support.webtools.udp.unlimitedWarnings
import com.spartanlabs.webtools.udp.Admission
import com.spartanlabs.webtools.udp.HandshakeCoordinator
import com.spartanlabs.webtools.udp.Registration
import com.spartanlabs.webtools.udp.Registrations
import com.spartanlabs.webtools.udp.TransportWireFormat
import com.spartanlabs.webtools.udp.UdpChannel
import org.junit.jupiter.api.Tag
import java.net.InetAddress
import java.net.InetSocketAddress
import kotlin.test.Test
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertSame
import kotlin.test.assertTrue

// Level 1 - a fast pre-commit gate over the two stateful units (the handshake state machine
// / inbound router and its registration store). Socket-free, sub-millisecond. The full
// behaviour matrix is at Level 2 (HandshakeCoordinatorTest, RegistrationsTest).
@Tag("gating")
class HandshakeCoordinatorGatingTest {

    private val loopback: InetAddress = InetAddress.getLoopbackAddress()
    private val origin = InetSocketAddress(loopback, 40001)

    private val disconnects = mutableListOf<Pair<String, com.spartanlabs.webtools.udp.DisconnectReason>>()
    private val created = mutableListOf<String>()
    private val admitCalls = mutableListOf<Triple<String, InetSocketAddress, String>>()

    private fun coordinator(
        replies: MutableList<Pair<String, InetSocketAddress>>,
        idleTimeoutMillis: Long = 0L,
        admit: (String, InetSocketAddress, String) -> Admission = { _, _, _ -> Admission.Admitted },
    ) = HandshakeCoordinator(
        newConnection = { name, peer, _ -> created += name; FakeConnection(name, peer) },
        sender = { bytes, to -> replies += String(bytes, Charsets.UTF_8) to to; Result.success(Unit) },
        onRegistered = {},
        admit = { name, peer, credential ->
            admitCalls += Triple(name, peer, credential)
            admit(name, peer, credential)
        },
        dispatch = { it() },
        onDisconnect = { connection, reason -> disconnects += connection.name to reason },
        idleTimeoutMillis = idleTimeoutMillis,
        keepAliveSchedule = FakePeriodicSchedule(),
        probeSchedule = FakePeriodicSchedule(),
        retransmitSchedule = FakePeriodicSchedule(),
        reliableMaxMessageBytes = UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES,
        warningLimit = unlimitedWarnings(),
    )

    @Test
    fun `admit refusing a name replies REFUSED, registers nothing, and mints no connection`() {
        val replies = mutableListOf<Pair<String, InetSocketAddress>>()
        val coordinator = coordinator(replies) { name, _, _ ->
            if (name == "banned") Admission.Refused("banned") else Admission.Admitted
        }

        assertTrue(coordinator.accept(origin, "Iam banned").isSuccess)

        assertEquals(0, coordinator.size)
        assertTrue(created.isEmpty())
        assertEquals(listOf("REFUSED banned" to origin), replies)
    }

    @Test
    fun `a malformed Iam from an unknown origin gets REFUSED malformed and registers nothing`() {
        val replies = mutableListOf<Pair<String, InetSocketAddress>>()
        val coordinator = coordinator(replies)

        assertTrue(coordinator.accept(origin, "Iam").isSuccess)

        assertEquals(0, coordinator.size)
        assertTrue(created.isEmpty())
        assertTrue(admitCalls.isEmpty())
        assertEquals(listOf("REFUSED malformed" to origin), replies)
    }

    @Test
    fun `a malformed Iam from a registered origin gets REFUSED malformed and keeps its registration`() {
        val replies = mutableListOf<Pair<String, InetSocketAddress>>()
        val coordinator = coordinator(replies)
        coordinator.accept(origin, "Iam alice")
        replies.clear()

        assertTrue(coordinator.accept(origin, "Iam  x").isSuccess)

        assertEquals(listOf("REFUSED malformed" to origin), replies)
        assertEquals(1, coordinator.size)
        assertEquals(listOf("alice"), created)
    }

    @Test
    fun `an admitted Iam with a credential registers and the credential reaches admit`() {
        val replies = mutableListOf<Pair<String, InetSocketAddress>>()
        val coordinator = coordinator(replies)

        coordinator.accept(origin, "Iam alice tok")

        assertEquals(1, coordinator.size)
        assertEquals(listOf("REGISTERED 2" to origin), replies)
        assertEquals(Triple("alice", origin, "tok"), admitCalls.single())
    }

    @Test
    fun `the default admit lambda accepts every well-formed Iam unchanged`() {
        val replies = mutableListOf<Pair<String, InetSocketAddress>>()
        val coordinator = coordinator(replies)

        coordinator.accept(origin, "Iam alice")

        assertEquals(1, coordinator.size)
        assertEquals(listOf("REGISTERED 2" to origin), replies)
    }

    @Test
    fun `a first Iam registers the client and sends one REGISTERED reply to the origin`() {
        val replies = mutableListOf<Pair<String, InetSocketAddress>>()
        val coordinator = coordinator(replies)

        coordinator.accept(origin, "Iam alice")

        assertEquals(1, coordinator.size)
        assertEquals(listOf("REGISTERED 2" to origin), replies)
    }

    @Test
    fun `a retransmit from the same origin does not register a second connection`() {
        val coordinator = coordinator(mutableListOf())

        coordinator.accept(origin, "Iam alice")
        coordinator.accept(origin, "Iam alice")

        assertEquals(1, coordinator.size)
    }

    @Test
    fun `a new Iam under an existing name from a different origin supersedes, not accumulates`() {
        val coordinator = coordinator(mutableListOf())
        val otherOrigin = InetSocketAddress(loopback, 40002)

        coordinator.accept(origin, "Iam alice")
        coordinator.accept(otherOrigin, "Iam alice")

        assertEquals(1, coordinator.size)
    }

    private fun keepalive() = TransportWireFormat.keepaliveDatagram()

    @Test
    fun `a 0x80 keepalive from a registered origin is dropped with no dispatch`() {
        val replies = mutableListOf<Pair<String, InetSocketAddress>>()
        val coordinator = coordinator(replies)
        coordinator.accept(origin, "Iam alice")
        replies.clear()

        assertTrue(coordinator.accept(origin, keepalive(), "").isSuccess)
        assertTrue(replies.isEmpty())
    }

    @Test
    fun `an unframed non-Iam datagram from an unregistered origin is dropped`() {
        val replies = mutableListOf<Pair<String, InetSocketAddress>>()
        val coordinator = coordinator(replies)

        assertTrue(coordinator.accept(origin, "hello").isSuccess)
        assertEquals(0, coordinator.size)
        assertTrue(replies.isEmpty())
    }

    @Test
    fun `a 0x90 frame reaches a bound bytes handler with the stripped payload verbatim`() {
        val coordinator = coordinator(mutableListOf())
        coordinator.accept(origin, "Iam alice")
        val received = mutableListOf<ByteArray>()
        coordinator.bindBytes(origin, received::add)
        // leading 0x00, an embedded ASCII-whitespace byte, and a trailing 0x0A - all of
        // which String(..).trim() would reshape on the text path; and bytes that trim to "KA".
        val payload = byteArrayOf(0x00, 0x20, 0x4B, 0x41, 0x0A)
        val framed = TransportWireFormat.unreliableDatagram(payload)

        coordinator.accept(origin, framed, String(framed, Charsets.UTF_8).trim())

        assertContentEquals(payload, received.single())
    }

    @Test
    fun `an overdue registration is reported exactly once, and a keepalive between sweeps re-arms it`() {
        val coordinator = coordinator(mutableListOf(), idleTimeoutMillis = 1L)
        coordinator.accept(origin, "Iam alice")
        val reg = coordinator.snapshot().single()
        reg.lastInboundAt = System.nanoTime() - 1_000_000_000L

        coordinator.sweepIdleConnections()
        coordinator.sweepIdleConnections()
        assertEquals(1, disconnects.size)

        coordinator.accept(origin, keepalive(), "")
        reg.lastInboundAt = System.nanoTime() - 1_000_000_000L
        coordinator.sweepIdleConnections()
        assertEquals(2, disconnects.size)
    }

    @Test
    fun `with detection disabled the sweep never reports and accept leaves lastInboundAt untouched`() {
        val coordinator = coordinator(mutableListOf(), idleTimeoutMillis = 0L)
        coordinator.accept(origin, "Iam alice")
        val reg = coordinator.snapshot().single()
        val seeded = reg.lastInboundAt
        reg.lastInboundAt = seeded - 10_000_000_000L
        val forced = reg.lastInboundAt

        coordinator.accept(origin, "hello")
        coordinator.sweepIdleConnections()

        assertEquals(forced, reg.lastInboundAt)
        assertTrue(disconnects.isEmpty())
    }

    @Test
    fun `Registrations findByOrigin round-trips`() {
        val registrations = Registrations()
        val entry = Registration(FakeConnection("c", origin))
        registrations.add(entry)

        assertSame(entry, registrations.findByOrigin(InetSocketAddress(loopback, 40001)))
    }
}
