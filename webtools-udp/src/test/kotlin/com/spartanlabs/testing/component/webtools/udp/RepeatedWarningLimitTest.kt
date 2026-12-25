package com.spartanlabs.testing.component.webtools.udp

import ch.qos.logback.classic.Level
import ch.qos.logback.classic.spi.ILoggingEvent
import com.spartanlabs.testing.support.webtools.udp.COUNT_LINE_TEMPLATE
import com.spartanlabs.testing.support.webtools.udp.FakeOneShotSchedule
import com.spartanlabs.testing.support.webtools.udp.captureLogsOf
import com.spartanlabs.testing.support.webtools.udp.countedRepeats
import com.spartanlabs.testing.support.webtools.udp.fullWarnings
import com.spartanlabs.webtools.udp.DatagramWarning
import com.spartanlabs.webtools.udp.RepeatedWarningLimit
import com.spartanlabs.webtools.udp.WarningKind
import org.junit.jupiter.api.Tag
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import java.util.concurrent.TimeUnit
import kotlin.test.Test
import kotlin.test.assertContentEquals
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

// Component - the window logic of RepeatedWarningLimit, with a fake schedule and a clock moved by hand.
@Tag("component")
class RepeatedWarningLimitTest {

    private val log = LoggerFactory.getLogger(RepeatedWarningLimitTest::class.java)
    private val schedule = FakeOneShotSchedule()
    private var now = 0L

    private fun limit(windowMillis: Long = WINDOW_MILLIS) = RepeatedWarningLimit(windowMillis, schedule) { now }

    private fun advanceSeconds(seconds: Long) {
        now += TimeUnit.SECONDS.toNanos(seconds)
    }

    private fun RepeatedWarningLimit.drop(sender: String, kind: WarningKind = KIND) = warn(log, kind, TEMPLATE, sender)

    private fun <T> captured(block: (List<ILoggingEvent>) -> T): T =
        captureLogsOf(RepeatedWarningLimitTest::class.java, Level.DEBUG, block)

    private fun List<ILoggingEvent>.levels() = map { it.level }

    private fun List<ILoggingEvent>.countLines() = filter { it.message == COUNT_LINE_TEMPLATE }

    // --- one window ---

    @Test
    fun `the first warning is written in full at WARN and schedules nothing`() = captured { events ->
        limit().drop("a")

        assertEquals(Level.WARN, events.single().level)
        assertEquals("dropped from a", events.single().formattedMessage)
        assertTrue(schedule.scheduleCalls.isEmpty())
    }

    @Test
    fun `a repeat inside the window is written in full at DEBUG and schedules the count for the window's end`() = captured { events ->
        val limit = limit()
        limit.drop("a")
        advanceSeconds(4)

        limit.drop("b")

        assertEquals(listOf(Level.WARN, Level.DEBUG), events.levels())
        assertEquals(TEMPLATE, events.last().message)
        assertContentEquals(arrayOf<Any?>("b"), events.last().argumentArray)
        assertEquals(listOf(TimeUnit.SECONDS.toNanos(6)), schedule.scheduleCalls.map { it.delayNanos })
    }

    @Test
    fun `a third warning in the window schedules nothing more`() = captured { events ->
        val limit = limit()
        repeat(3) { limit.drop("a") }

        assertEquals(listOf(Level.WARN, Level.DEBUG, Level.DEBUG), events.levels())
        assertEquals(1, schedule.scheduleCalls.size)
    }

    @Test
    fun `a trailing throwable is on the full line and on the DEBUG line`() = captured { events ->
        val limit = limit()
        repeat(2) { limit.warn(log, KIND, "dropped from {}", "a", IllegalStateException("cause $it")) }

        assertEquals(listOf(Level.WARN, Level.DEBUG), events.levels())
        assertEquals(listOf("dropped from a", "dropped from a"), events.map { it.formattedMessage })
        assertEquals(listOf("cause 0", "cause 1"), events.map { it.throwableProxy?.message })
    }

    // --- the end of a window ---

