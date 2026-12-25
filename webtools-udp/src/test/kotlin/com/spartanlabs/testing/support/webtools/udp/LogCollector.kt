package com.spartanlabs.testing.support.webtools.udp

import ch.qos.logback.classic.Level
import ch.qos.logback.classic.Logger
import ch.qos.logback.classic.spi.ILoggingEvent
import ch.qos.logback.core.AppenderBase
import org.slf4j.LoggerFactory
import java.util.concurrent.CopyOnWriteArrayList

/** The message template of the line that counts the repeats of one kind of warning. */
internal const val COUNT_LINE_TEMPLATE = "Repeated warning \"{}\": {} more in the last {}, logged at DEBUG only"

/** A thread-safe capture of one logger's events, for lines written by other threads. */
internal class LogCollector : AppenderBase<ILoggingEvent>() {
    private val collected = CopyOnWriteArrayList<ILoggingEvent>()

    /** A copy of what has been logged so far. */
    val events: List<ILoggingEvent> get() = collected.toList()

    override fun append(event: ILoggingEvent) {
        event.prepareForDeferredProcessing() // fixes the thread name and the message on the logging thread
        collected += event
    }

    /** Polls every 20 ms until [condition] holds or the deadline passes; returns whether it held. */
    fun await(timeoutMillis: Long = 5_000, condition: (List<ILoggingEvent>) -> Boolean): Boolean {
        val deadline = System.currentTimeMillis() + timeoutMillis
        while (System.currentTimeMillis() < deadline) {
            if (condition(events)) return true
            Thread.sleep(20)
        }
        return condition(events)
    }
}

/**
 * Attaches a [LogCollector] to [type]'s logger for the duration of [block]. The collector is always
 * detached again and the logger's own level always restored, even if [block] throws, as in
 * [captureLogsOf].
 *
 * @param type the class whose logger to capture (its logger name is `type.name`)
 * @param level if non-`null`, this logger's own level for the duration of [block] only
 * @param block run with the collector in scope
 * @return whatever [block] returns
 */
internal fun <T> collectLogsOf(type: Class<*>, level: Level? = null, block: (LogCollector) -> T): T {
    val logger = LoggerFactory.getLogger(type) as Logger
    val previousLevel = logger.level
    if (level != null) logger.level = level
    val collector = LogCollector().apply { start() }
    logger.addAppender(collector)
    try {
        return block(collector)
    } finally {
        logger.detachAppender(collector)
        collector.stop()
        if (level != null) logger.level = previousLevel
    }
}

/** The sum of the counts in the count lines that quote [phrase]. */
internal fun List<ILoggingEvent>.countedRepeats(phrase: String): Long =
    filter { it.message == COUNT_LINE_TEMPLATE && it.argumentArray[0] == phrase }
        .sumOf { (it.argumentArray[1] as Number).toLong() }

/** How many WARN events have exactly the message template [template]. */
internal fun List<ILoggingEvent>.fullWarnings(template: String): Int =
    count { it.level == Level.WARN && it.message == template }
