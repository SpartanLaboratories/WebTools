package com.spartanlabs.webtools.http

import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlin.coroutines.cancellation.CancellationException

/**
 * Runs [block] and returns its value as a success. An [Exception] other than [CancellationException]
 * becomes `Result.failure`; a [CancellationException] is rethrown so cancellation stays cooperative; an
 * [Error] is not caught. Being `inline`, [block] may call suspend functions when the caller is a suspend
 * function; [catchNonFatalSuspend] is the one for a suspending port call. It replaces `runCatching`, which catches everything.
 *
 * @param block the code to run.
 * @return the value, or the non-fatal exception it threw.
 * @throws CancellationException if [block] was cancelled.
 */
internal inline fun <T> catchNonFatal(block: () -> T): Result<T> =
    try {
        Result.success(block())
    } catch (e: CancellationException) {
        throw e
    } catch (e: Exception) {
        Result.failure(e)
    }

/**
 * The suspend-aware counterpart of [catchNonFatal]: a [CancellationException] escapes only when the calling
 * coroutine is itself cancelled; a foreign cancellation (for example an inner timeout or a cancelled
 * `Deferred`) becomes `Result.failure` so a port that throws instead of returning a value still yields a value.
 *
 * @param block the suspending code to run.
 * @return the value, or the non-fatal exception it threw.
 * @throws CancellationException if the calling coroutine was cancelled.
 */
internal suspend inline fun <T> catchNonFatalSuspend(block: () -> T): Result<T> =
    try {
        Result.success(block())
    } catch (e: CancellationException) {
        currentCoroutineContext().ensureActive()
        Result.failure(e)
    } catch (e: Exception) {
        Result.failure(e)
    }