    @Test
    fun `the end of the window writes one WARN with the phrase, the count and the period`() = captured { events ->
        val limit = limit()
        repeat(3) { limit.drop("a") }
        advanceSeconds(10)

        schedule.runNext()

        val count = events.countLines().single()
        assertEquals(Level.WARN, count.level)
        assertEquals(
            "Repeated warning \"${KIND.phrase}\": 2 more in the last 10.0s, logged at DEBUG only",
            count.formattedMessage,
        )
    }

    @Test
    fun `the next window opens as soon as the count is written - the next warning is held back`() = captured { events ->
        val limit = limit()
        repeat(2) { limit.drop("a") }
        advanceSeconds(10)
        schedule.runNext()

        limit.drop("b")

        assertEquals(Level.DEBUG, events.last().level)
        assertEquals(1, events.fullWarnings(TEMPLATE))
        assertEquals(TimeUnit.SECONDS.toNanos(10), schedule.scheduleCalls.last().delayNanos)
    }

    @Test
    fun `after a window in which nothing was held back the next warning is written in full`() = captured { events ->
        val limit = limit()
        limit.drop("a")
        advanceSeconds(10)
        limit.drop("b")
        assertEquals(listOf(Level.WARN, Level.WARN), events.levels(), "after a window with one warning")

        limit.drop("c")
        advanceSeconds(10)
        schedule.runNext()
        advanceSeconds(10)
        limit.drop("d")

        assertEquals(Level.WARN, events.last().level, "after the quiet window that followed a count")
        assertEquals("dropped from d", events.last().formattedMessage)
    }

    @Test
    fun `a repeat after the window's end, with the count still to be written, is held back and joins that count`() = captured { events ->
        val limit = limit()
        repeat(2) { limit.drop("a") }
        advanceSeconds(11)

        limit.drop("b")

        assertEquals(Level.DEBUG, events.last().level)
        assertEquals(1, events.fullWarnings(TEMPLATE))
        schedule.runNext()
        assertEquals(2L, events.countedRepeats(KIND.phrase))
        assertEquals("11.0s", events.countLines().single().argumentArray[2])
    }

    @Test
    fun `two kinds are counted apart`() = captured { events ->
        val limit = limit()
        repeat(2) { limit.drop("a", KIND) }
        repeat(4) { limit.drop("a", OTHER_KIND) }

        assertEquals(2, events.fullWarnings(TEMPLATE))
        limit.close()
        assertEquals(1L, events.countedRepeats(KIND.phrase))
        assertEquals(3L, events.countedRepeats(OTHER_KIND.phrase))
    }

    @Test
    fun `a clock that overflows inside a window changes nothing`() = captured { events ->
        now = Long.MAX_VALUE - TimeUnit.SECONDS.toNanos(2)
        val limit = limit()
        limit.drop("a")
        advanceSeconds(4)
        assertTrue(now < 0, "the clock has overflowed")

        limit.drop("b")
        assertEquals(Level.DEBUG, events.last().level)
        assertEquals(TimeUnit.SECONDS.toNanos(6), schedule.scheduleCalls.single().delayNanos)

        advanceSeconds(6)
        schedule.runNext()
        assertEquals("10.0s", events.countLines().single().argumentArray[2])
    }

    // --- a schedule that fails ---

    @Test
    fun `a schedule that fails still holds the warning back, and the next repeat schedules again`() = captured { events ->
        val limit = limit()
        limit.drop("a")
        schedule.scheduleResult = Result.failure(IllegalStateException("no thread"))

        limit.drop("b")

        assertEquals(1, events.fullWarnings(TEMPLATE))
        val note = events.single { it.message == "Could not schedule the count of repeated warnings, the next one tries again" }
        assertEquals(Level.DEBUG, note.level)
        assertEquals("no thread", note.throwableProxy?.message)
        assertEquals(Level.DEBUG, events.single { it.formattedMessage == "dropped from b" }.level)

        schedule.scheduleResult = Result.success(Unit)
        limit.drop("c")
        assertEquals(2, schedule.scheduleCalls.size)
        advanceSeconds(10)
        schedule.runNext()
        assertEquals(2L, events.countedRepeats(KIND.phrase), "the count includes both repeats")
    }

