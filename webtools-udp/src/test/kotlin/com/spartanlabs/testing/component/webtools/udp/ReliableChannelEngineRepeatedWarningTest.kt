package com.spartanlabs.testing.component.webtools.udp

import ch.qos.logback.classic.Level
import com.spartanlabs.testing.support.webtools.udp.FakeOneShotSchedule
import com.spartanlabs.testing.support.webtools.udp.captureLogsOf
import com.spartanlabs.testing.support.webtools.udp.countedRepeats
import com.spartanlabs.webtools.udp.DatagramWarning
import com.spartanlabs.webtools.udp.ReliableChannelEngine
import com.spartanlabs.webtools.udp.RepeatedWarningLimit
import org.junit.jupiter.api.Tag
import kotlin.test.Test
import kotlin.test.assertEquals

// Component - the engine's warnings go through the limit its owner passes in.
@Tag("component")
class ReliableChannelEngineRepeatedWarningTest {

    private val limit = RepeatedWarningLimit(10_000L, FakeOneShotSchedule())

    private fun engine() = ReliableChannelEngine(sendRaw = { Result.success(Unit) }, warningLimit = limit)

    @Test
    fun `each of the three warnings, drawn three times, gives one WARN, two DEBUG lines and a count of 2`() {
        val inputs = mapOf(
            DatagramWarning.MALFORMED_RELIABLE_DATA to 0xA0.toByte(),
            DatagramWarning.MALFORMED_RELIABLE_ACK to 0xA1.toByte(),
            DatagramWarning.UNRECOGNIZED_BY_ENGINE to 0x42.toByte(),
        )
        val engine = engine()
        captureLogsOf(ReliableChannelEngine::class.java, Level.DEBUG) { events ->
            inputs.forEach { (kind, tag) ->
                val before = events.size
                repeat(3) { engine.onInboundDatagram(byteArrayOf(tag)) }
                assertEquals(
                    listOf(Level.WARN, Level.DEBUG, Level.DEBUG),
                    events.drop(before).map { it.level },
                    "$kind",
                )
            }

            limit.close()
            inputs.keys.forEach { kind -> assertEquals(2L, events.countedRepeats(kind.phrase), "$kind") }
        }
    }

    @Test
    fun `two engines that share a limit give one WARN between them`() {
        captureLogsOf(ReliableChannelEngine::class.java, Level.DEBUG) { events ->
            repeat(2) { engine().onInboundDatagram(byteArrayOf(0xA0.toByte())) }

            assertEquals(listOf(Level.WARN, Level.DEBUG), events.map { it.level })
            limit.close()
            assertEquals(1L, events.countedRepeats(DatagramWarning.MALFORMED_RELIABLE_DATA.phrase))
        }
    }
}
