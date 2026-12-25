package com.spartanlabs.testing.nonfunctional.webtools.udp

import ch.qos.logback.classic.spi.ILoggingEvent
import com.spartanlabs.testing.support.webtools.udp.COUNT_LINE_TEMPLATE
import com.spartanlabs.testing.support.webtools.udp.LogCollector
import com.spartanlabs.testing.support.webtools.udp.collectLogsOf
import com.spartanlabs.testing.support.webtools.udp.countedRepeats
import com.spartanlabs.testing.support.webtools.udp.fullWarnings
import com.spartanlabs.webtools.udp.DatagramWarning
import com.spartanlabs.webtools.udp.OneShotScheduler
import com.spartanlabs.webtools.udp.RepeatedWarningLimit
import org.junit.jupiter.api.Tag
import org.slf4j.LoggerFactory
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import kotlin.concurrent.thread
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

// Non-functional - RepeatedWarningLimit under contention: no warning is lost or counted twice.
@Tag("nonfunctional")
class RepeatedWarningLimitNonFunctionalTest {

    private val log = LoggerFactory.getLogger(RepeatedWarningLimitNonFunctionalTest::class.java)
    private val kinds = DatagramWarning.entries.take(4)
    private val limit = RepeatedWarningLimit(WINDOW_MILLIS, OneShotScheduler(TIMER_THREAD))

    private fun warn(i: Int) = limit.warn(log, kinds[i % kinds.size], TEMPLATE, i)

    private fun joinAll(callers: List<Thread>) {
        callers.forEach { it.join(TIMEOUT_MILLIS) }
        assertTrue(callers.none { it.isAlive }, "every caller returned")
    }

    private fun List<ILoggingEvent>.fullAndCounted(): Long =
        fullWarnings(TEMPLATE) + kinds.sumOf { countedRepeats(it.phrase) }

    /** Awaited: the timer may write a count it had already taken just after close() returns. */
    private fun assertAccountsFor(expected: Long, collector: LogCollector) {
        assertTrue(
            collector.await { it.fullAndCounted() == expected },
            "expected $expected, had ${collector.events.fullWarnings(TEMPLATE)} in full and " +
                "${kinds.map { collector.events.countedRepeats(it.phrase) }} counted",
        )
    }

    private fun assertTimerThreadEnds() {
        fun live() = Thread.getAllStackTraces().keys.count { it.name == TIMER_THREAD && it.isAlive }
        val deadline = System.currentTimeMillis() + TIMEOUT_MILLIS
        while (live() > 0 && System.currentTimeMillis() < deadline) Thread.sleep(10)
        assertEquals(0, live(), "timer threads left")
    }

    @Test
    fun `800000 calls from 8 threads over 4 kinds are each written in full or counted, exactly once`() {
        collectLogsOf(RepeatedWarningLimitNonFunctionalTest::class.java) { collector ->
            joinAll(List(THREADS) { thread { repeat(CALLS_PER_THREAD, ::warn) } })
            assertTrue(
                collector.await { events ->
                    events.any { it.message == COUNT_LINE_TEMPLATE && it.threadName == TIMER_THREAD }
                },
                "the timer's own thread wrote at least one count",
            )
            limit.close()

            assertAccountsFor(THREADS.toLong() * CALLS_PER_THREAD, collector)
            assertTimerThreadEnds()
        }
    }

    @Test
    fun `closing while 8 threads are still calling loses no warning and counts none twice`() {
        val underWay = CountDownLatch(THREADS)
        val closed = CountDownLatch(1)
        collectLogsOf(RepeatedWarningLimitNonFunctionalTest::class.java) { collector ->
            val callers = List(THREADS) {
                thread {
                    repeat(CALLS_BEFORE_CLOSE, ::warn)
                    underWay.countDown()
                    repeat(CALLS_AROUND_CLOSE, ::warn)
                    closed.await(TIMEOUT_MILLIS, TimeUnit.MILLISECONDS)
                    repeat(CALLS_AFTER_CLOSE, ::warn)
                }
            }
            assertTrue(underWay.await(TIMEOUT_MILLIS, TimeUnit.MILLISECONDS), "every caller is under way")
            limit.close()
            closed.countDown()
            joinAll(callers)

            assertAccountsFor(
                THREADS.toLong() * (CALLS_BEFORE_CLOSE + CALLS_AROUND_CLOSE + CALLS_AFTER_CLOSE), collector,
            )
            assertTrue(
                collector.events.fullWarnings(TEMPLATE) >= THREADS * CALLS_AFTER_CLOSE,
                "every warning after the close is written in full",
            )
            assertTimerThreadEnds()
        }
    }

    private companion object {
        const val THREADS = 8
        const val CALLS_PER_THREAD = 100_000
        const val CALLS_BEFORE_CLOSE = 250
        const val CALLS_AROUND_CLOSE = 700
        const val CALLS_AFTER_CLOSE = 50
        const val WINDOW_MILLIS = 20L
        const val TIMEOUT_MILLIS = 30_000L
        const val TIMER_THREAD = "test-contended-warnings"
        const val TEMPLATE = "contended {}"
    }
}