    @Test
    fun `a repeat after the window's end, when the first schedule failed, schedules the count at once`() = captured { events ->
        val limit = limit()
        limit.drop("a")
        schedule.scheduleResult = Result.failure(IllegalStateException("no thread"))
        limit.drop("b")
        advanceSeconds(11)
        schedule.scheduleResult = Result.success(Unit)

        limit.drop("c")

        assertEquals(Level.DEBUG, events.last().level)
        assertEquals(1, events.fullWarnings(TEMPLATE))
        assertEquals(0L, schedule.scheduleCalls.last().delayNanos)
        schedule.runNext()
        assertEquals(2L, events.countedRepeats(KIND.phrase))
    }

    @Test
    fun `close writes a count that could never be scheduled`() = captured { events ->
        val limit = limit()
        schedule.scheduleResult = Result.failure(IllegalStateException("no thread"))
        repeat(3) { limit.drop("a") }

        limit.close()

        assertEquals(2L, events.countedRepeats(KIND.phrase))
    }

    // --- window 0, close, validation ---

    @Test
    fun `a window of 0 writes every warning at WARN and schedules nothing`() = captured { events ->
        val limit = limit(windowMillis = 0L)
        repeat(5) { limit.drop("a") }

        assertEquals(List(5) { Level.WARN }, events.levels())
        assertTrue(schedule.scheduleCalls.isEmpty())
    }

    @Test
    fun `close writes every open count, shuts the schedule, and later warnings are written in full`() = captured { events ->
        val limit = limit()
        repeat(3) { limit.drop("a", KIND) }
        repeat(2) { limit.drop("a", OTHER_KIND) }
        advanceSeconds(3)

        limit.close()

        assertEquals(2, events.countLines().size)
        assertEquals(2L, events.countedRepeats(KIND.phrase))
        assertEquals(1L, events.countedRepeats(OTHER_KIND.phrase))
        assertEquals(setOf<Any?>("3.0s"), events.countLines().map { it.argumentArray[2] }.toSet())
        assertEquals(1, schedule.shutdownCalls)

        val before = events.size
        repeat(2) { limit.drop("late") }
        assertEquals(listOf(Level.WARN, Level.WARN), events.drop(before).levels())
    }

    @Test
    fun `a log target that throws on one count loses no other count, and close returns normally`() = captured { events ->
        val failing = FailsOnFirstCount(log)
        val limit = limit()
        listOf(KIND, OTHER_KIND, THIRD_KIND).forEach { kind ->
            repeat(2) { limit.warn(failing, kind, TEMPLATE, "a") }
        }

        limit.close()

        assertEquals(1, failing.failures)
        assertEquals(2, events.countLines().size, "the counts of the other two kinds")
        assertEquals(1, schedule.shutdownCalls)
    }

    @Test
    fun `a second close writes nothing more`() = captured { events ->
        val limit = limit()
        repeat(2) { limit.drop("a") }
        limit.close()
        val before = events.size

        limit.close()

        assertEquals(before, events.size)
    }

    @Test
    fun `a task that runs after close writes nothing`() = captured { events ->
        val limit = limit()
        repeat(2) { limit.drop("a") }
        limit.close()
        val before = events.size

        schedule.scheduleCalls.last().task()

        assertEquals(before, events.size)
    }

    @Test
    fun `a negative window is rejected`() {
        listOf(-1L, Long.MIN_VALUE).forEach { window ->
            assertFailsWith<IllegalArgumentException>("window $window must be rejected") { limit(window) }
        }
    }

    /** Throws on the first count line it is given and hands everything else to [target]. */
    private class FailsOnFirstCount(private val target: Logger) : Logger by target {
        var failures = 0
            private set

        override fun warn(format: String?, vararg arguments: Any?) {
            if (format == COUNT_LINE_TEMPLATE && failures == 0) {
                failures++
                throw IllegalStateException("the log target failed")
            }
            target.warn(format, *arguments)
        }
    }

    private companion object {
        const val WINDOW_MILLIS = 10_000L
        const val TEMPLATE = "dropped from {}"
        val KIND = DatagramWarning.RESERVED_TAG
        val OTHER_KIND = DatagramWarning.UNFRAMED
        val THIRD_KIND = DatagramWarning.MALFORMED_PROBE
    }
}
