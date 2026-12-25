package com.spartanlabs.testing.nonfunctional.webtools.udp

import com.spartanlabs.testing.support.webtools.udp.collectLogsOf
import com.spartanlabs.testing.support.webtools.udp.countedRepeats
import com.spartanlabs.testing.support.webtools.udp.fullWarnings
import com.spartanlabs.webtools.udp.Connection
import com.spartanlabs.webtools.udp.DatagramWarning
import com.spartanlabs.webtools.udp.HandshakeCoordinator
import com.spartanlabs.webtools.udp.MultiConnectionUDPServer
import org.junit.jupiter.api.Tag
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

// Non-functional - what a sender that changes its source port can write to the server's log.
@Tag("nonfunctional")
class MultiConnectionUDPServerRepeatedWarningNonFunctionalTest {

    private val loopback: InetAddress = InetAddress.getLoopbackAddress()
    private val sockets = mutableListOf<DatagramSocket>()
    private var server: MultiConnectionUDPServer? = null

    private class PlainServer : MultiConnectionUDPServer() {
        override fun onClientConnect(connection: Connection) = Unit
    }

    @AfterTest
    fun cleanup() {
        runCatching { server?.stop() }
        sockets.forEach { it.close() }
    }

    private fun DatagramSocket.sendToServer(bytes: ByteArray) =
        send(DatagramPacket(bytes, bytes.size, loopback, MultiConnectionUDPServer.COMMON_LISTEN_PORT))

    @Test
    fun `reserved tags from 200 source ports give one full WARN and counts for the other 199, not a line per source`() {
        val live = PlainServer().also { server = it }
        repeat(SOURCES) { sockets += DatagramSocket() }

        collectLogsOf(HandshakeCoordinator::class.java) { collector ->
            sockets.forEach { it.sendToServer(byteArrayOf(0x83.toByte())) }
            // A bare `Iam` is always answered, so its reply says the server has handled all of the above.
            sockets.last().run {
                sendToServer("Iam".toByteArray())
                soTimeout = 5_000
                receive(DatagramPacket(ByteArray(256), 256))
            }
            assertTrue(live.stop().isSuccess)

            assertTrue(
                collector.await { it.countedRepeats(DatagramWarning.RESERVED_TAG.phrase) == SOURCES - 1L },
                "had ${collector.events.map { it.formattedMessage }}",
            )
            assertEquals(1, collector.events.fullWarnings("Unhandled datagram type 0x{} from {}, dropping"))
        }
    }

    private companion object {
        const val SOURCES = 200
    }
}
