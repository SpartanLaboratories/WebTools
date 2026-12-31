package com.spartanlabs.testing.integration.webtools.udp

import com.spartanlabs.testing.support.webtools.udp.COUNT_LINE_TEMPLATE
import com.spartanlabs.testing.support.webtools.udp.collectLogsOf
import com.spartanlabs.testing.support.webtools.udp.countedRepeats
import com.spartanlabs.testing.support.webtools.udp.fullWarnings
import com.spartanlabs.webtools.udp.Admission
import com.spartanlabs.webtools.udp.CommonChannel
import com.spartanlabs.webtools.udp.Connection
import com.spartanlabs.webtools.udp.DatagramWarning
import com.spartanlabs.webtools.udp.HandshakeCoordinator
import com.spartanlabs.webtools.udp.MultiConnectionUDPServer
import org.junit.jupiter.api.Tag
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.InetSocketAddress
import kotlin.test.AfterTest
import kotlin.test.BeforeTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

// Integration - the limit on repeated warnings in a live server, on its real timer. Each test binds its
// own server on the common port and stops it at its end; the module's commonUdpPortLock keeps the fixed
// port free of other Gradle workers.
@Tag("integration")
class MultiConnectionUDPServerRepeatedWarningTest {

    private val loopback: InetAddress = InetAddress.getLoopbackAddress()
    private val sender = DatagramSocket()
    private var server: MultiConnectionUDPServer? = null

    /** `admit` throws for the name `boom`. */
    private class DefaultWindowServer : MultiConnectionUDPServer() {
        override fun onClientConnect(connection: Connection) = Unit

        override fun admit(name: String, peer: InetSocketAddress, credential: String): Admission =
            if (name == "boom") error("boom at admit") else Admission.Admitted
    }

    private class WindowedServer(windowMillis: Long) :
        MultiConnectionUDPServer(repeatedWarningWindowMillis = windowMillis) {
        override fun onClientConnect(connection: Connection) = Unit
    }

    private class SmallBufferServer : MultiConnectionUDPServer(receiveBufferBytes = 2048) {
        override fun onClientConnect(connection: Connection) = Unit
    }

    @BeforeTest
    fun noTimerLeftOver() {
        assertTrue(awaitNoTimerThread(), "an earlier server's timer thread is still alive")
    }

    @AfterTest
    fun cleanup() {
        runCatching { server?.stop() }
        sender.close()
    }

    private fun timerThreads(): Int =
        Thread.getAllStackTraces().keys.count { it.name == TIMER_THREAD && it.isAlive }

    private fun awaitNoTimerThread(): Boolean {
        val deadline = System.currentTimeMillis() + TIMEOUT_MILLIS
        while (timerThreads() > 0 && System.currentTimeMillis() < deadline) Thread.sleep(10)
        return timerThreads() == 0
    }

    private fun sendToServer(bytes: ByteArray) =
        sender.send(DatagramPacket(bytes, bytes.size, loopback, MultiConnectionUDPServer.COMMON_LISTEN_PORT))

    private fun sendReservedTags(count: Int) = repeat(count) { sendToServer(byteArrayOf(0x83.toByte())) }

    /** Returns once the server has handled everything sent before it: a bare `Iam` is always answered. */
    private fun barrier() {
        sendToServer("Iam".toByteArray())
        sender.soTimeout = TIMEOUT_MILLIS
        val reply = DatagramPacket(ByteArray(256), 256)
        sender.receive(reply)
        assertEquals("REFUSED malformed", String(reply.data, 0, reply.length, Charsets.UTF_8))
    }

    @Test
    fun `a single warning is written in full and starts no timer thread`() {
        server = DefaultWindowServer()
        collectLogsOf(HandshakeCoordinator::class.java) { collector ->
            sendReservedTags(1)
            barrier()

            assertEquals(1, collector.events.fullWarnings(RESERVED_TAG_TEMPLATE))
            assertEquals(0, timerThreads())
        }
    }

