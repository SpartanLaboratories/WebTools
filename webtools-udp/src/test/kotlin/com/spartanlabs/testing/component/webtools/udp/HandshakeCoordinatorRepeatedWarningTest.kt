package com.spartanlabs.testing.component.webtools.udp

import ch.qos.logback.classic.Level
import com.spartanlabs.testing.support.webtools.udp.COUNT_LINE_TEMPLATE
import com.spartanlabs.testing.support.webtools.udp.FakeConnection
import com.spartanlabs.testing.support.webtools.udp.FakeOneShotSchedule
import com.spartanlabs.testing.support.webtools.udp.FakePeriodicSchedule
import com.spartanlabs.testing.support.webtools.udp.captureLogsOf
import com.spartanlabs.testing.support.webtools.udp.countedRepeats
import com.spartanlabs.testing.support.webtools.udp.fullWarnings
import com.spartanlabs.webtools.udp.Admission
import com.spartanlabs.webtools.udp.DatagramWarning
import com.spartanlabs.webtools.udp.HandshakeCoordinator
import com.spartanlabs.webtools.udp.HandshakeDefect
import com.spartanlabs.webtools.udp.ReliableChannelEngine
import com.spartanlabs.webtools.udp.RepeatedWarningLimit
import com.spartanlabs.webtools.udp.UdpChannel
import com.spartanlabs.webtools.udp.WarningKind
import org.junit.jupiter.api.Tag
import java.net.InetAddress
import java.net.InetSocketAddress
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

// Component - every warning of the coordinator goes through its limit, each under a kind of its own.
@Tag("component")
class HandshakeCoordinatorRepeatedWarningTest {

    private val loopback: InetAddress = InetAddress.getLoopbackAddress()
    private val registered = InetSocketAddress(loopback, 42001)
    private val alsoRegistered = InetSocketAddress(loopback, 42003)
    private val stranger = InetSocketAddress(loopback, 42002)
    private val replies = mutableListOf<String>()
    private val limit = RepeatedWarningLimit(10_000L, FakeOneShotSchedule())

    private val coordinator = HandshakeCoordinator(
        newConnection = { name, peer, _ -> FakeConnection(name, peer) },
        sender = { bytes, _ -> replies += String(bytes, Charsets.UTF_8); Result.success(Unit) },
        onRegistered = {},
        admit = { name, _, _ -> if (name == "boom") error("boom at admit") else Admission.Admitted },
        dispatch = { it() },
        onDisconnect = { _, _ -> },
        idleTimeoutMillis = 0L,
        keepAliveSchedule = FakePeriodicSchedule(),
        probeSchedule = FakePeriodicSchedule(),
        retransmitSchedule = FakePeriodicSchedule(),
        reliableMaxMessageBytes = UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES,
        warningLimit = limit,
    )

    private class Case(val kind: WarningKind, val origin: InetSocketAddress, val datagram: ByteArray)

    private fun bytesOf(vararg values: Int) = ByteArray(values.size) { values[it].toByte() }

    private fun receive(origin: InetSocketAddress, bytes: ByteArray) =
        coordinator.accept(origin, bytes, String(bytes, Charsets.UTF_8).trim())

    @Test
    fun `each of the eight warnings, drawn three times, gives one WARN, two DEBUG lines and a count of 2`() {
        val cases = listOf(
            Case(DatagramWarning.MALFORMED_PROBE, registered, bytesOf(0x81)),
            Case(DatagramWarning.MALFORMED_UNRELIABLE, stranger, bytesOf(0x90)),
            Case(DatagramWarning.UNSUPPORTED_RELIABLE_CHANNEL, registered, bytesOf(0xA0, 0x01)),
            Case(DatagramWarning.RESERVED_TAG, stranger, bytesOf(0x83)),
            Case(DatagramWarning.UNFRAMED, stranger, "hello".toByteArray()),
            Case(HandshakeDefect.NAME_MISSING, stranger, "Iam".toByteArray()),
            Case(DatagramWarning.ADMIT_THREW, stranger, "Iam boom".toByteArray()),
            Case(DatagramWarning.UNSUPPORTED_UNRELIABLE_CHANNEL, registered, bytesOf(0x90, 0x01, 0x05)),
        )
        captureLogsOf(HandshakeCoordinator::class.java, Level.DEBUG) { events ->
            assertTrue(receive(registered, "Iam alice".toByteArray()).isSuccess)

            cases.forEach { case ->
                val before = events.size
                repeat(3) { receive(case.origin, case.datagram) }
                val lines = events.drop(before)
                assertEquals(
                    listOf(Level.WARN, Level.DEBUG, Level.DEBUG), lines.map { it.level },
                    "${case.kind}: ${lines.map { it.formattedMessage }}",
                )
                assertEquals(1, lines.map { it.message }.toSet().size, "${case.kind} keeps its text at both levels")
            }

            limit.close()
            cases.forEach { case -> assertEquals(2L, events.countedRepeats(case.kind.phrase), "${case.kind}") }
            assertEquals(cases.size, events.count { it.message == COUNT_LINE_TEMPLATE })
        }
    }

    @Test
    fun `the engines of two registered origins share the coordinator's limit`() {
        assertTrue(receive(registered, "Iam alice".toByteArray()).isSuccess)
        assertTrue(receive(alsoRegistered, "Iam bob".toByteArray()).isSuccess)
        captureLogsOf(ReliableChannelEngine::class.java, Level.DEBUG) { events ->
            listOf(registered, alsoRegistered).forEach { origin -> receive(origin, bytesOf(0xA0, 0x00)) }

            assertEquals(listOf(Level.WARN, Level.DEBUG), events.map { it.level })
            limit.close()
            assertEquals(1L, events.countedRepeats(DatagramWarning.MALFORMED_RELIABLE_DATA.phrase))
        }
    }

    @Test
    fun `no line about a throwing admit carries the credential`() {
        captureLogsOf(HandshakeCoordinator::class.java, Level.DEBUG) { events ->
            repeat(3) { receive(stranger, "Iam boom leak-cred".toByteArray()) }
            limit.close()

            assertEquals(1, events.fullWarnings("admit(...) threw for '{}' from {} - dropping the handshake"))
            assertEquals(2L, events.countedRepeats(DatagramWarning.ADMIT_THREW.phrase))
            assertTrue(events.none { "leak-cred" in it.formattedMessage }, "had ${events.map { it.formattedMessage }}")
        }
    }

    @Test
    fun `the three handshake defects are counted apart, no line carries the name or the credential, and every refusal is sent`() {
        captureLogsOf(HandshakeCoordinator::class.java, Level.DEBUG) { events ->
            listOf("Iam", "Iam  leak-cred", "Iam leak-name  leak-cred").forEach { line ->
                repeat(3) { receive(stranger, line.toByteArray()) }
            }
            limit.close()

            assertEquals(3, events.fullWarnings("Refusing malformed handshake from {} ({}); origin registered: {}"))
            HandshakeDefect.entries.forEach { defect ->
                assertEquals(2L, events.countedRepeats(defect.phrase), "$defect")
            }
            assertTrue(
                events.none { "leak-name" in it.formattedMessage || "leak-cred" in it.formattedMessage },
                "had ${events.map { it.formattedMessage }}",
            )
        }
        assertEquals(List(9) { "REFUSED malformed" }, replies)
    }
}
