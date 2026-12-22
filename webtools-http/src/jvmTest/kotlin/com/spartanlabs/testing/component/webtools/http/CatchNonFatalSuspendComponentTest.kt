package com.spartanlabs.testing.component.webtools.http

import com.spartanlabs.webtools.http.catchNonFatalSuspend
import kotlinx.coroutines.TimeoutCancellationException
import kotlinx.coroutines.awaitCancellation
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.withTimeout
import java.io.IOException
import kotlin.coroutines.cancellation.CancellationException
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertIs
import kotlin.test.assertSame

/**
 * Level 2 - the `internal` `catchNonFatalSuspend`, on virtual time: a value becomes a success; an `IOException` becomes a failure holding that
 * instance; a timeout that expires inside the block, while the caller is active, becomes a failure; the caller's own cancellation and a timeout
 * around the helper propagate; an `AssertionError` propagates.
 */
class CatchNonFatalSuspendComponentTest {

    @Test
    fun `a value becomes a success`() = runTest {
        assertEquals(Result.success(42), catchNonFatalSuspend { 42 })
    }

    @Test
    fun `an exception becomes a failure holding the same instance`() = runTest {
        val failure = IOException("io")
        assertSame(failure, catchNonFatalSuspend<Int> { throw failure }.exceptionOrNull())
    }

    @Test
    fun `a timeout that expires inside the block becomes a failure while the caller is active`() = runTest {
        val outcome = catchNonFatalSuspend<Int> { withTimeout(10) { awaitCancellation() } }
        assertIs<TimeoutCancellationException>(outcome.exceptionOrNull())
    }

    @Test
    fun `the caller's own cancellation propagates`() = runTest {
        var outcome: Result<Any>? = null
        val caller = launch { outcome = runCatching { catchNonFatalSuspend<Int> { awaitCancellation() } } }
        testScheduler.runCurrent()                                               // the caller waits inside the block

        caller.cancel()
        caller.join()

        assertIs<CancellationException>(outcome?.exceptionOrNull())
    }

    @Test
    fun `a timeout around the helper is not swallowed`() = runTest {
        var outcome: Result<Any>? = null
        assertFailsWith<TimeoutCancellationException> {
            withTimeout(10) { outcome = runCatching { catchNonFatalSuspend<Int> { awaitCancellation() } } }
        }
        assertIs<CancellationException>(outcome?.exceptionOrNull())
    }

    @Test
    fun `an Error propagates`() = runTest {
        val error = AssertionError("fatal")
        val thrown = assertFailsWith<AssertionError> { catchNonFatalSuspend<Int> { throw error } }
        assertSame(error, thrown)
    }
}
