package com.spartanlabs.testing.integration.webtools.udp

import com.spartanlabs.webtools.udp.OneShotScheduler
import org.junit.jupiter.api.Tag
import java.util.concurrent.CompletableFuture
import java.util.concurrent.CopyOnWriteArrayList
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicInteger
import kotlin.test.AfterTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertIs
import kotlin.test.assertNotSame
import kotlin.test.assertTrue

// Integration - OneShotScheduler driving a real timer thread (no socket). JUnit makes a new instance
// for each test, so every test has a thread name of its own.
@Tag("integration")
class OneShotSchedulerTest {

    private val threadName = "test-one-shot-${System.nanoTime()}"
    private val scheduler = OneShotScheduler(threadName)

    @AfterTest
    fun cleanup() {
        scheduler.shutdown()
    }

    private fun liveThreads(): List<Thread> =
        Thread.getAllStackTraces().keys.filter { it.name == threadName && it.isAlive }

    private fun awaitNoThread(): Boolean {
        val deadline = System.currentTimeMillis() + TIMEOUT_MILLIS
        while (System.currentTimeMillis() < deadline) {
            if (liveThreads().isEmpty()) return true
            Thread.sleep(10)
        }
        return liveThreads().isEmpty()
    }

    private fun millis(value: Long) = TimeUnit.MILLISECONDS.toNanos(value)

    @Test
    fun `there is no thread before the first task`() {
        assertTrue(liveThreads().isEmpty())
    }

    @Test
    fun `two waiting tasks share one daemon thread`() {
        repeat(2) { assertTrue(scheduler.schedule(millis(NEVER_DUE_MILLIS)) { }.isSuccess) }

        assertTrue(liveThreads().single().isDaemon)
    }

    @Test
    fun `the thread ends once the last task has run`() {
        val ranOn = CopyOnWriteArrayList<String>()
        val done = CountDownLatch(2)
        listOf(20L, 60L).forEach { delay ->
            scheduler.schedule(millis(delay)) {
                ranOn += Thread.currentThread().name
                done.countDown()
            }
        }

        assertTrue(done.await(TIMEOUT_MILLIS, TimeUnit.MILLISECONDS), "both tasks ran")
        assertEquals(listOf(threadName, threadName), ranOn.toList())
        assertTrue(awaitNoThread(), "the thread ended by itself")
    }

    @Test
    fun `tasks that come due while one blocks wait for the same thread, and each runs once`() {
        val started = CountDownLatch(1)
        val gate = CountDownLatch(1)
        val done = CountDownLatch(4)
        val runs = List(4) { AtomicInteger() }
        scheduler.schedule(0L) {
            started.countDown()
            gate.await()
            runs[0].incrementAndGet()
            done.countDown()
        }
        assertTrue(started.await(TIMEOUT_MILLIS, TimeUnit.MILLISECONDS), "the first task runs")

        try {
            (1..3).forEach { i ->
                assertTrue(scheduler.schedule(0L) { runs[i].incrementAndGet(); done.countDown() }.isSuccess)
            }
            assertEquals(1, liveThreads().size, "live threads while the first task blocks")
        } finally {
            gate.countDown()
        }

        assertTrue(done.await(TIMEOUT_MILLIS, TimeUnit.MILLISECONDS), "every task ran")
        assertTrue(awaitNoThread(), "the thread ended by itself")
        assertEquals(listOf(1, 1, 1, 1), runs.map { it.get() })
    }

    @Test
    fun `a task scheduled after the thread has ended starts a new one and runs`() {
        val ranOn = CopyOnWriteArrayList<Thread>()
        val first = CountDownLatch(1)
        scheduler.schedule(0L) { ranOn += Thread.currentThread(); first.countDown() }
        assertTrue(first.await(TIMEOUT_MILLIS, TimeUnit.MILLISECONDS))
        assertTrue(awaitNoThread())

        val second = CountDownLatch(1)
        assertTrue(scheduler.schedule(0L) { ranOn += Thread.currentThread(); second.countDown() }.isSuccess)

        assertTrue(second.await(TIMEOUT_MILLIS, TimeUnit.MILLISECONDS), "the later task ran")
        assertNotSame(ranOn[0], ranOn[1])
        assertEquals(threadName, ranOn[1].name)
    }

    @Test
    fun `shutdown drops the tasks that are not due and the thread ends`() {
        val runs = AtomicInteger()
        scheduler.schedule(millis(NEVER_DUE_MILLIS)) { runs.incrementAndGet() }

        scheduler.shutdown()

        assertTrue(awaitNoThread(), "the thread ended")
        assertEquals(0, runs.get(), "the dropped task never ran")
    }

    @Test
    fun `shutdown neither waits for a running task nor interrupts it`() {
        val started = CountDownLatch(1)
        val gate = CountDownLatch(1)
        val outcome = CompletableFuture<String>()
        scheduler.schedule(0L) {
            started.countDown()
            outcome.complete(runCatching { gate.await() }.fold({ "finished" }, { "stopped by $it" }))
        }
        assertTrue(started.await(TIMEOUT_MILLIS, TimeUnit.MILLISECONDS), "the task runs")

        try {
            scheduler.shutdown()
            assertFalse(outcome.isDone, "shutdown returned while the task was still running")
        } finally {
            gate.countDown()
        }

        assertEquals("finished", outcome.get(TIMEOUT_MILLIS, TimeUnit.MILLISECONDS))
        assertTrue(awaitNoThread(), "the thread ended")
    }

    @Test
    fun `schedule after shutdown fails its Result`() {
        scheduler.shutdown()

        val result = scheduler.schedule(0L) { }

        assertTrue(result.isFailure)
        assertIs<IllegalStateException>(result.exceptionOrNull())
        assertTrue(liveThreads().isEmpty())
    }

    private companion object {
        const val TIMEOUT_MILLIS = 5_000L
        const val NEVER_DUE_MILLIS = 60_000L
    }
}
