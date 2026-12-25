package com.spartanlabs.webtools.udp

import java.util.concurrent.ScheduledThreadPoolExecutor
import java.util.concurrent.TimeUnit

/**
 * The seam through which [RepeatedWarningLimit] runs a task once, after a delay.
 */
internal interface OneShotSchedule {
    /**
     * Runs [task] once, after [delayNanos].
     * @param delayNanos how long to wait, in nanoseconds; `0` runs it as soon as the timer's thread can
     * @param task what to run, on the timer's thread; must not throw
     * @return [Result.success] once [task] is waiting; [Result.failure] with an
     * [IllegalStateException] after [shutdown], or with whatever kept the thread from starting
     */
    fun schedule(delayNanos: Long, task: () -> Unit): Result<Unit>

    /**
     * Drops every task that is not due yet and refuses new ones. A running task is neither
     * interrupted nor waited for, and a due task that waits for the thread still runs after it.
     * Idempotent.
     */
    fun shutdown()
}

/**
 * A [OneShotSchedule] on one daemon thread that exists only while a task waits or runs: the first
 * task starts it and the last one ends it. Safe from any thread.
 *
 * @param threadName the daemon thread's name (`mcups-warnings`, `mcupc-warnings`, `udpsrs-warnings`)
 */
internal class OneShotScheduler(private val threadName: String) : OneShotSchedule {
    private var executor: ScheduledThreadPoolExecutor? = null

    /**
     * How many tasks have been scheduled and have not finished yet, a running one included. Tasks that
     * [shutdown] drops stay counted, which has no effect: the thread is already released by then.
     */
    private var unfinished = 0

    private var shutDown = false

    @Synchronized
    override fun schedule(delayNanos: Long, task: () -> Unit): Result<Unit> = runCatching<Unit> {
        check(!shutDown) { "one-shot scheduler already shut down" }
        executor().schedule({ try { task() } finally { finished() } }, delayNanos, TimeUnit.NANOSECONDS)
        unfinished++
    }.onFailure { if (unfinished == 0) releaseThread() } // a failed schedule must not leave an idle thread

    @Synchronized
    override fun shutdown() {
        shutDown = true
        releaseThread()
    }

    /**
     * Runs after every task, one that threw included. The last one releases the thread. Until then a
     * task that blocks keeps the one thread, and tasks that come due wait for it.
     */
    @Synchronized
    private fun finished() {
        unfinished--
        if (unfinished == 0) releaseThread()
    }

    private fun executor(): ScheduledThreadPoolExecutor =
        executor ?: ScheduledThreadPoolExecutor(1) { r -> Thread(r, threadName).apply { isDaemon = true } }
            // On by default, which would keep the thread until every waiting task had run.
            .apply { executeExistingDelayedTasksAfterShutdownPolicy = false }
            .also { executor = it }

    private fun releaseThread() {
        executor?.shutdown()
        executor = null
    }
}
