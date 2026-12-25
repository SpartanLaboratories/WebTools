package com.spartanlabs.testing.nonfunctional.webtools.udp

import com.spartanlabs.webtools.udp.OneShotScheduler
import org.junit.jupiter.api.Tag
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import java.util.concurrent.atomic.AtomicIntegerArray
import kotlin.concurrent.thread
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

// Non-functional - OneShotScheduler under contention. Near-zero delays make its thread start and end
// while other threads schedule.
@Tag("nonfunctional")
class OneShotSchedulerNonFunctionalTest {

    private val threadName = "test-contended-one-shot"
    private val scheduler = OneShotScheduler(threadName)

    @AfterTest
    fun cleanup() {
        scheduler.shutdown()
    }

    @Test
    fun `16000 tasks scheduled by 8 threads each run exactly once, and no thread remains`() {
        val runs = AtomicIntegerArray(THREADS * TASKS_PER_THREAD)
        val refused = AtomicInteger()
        val done = CountDownLatch(runs.length())
        val callers = List(THREADS) { caller ->
            thread {
                repeat(TASKS_PER_THREAD) { i ->
                    scheduler.schedule((i % 3) * 1_000L) {
                        runs.incrementAndGet(caller * TASKS_PER_THREAD + i)
                        done.countDown()
                    }.onFailure { refused.incrementAndGet() }
                }
            }
        }
        callers.forEach { it.join(TIMEOUT_MILLIS) }
        assertTrue(callers.none { it.isAlive }, "every caller returned")
        assertEquals(0, refused.get(), "schedules that failed")

        assertTrue(done.await(TIMEOUT_MILLIS, TimeUnit.MILLISECONDS), "${done.count} tasks never ran")

        val deadline = System.currentTimeMillis() + TIMEOUT_MILLIS
        while (liveThreads() > 0 && System.currentTimeMillis() < deadline) Thread.sleep(10)
        assertEquals(0, liveThreads(), "threads left")
        assertTrue((0 until runs.length()).all { runs[it] == 1 }, "a task ran more than once")
    }

    private fun liveThreads(): Int = Thread.getAllStackTraces().keys.count { it.name == threadName && it.isAlive }

    private companion object {
        const val THREADS = 8
        const val TASKS_PER_THREAD = 2_000
        const val TIMEOUT_MILLIS = 30_000L
    }
}
