package com.spartanlabs.webtools.udp

import org.slf4j.Logger
import java.util.concurrent.TimeUnit
import kotlin.time.Duration.Companion.nanoseconds
import kotlin.time.DurationUnit

/**
 * Bounds how often a warning that incoming datagrams can repeat reaches the log at WARN.
 *
 * For each [WarningKind]:
 * - The first warning is written in full and opens a window.
 * - Every further one in that window is written at DEBUG, in full, and counted.
 * - When the window ends, one WARN gives the count, whether or not another warning arrives, and the
 *   next window opens.
 * - After a window in which nothing was held back, the next warning is written in full again.
 *
 * One object serves one [MultiConnectionUDPServer], [MultiConnectionUDPClient] or
 * [UDPSendReceiveServer]. It counts all senders, and all values in a message, together. It decides how a
 * warning is written and nothing else: the caller still drops, replies and delivers as before.
 *
 * ```mermaid
 * sequenceDiagram
 *     participant L as listener thread
 *     participant R as RepeatedWarningLimit
 *     participant T as timer thread
 *     participant Log as log
 *     L->>R: warn(first)
 *     R->>Log: WARN, in full
 *     L->>R: warn(second)
 *     R->>T: count when the window ends
 *     R->>Log: DEBUG, in full
 *     L->>R: warn(third)
 *     R->>Log: DEBUG, in full
 *     T->>R: the window ended, take the count
 *     T->>Log: WARN, 2 more
 *     Note over T: the thread ends once no count is open
 * ```
 *
 * ### Concurrency
 * Safe from any thread. No member throws, so a warning can never end a listener thread. A count is
 * taken under this object's lock and written after the lock is released, so a slow log target
 * delays only the thread that writes to it. When that is the timer's, the counts of later windows wait
 * for it. Locks are taken in one order: the caller's own (the reliable engine's), this object's, the
 * schedule's.
 *
 * @param windowMillis the window's length in milliseconds; `0` writes every warning in full
 * @param schedule runs the count at the end of a window; used only while a count is open
 * @param nanoClock monotonic time source; injectable for deterministic tests
 * @throws IllegalArgumentException if [windowMillis] is negative
 */
internal class RepeatedWarningLimit(
    windowMillis: Long,
    private val schedule: OneShotSchedule,
    private val nanoClock: () -> Long = System::nanoTime,
) {
    init {
        require(windowMillis >= 0L) {
            "repeatedWarningWindowMillis must be >= 0 (0 writes every warning), was $windowMillis"
        }
    }

    private val windowNanos = TimeUnit.MILLISECONDS.toNanos(windowMillis)

    /** False when the window is `0`, and from [close] on. */
    private var limiting = windowMillis > 0L

    private val windows = HashMap<WarningKind, Window>()

    /**
     * Writes one warning to [log]: at WARN, or at DEBUG when it is held back.
     * @param log the caller's logger; the counts of [kind] go to it too
     * @param kind which warning this is
     * @param format the slf4j message pattern
     * @param args the pattern's arguments; a trailing [Throwable] is logged with its stack trace
     */
    @Suppress("NOTHING_TO_INLINE") // inlined for the caller's place in the log, not for speed:
    // a log pattern that prints the caller then names the class and method that wrote the warning, not this one.
    inline fun warn(log: Logger, kind: WarningKind, format: String, vararg args: Any?) {
        if (holdBack(log, kind)) log.debug(format, *args) else log.warn(format, *args)
    }

    /**
     * Counts one warning of [kind] and says how to write it. Only [warn] calls this.
     * @param log the caller's logger
     * @param kind which warning this is
     * @return `true` if the warning is held back, `false` if it is to be written at WARN
     */
    @Synchronized
    @Suppress("ReturnCount")
    fun holdBack(log: Logger, kind: WarningKind): Boolean {
        if (!limiting) return false
        val now = nanoClock()
        val window = windows[kind]
        // A window with an uncounted repeat stays open past its nominal end, until its count is taken.
        if (window == null || window.isQuietAt(now)) {
            windows[kind] = Window(log, kind, now)
            return false
        }
        window.heldBack++
        // The count is scheduled once per window; a later repeat schedules it again only if that failed.
        if (!window.countScheduled) {
            window.countScheduled = schedule.schedule(window.remainingNanosAt(now)) { writeCount(window) }
                .onFailure {
                    log.debug("Could not schedule the count of repeated warnings, the next one tries again", it)
                }
                .isSuccess
        }
        return true
    }

    /**
     * Writes every open count and stops limiting: from here on each warning is written in full.
     * Idempotent. A count that the timer's thread has already taken may be written just after this
     * returns. A count whose write throws is lost; the others are still written.
     */
    fun close() {
        val open = synchronized(this) {
            limiting = false
            val now = nanoClock()
            windows.values.mapNotNull { it.takeCountAt(now) }.also { windows.clear() }
        }
        schedule.shutdown()
        open.forEach { count -> runCatching { count.write() } }
    }

    private fun writeCount(window: Window) {
        synchronized(this) { window.takeCountAt(nanoClock()) }?.write()
    }

    /** The open window of one [kind]. Touched only under the limit's lock. */
    private inner class Window(private val log: Logger, private val kind: WarningKind, private var openedAt: Long) {
        var heldBack = 0L
        var countScheduled = false

        // Differences only: nanoTime() values may overflow, so they are never compared directly.
        fun isQuietAt(now: Long) = heldBack == 0L && now - openedAt >= windowNanos

        fun remainingNanosAt(now: Long) = (windowNanos - (now - openedAt)).coerceAtLeast(0L)

        /** Hands over the count and opens the next window at once, or returns `null` if nothing was held back. */
        fun takeCountAt(now: Long): Count? {
            if (heldBack == 0L) return null
            val count = Count(log, kind, heldBack, now - openedAt)
            openedAt = now
            heldBack = 0L
            countScheduled = false
            return count
        }
    }

    /** One finished count, written outside the limit's lock. */
    private class Count(
        private val log: Logger,
        private val kind: WarningKind,
        private val heldBack: Long,
        private val periodNanos: Long,
    ) {
        fun write() = log.warn(
            "Repeated warning \"{}\": {} more in the last {}, logged at DEBUG only",
            kind.phrase, heldBack, periodNanos.nanoseconds.toString(DurationUnit.SECONDS, 1),
        )
    }
}
