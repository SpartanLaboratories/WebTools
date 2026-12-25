package com.spartanlabs.testing.component.webtools.udp

import ch.qos.logback.classic.Level
import ch.qos.logback.classic.spi.ILoggingEvent
import com.spartanlabs.testing.support.webtools.udp.COUNT_LINE_TEMPLATE
import com.spartanlabs.testing.support.webtools.udp.FakeOneShotSchedule
import com.spartanlabs.testing.support.webtools.udp.FakePeriodicSchedule
import com.spartanlabs.testing.support.webtools.udp.LogCollector
import com.spartanlabs.testing.support.webtools.udp.collectLogsOf
import com.spartanlabs.testing.support.webtools.udp.countedRepeats
import com.spartanlabs.webtools.udp.DatagramWarning
import com.spartanlabs.webtools.udp.DeliveryMode
import com.spartanlabs.webtools.udp.MultiConnectionUDPClient
import com.spartanlabs.webtools.udp.MultiConnectionUDPServer
import com.spartanlabs.webtools.udp.ReliableChannelEngine
import com.spartanlabs.webtools.udp.RepeatedWarningLimit
import com.spartanlabs.webtools.udp.TransportWireFormat
import com.spartanlabs.webtools.udp.UdpChannel
import org.junit.jupiter.api.Tag
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.util.concurrent.CopyOnWriteArrayList
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

// Component - the warnings of the client's listener go through its limit, over a real socket against a
// loopback peer DatagramSocket. The lines are written by the listener thread, hence collectLogsOf.
@Tag("component")
class MultiConnectionUDPClientRepeatedWarningTest {

    private val loopback: InetAddress = InetAddress.getLoopbackAddress()
    private val peer = DatagramSocket()
    private val client = MultiConnectionUDPClient(
        loopback,
        peer.localPort,
        MultiConnectionUDPServer.DEFAULT_RECEIVE_BUFFER_BYTES,
        FakePeriodicSchedule(),
        FakePeriodicSchedule(),
        FakePeriodicSchedule(),
        UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES,
        RepeatedWarningLimit(10_000L, FakeOneShotSchedule()),
    )

    @AfterTest
    fun cleanup() {
        runCatching { client.stop() }
        peer.close()
    }

    private fun bytesOf(vararg values: Int) = ByteArray(values.size) { values[it].toByte() }

    private fun sendToClient(bytes: ByteArray) =
        peer.send(DatagramPacket(bytes, bytes.size, loopback, client.localPort))

    /** Collects the client's own logger and its engine's, both at DEBUG. */
    private fun collectBoth(block: (client: LogCollector, engine: LogCollector) -> Unit) =
        collectLogsOf(MultiConnectionUDPClient::class.java, Level.DEBUG) { clientLog ->
            collectLogsOf(ReliableChannelEngine::class.java, Level.DEBUG) { engineLog -> block(clientLog, engineLog) }
        }

    private fun List<ILoggingEvent>.levelsOf(template: String) = filter { it.message == template }.map { it.level }

    @Test
    fun `each dropped datagram, sent twice, gives one WARN and one DEBUG line, and stop writes a count of 1 per kind`() {
        val clientDrops = mapOf(
            DatagramWarning.MALFORMED_PROBE to
                (bytesOf(0x81) to "Malformed 0x81 probe from server, dropping"),
            DatagramWarning.MALFORMED_UNRELIABLE to
                (bytesOf(0x90) to "Malformed 0x90 datagram from server, dropping"),
            DatagramWarning.UNSUPPORTED_UNRELIABLE_CHANNEL to
                (bytesOf(0x90, 0x01, 0x07) to
                    "Unreliable datagram on unsupported channel 0x{} from {}; sender may be a newer 2.x, dropping"),
            DatagramWarning.UNSUPPORTED_RELIABLE_CHANNEL to
                (bytesOf(0xA0, 0x01) to
                    "Reliable datagram on unsupported channel 0x{} from {}; sender may be a newer 2.x, dropping"),
            DatagramWarning.UNFRAMED_FROM_SERVER to
                ("x".toByteArray() to "Unframed/unknown datagram from server (byte0={}), dropping"),
        )
        val received = CopyOnWriteArrayList<Byte>()
        assertTrue(client.channel(DeliveryMode.UNRELIABLE).actuateBytes { received += it[0] }.isSuccess)

        collectBoth { clientLog, engineLog ->
            clientDrops.values.forEach { (datagram, _) -> repeat(2) { sendToClient(datagram) } }
            repeat(2) { sendToClient(bytesOf(0xA0, 0x00)) } // on channel 0x00, too short for its header
            repeat(2) { sendToClient(bytesOf(0x83)) } // a reserved tag
            sendToClient(TransportWireFormat.unreliableDatagram(byteArrayOf(9)))
            val deadline = System.currentTimeMillis() + 5_000
            while (received.isEmpty() && System.currentTimeMillis() < deadline) Thread.sleep(20)
            assertEquals(listOf<Byte>(9), received.toList(), "only the good frame is delivered")

            clientDrops.forEach { (kind, drop) ->
                assertEquals(listOf(Level.WARN, Level.DEBUG), clientLog.events.levelsOf(drop.second), "$kind")
            }
            assertEquals(
                listOf(Level.WARN, Level.DEBUG),
                engineLog.events.levelsOf("Malformed 0xA0 reliable-data datagram, dropping"),
            )
            assertEquals(
                listOf(Level.DEBUG, Level.DEBUG),
                clientLog.events.levelsOf("Unhandled datagram type 0x{} from server, dropping"),
                "the client's reserved-tag drop stays at DEBUG",
            )

            assertTrue(client.stop().isSuccess)

            clientDrops.keys.forEach { kind -> assertEquals(1L, clientLog.events.countedRepeats(kind.phrase), "$kind") }
            assertEquals(1L, engineLog.events.countedRepeats(DatagramWarning.MALFORMED_RELIABLE_DATA.phrase))
            assertEquals(
                clientDrops.size, clientLog.events.count { it.message == COUNT_LINE_TEMPLATE },
                "no count for the reserved tag",
            )
        }
    }
}