    @Test
    fun `five reserved tags give one WARN, and stop writes a count of 4`() {
        val live = DefaultWindowServer().also { server = it }
        collectLogsOf(HandshakeCoordinator::class.java) { collector ->
            sendReservedTags(5)
            barrier()
            assertEquals(
                0L,
                collector.events.countedRepeats(DatagramWarning.RESERVED_TAG.phrase),
                "the window is still open",
            )

            assertTrue(live.stop().isSuccess)

            assertTrue(collector.await { it.countedRepeats(DatagramWarning.RESERVED_TAG.phrase) == 4L })
            assertEquals(1, collector.events.fullWarnings(RESERVED_TAG_TEMPLATE))
        }
    }

    @Test
    fun `a throwing admit is counted under both of its warnings, each on its own logger`() {
        val live = DefaultWindowServer().also { server = it }
        collectLogsOf(HandshakeCoordinator::class.java) { coordinatorLog ->
            collectLogsOf(MultiConnectionUDPServer::class.java) { serverLog ->
                repeat(3) { sendToServer("Iam boom".toByteArray()) }
                barrier()

                assertTrue(live.stop().isSuccess)

                assertTrue(coordinatorLog.await { it.countedRepeats(DatagramWarning.ADMIT_THREW.phrase) == 2L })
                assertTrue(serverLog.await { it.countedRepeats(DatagramWarning.HANDLING_FAILED.phrase) == 2L })
                assertEquals(
                    1, coordinatorLog.events.fullWarnings("admit(...) threw for '{}' from {} - dropping the handshake"),
                )
                assertEquals(1, serverLog.events.fullWarnings("Failed to handle incoming datagram: {}"))
            }
        }
    }

    @Test
    fun `two oversized datagrams give one truncation WARN, and stop writes a count of 1`() {
        val live = SmallBufferServer().also { server = it }
        collectLogsOf(CommonChannel::class.java) { collector ->
            repeat(2) { sendToServer(ByteArray(4096) { 'x'.code.toByte() }) }
            barrier()

            assertTrue(live.stop().isSuccess)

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
    fun `a 500 ms window writes its count without stop, on the timer thread, which then ends`() {
        server = WindowedServer(windowMillis = 500L)
        collectLogsOf(HandshakeCoordinator::class.java) { collector ->
            sendReservedTags(20)

            assertTrue(
                collector.await { events ->
                    events.fullWarnings(RESERVED_TAG_TEMPLATE) +
                        events.countedRepeats(DatagramWarning.RESERVED_TAG.phrase) == 20L
                },
                "had ${collector.events.map { it.formattedMessage }}",
            )
            val countLines = collector.events.filter { it.message == COUNT_LINE_TEMPLATE }
            assertTrue(countLines.isNotEmpty())
            assertEquals(setOf(TIMER_THREAD), countLines.map { it.threadName }.toSet())
            assertTrue(awaitNoTimerThread(), "the timer thread ends once no count is open")
        }
    }

    @Test
    fun `a disabled window writes every warning in full, with no count and no timer thread`() {
        server = WindowedServer(MultiConnectionUDPServer.DISABLED_REPEATED_WARNING_WINDOW)
        collectLogsOf(HandshakeCoordinator::class.java) { collector ->
            sendReservedTags(5)
            barrier()

            assertEquals(5, collector.events.fullWarnings(RESERVED_TAG_TEMPLATE))
            assertTrue(collector.events.none { it.message == COUNT_LINE_TEMPLATE })
            assertEquals(0, timerThreads())
        }
    }

    private companion object {
        const val TIMER_THREAD = "mcups-warnings"
        const val TIMEOUT_MILLIS = 5_000
        const val RESERVED_TAG_TEMPLATE = "Unhandled datagram type 0x{} from {}, dropping"
    }
}
