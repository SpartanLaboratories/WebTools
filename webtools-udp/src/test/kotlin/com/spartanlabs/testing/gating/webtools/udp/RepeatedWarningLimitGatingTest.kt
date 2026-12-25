package com.spartanlabs.testing.gating.webtools.udp

import ch.qos.logback.classic.Level
import com.spartanlabs.testing.support.webtools.udp.FakeOneShotSchedule
import com.spartanlabs.testing.support.webtools.udp.captureLogsOf
import com.spartanlabs.testing.support.webtools.udp.countedRepeats
import com.spartanlabs.webtools.udp.DatagramWarning
import com.spartanlabs.webtools.udp.RepeatedWarningLimit
import org.junit.jupiter.api.Tag
import org.slf4j.LoggerFactory
import kotlin.test.Test
import kotlin.test.assertEquals

// Gating - the one promise of the limit on repeated warnings: the first in full, the next ones held back,
// and none of them lost.
@Tag("gating")
class RepeatedWarningLimitGatingTest {

    private val log = LoggerFactory.getLogger(RepeatedWarningLimitGatingTest::class.java)

    @Test
    fun `a repeated warning is written at WARN, then at DEBUG, and counted at the window's end and at close`() {
        val schedule = FakeOneShotSchedule()
        val limit = RepeatedWarningLimit(10_000L, schedule)
        val kind = DatagramWarning.RESERVED_TAG
        captureLogsOf(RepeatedWarningLimitGatingTest::class.java, Level.DEBUG) { events ->
            repeat(2) { limit.warn(log, kind, "dropped {}", it) }
            assertEquals(listOf(Level.WARN, Level.DEBUG), events.map { it.level })

            schedule.runNext()
            assertEquals(1L, events.countedRepeats(kind.phrase), "at the window's end")

            limit.warn(log, kind, "dropped {}", 2)
            limit.close()
            assertEquals(2L, events.countedRepeats(kind.phrase), "at close")
            assertEquals(listOf(Level.WARN, Level.DEBUG, Level.WARN, Level.DEBUG, Level.WARN), events.map { it.level })
        }
    }
}
