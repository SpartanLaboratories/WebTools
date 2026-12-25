package com.spartanlabs.testing.support.webtools.udp

import com.spartanlabs.webtools.udp.OneShotSchedule
import com.spartanlabs.webtools.udp.RepeatedWarningLimit

/**
 * A timer-free [OneShotSchedule] test fixture. It records every [schedule] call and keeps the task
 * until a test runs it with [runNext], on the test's own thread.
 *
 * @param scheduleResult the [Result] every [schedule] call returns; may be changed between calls
 */
internal class FakeOneShotSchedule(var scheduleResult: Result<Unit> = Result.success(Unit)) : OneShotSchedule {

    data class Scheduled(val delayNanos: Long, val task: () -> Unit)

    /** Every [schedule] call in order, failed ones included. */
    val scheduleCalls = mutableListOf<Scheduled>()

    var shutdownCalls = 0
        private set

    private val waiting = ArrayDeque<Scheduled>()

    override fun schedule(delayNanos: Long, task: () -> Unit): Result<Unit> {
        val entry = Scheduled(delayNanos, task)
        scheduleCalls += entry
        if (scheduleResult.isSuccess) waiting += entry
        return scheduleResult
    }

    override fun shutdown() {
        shutdownCalls++
        waiting.clear()
    }

    /** Removes and runs the oldest waiting task, as the real timer would; fails if none waits. */
    fun runNext() {
        waiting.removeFirst().task()
    }
}

/** A limit that writes every warning in full, for tests that are not about the limit. */
internal fun unlimitedWarnings(): RepeatedWarningLimit = RepeatedWarningLimit(0L, FakeOneShotSchedule())
