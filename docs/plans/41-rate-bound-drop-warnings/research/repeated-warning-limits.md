# How rate-limited loggers bound a repeated message

## 1. Question

How do established rate-limited loggers bound a repeated message, and what window do they use by default?
The answer must give a default window length, what a long flood writes and the wording of the count line.

It must fit these requirements: the first occurrence is written at once and in full; repeats are counted,
memory stays bounded, the count is written when the window ends and on close, one length serves every kind,
nothing extra runs while nothing is held back, and no line about a malformed handshake quotes what was
received. Kotlin 2.2.0, Java 11 floor, slf4j-api 2.0.13.

## 2. Bottom line
- **Keep 10 s.** It is the default or constant in Vector, Unbound, HDFS and the OpenTelemetry log
  deduplicator. Neighbouring defaults run from 5 s (Linux) to 30 s (journald, Knot). No standard exists.
- **A long flood writes one full WARN, then one count line per window**, 360 lines an hour and 8,640 a day
  per kind at 10 s, until a window passes with nothing held back.
- **Most in-process limiters write the count only when another message arrives**, so the last count can be
  lost. A one-shot delayed task armed by the first held-back repeat, plus a flush on close, avoids that.
- **Count line:** `Repeated warning "Malformed 0x90 datagram": 5321 more in the last 10.0s, logged at DEBUG only`,
  where the quoted part is a fixed substring of the first line.
- **Take the count under the lock, log outside it, measure with a monotonic clock**, and key only by the
  fixed list. The clock and the key each have a defect report behind them elsewhere. Logging outside the lock
  keeps a slow log target from blocking the threads that need the lock.

## 3. Findings

**F1. Defaults spread from 1 s to minutes; there is no consensus value.** Tier: common practice (values);
no standard. Window lengths, linked in section 4: zap 1 s; Linux 5 s; Unbound, HDFS, Vector, OpenTelemetry
10 s; journald, Knot 30 s; MySQL, BIND's stop line 60 s; FreeBSD syslogd 30 s growing to 600 s; rsyslog's
[journal input](https://github.com/rsyslog/rsyslog/blob/v8.2612.1/plugins/imjournal/imjournal.c) 600 s; Tor
[60 s](https://gitlab.torproject.org/tpo/core/tor/-/raw/tor-0.4.9.18/src/feature/relay/onion_queue.c) to
[24 h](https://gitlab.torproject.org/tpo/core/tor/-/raw/tor-0.4.9.18/src/core/or/circuitbuild.c) by message.

**F2. Few sources say why.** Unbound's [constant](https://github.com/NLnetLabs/unbound/blob/release-1.26.3/util/netevent.h)
is commented as anti-spam; zap [samples](https://github.com/uber-go/zap/blob/v1.28.0/FAQ.md) to protect
throughput during error runs. No source read argues for one number. Tier: one source's opinion each.

**F3. journald's default has been loosened by count more than by time.** Its manual once said 200 messages
in 10 s, was corrected in 2014 to 1000 in 30 s
([commit 8f18f550](https://github.com/systemd/systemd/commit/8f18f550e702)), and says 10000 in 30 s in v263.
Tier: established (project history).

**F4. The usual trigger for the count is the next message.** Linux, journald, rsyslog's socket input,
Hadoop, Flogger, Vector and BIND (on any traffic) work this way. A timer is used by FreeBSD syslogd (a 30 s
tick that always runs) and the OpenTelemetry processor (a ticker that always runs). A flush at teardown exists
in Linux (opt-in), rsyslog, FreeBSD syslogd, BIND and OpenTelemetry. None of those read arms a timer only
while a count is open. Tier: common practice.

**F5. Repeat collapsing is disputed for machine-read logs.** rsyslog leaves it off by default and its authors
call it a misfeature, because log analysers need each message
([doc](https://github.com/rsyslog/rsyslog/blob/v8.2612.1/doc/source/configuration/action/rsconf1_repeatedmsgreduction.rst)).
Keeping every repeat at DEBUG answers most of that objection. Tier: one source's opinion.

**F6. For peer-caused events, several servers stay below WARN altogether.** WireGuard in Linux logs them as
rate-limited debug lines
([receive.c](https://github.com/torvalds/linux/blob/v7.4/drivers/net/wireguard/receive.c)); Tor logs other
parties' protocol violations at info unless told otherwise
([manual](https://gitlab.torproject.org/tpo/core/tor/-/raw/tor-0.4.9.18/doc/man/tor.1.txt)). Tier: common
practice. A WARN that is bounded is a reasonable middle position, not the only one.

**F7. A thread that lives only while work is pending is an established JVM pattern.**

| Library | Starts | Lingers when idle |
|---|---|---|
| Netty [`GlobalEventExecutor`](https://github.com/netty/netty/blob/netty-4.2.22.Final/common/src/main/java/io/netty/util/concurrent/GlobalEventExecutor.java) | on `execute`, guarded by a compare-and-set | 1 s quiet period |
| kotlinx.coroutines 1.11.0 [`DefaultExecutor`](https://github.com/Kotlin/kotlinx.coroutines/blob/1.11.0/kotlinx-coroutines-core/jvm/src/DefaultExecutor.kt) | on first delayed work, daemon | 1 s |
| Okio 3.19.0 [`AsyncTimeout`](https://github.com/square/okio/blob/parent-3.19.0/okio/src/jvmMain/kotlin/okio/AsyncTimeout.kt) watchdog | on the first timeout queued, daemon | 60 s |

Netty and kotlinx recheck the queue after marking themselves stopped, so work arriving as a thread exits is
not stranded. The JDK advises against `allowCoreThreadTimeOut` or a core size of zero on
[`ScheduledThreadPoolExecutor`](https://docs.oracle.com/en/java/javase/11/docs/api/java.base/java/util/concurrent/ScheduledThreadPoolExecutor.html),
since no thread may be left to run a task that falls due. Tier: established consensus (pattern), JDK
documentation (warning).

**F8. Kotlin's time API is stable and monotonic, but its `Duration` text is unrounded.** `TimeSource.Monotonic`
has been stable since 1.9.0 ([notes](https://kotlinlang.org/docs/whatsnew19.html)). `Duration.toString()` can
print a fraction of a second to many places
([source, v2.2.0](https://github.com/JetBrains/kotlin/blob/v2.2.0/libraries/stdlib/src/kotlin/time/Duration.kt)),
so a measured period needs `toString(DurationUnit.SECONDS, 1)` in a log line. Tier: official documentation.

## 4. How comparable projects do it

| Project (version) | Default and shape | Count line | What triggers it |
|---|---|---|---|
| Linux [`___ratelimit`](https://github.com/torvalds/linux/blob/v7.4/lib/ratelimit.c) (v7.4) | 5 s, burst 10; fixed window from the first call | `%s: %d callbacks suppressed` | first call after the window |
| Linux [`ratelimit_state_exit`](https://github.com/torvalds/linux/blob/v7.4/include/linux/ratelimit.h) | for short-lived limiters such as `/dev/kmsg` writers | `%s: %d output lines suppressed due to ratelimiting` | release, if `RATELIMIT_MSG_ON_RELEASE` |
| FreeBSD [syslogd](https://github.com/freebsd/freebsd-src/blob/release/15.2.0/usr.sbin/syslogd/syslogd.c) (15.2) | `{ 30, 120, 600 }` seconds, growing gap | last message repeated N times | 30 s tick, a different message, exit |
| [rsyslog](https://github.com/rsyslog/rsyslog/blob/v8.2612.1/runtime/ratelimit.c) 8.2612.1 repeat reduction | off by default | ` message repeated %d times: [%.800s]` (a single repeat is written as itself) | a different message, teardown |
| journald [v263](https://github.com/systemd/systemd/blob/v263/src/journal/journald-manager.c) | 30 s, burst 10000, scaled by free disk | `Suppressed %i messages from %s` | next message after the window |
| Tor [`rate_limit_log`](https://gitlab.torproject.org/tpo/core/tor/-/raw/tor-0.4.9.18/src/lib/log/ratelim.c) 0.4.9.18 | caller's interval; one full message per interval | ` [%s%d similar message(s) suppressed in last %d seconds]`, appended | next call; period rounded up to 60 s |
| Vector [`tracing-limit`](https://github.com/vectordotdev/vector/blob/v0.64.0/lib/tracing-limit/src/lib.rs) 0.64.0 | 10 s; first event in full, second announces suppression | `Internal log [{}] has been suppressed {} times.` | next event after the window |
| Hadoop [`LogThrottlingHelper`](https://github.com/apache/hadoop/blob/rel/release-3.5.0/hadoop-common-project/hadoop-common/src/main/java/org/apache/hadoop/log/LogThrottlingHelper.java) 3.5.0 | caller's period; HDFS lock reports 10 s | `" (suppressed logging " + (action.getCount() - 1) + " times)"` | next record after the period |
| Flogger [`atMostEvery`](https://github.com/google/flogger/blob/flogger-0.9/api/src/main/java/com/google/common/flogger/LogContext.java) 0.9 | no default | `skipped` context field on the next line | next allowed call |
| Cassandra [`NoSpamLogger`](https://github.com/apache/cassandra/blob/cassandra-5.0.9/src/java/org/apache/cassandra/utils/NoSpamLogger.java) 5.0.9 | per statement | none | none |
| MySQL [`Log_throttle`](https://github.com/mysql/mysql-server/blob/mysql-cluster-26.10.0.1/sql/log.cc) | 60 s | `throttle: %10lu 'index not used' warning(s) suppressed.` | next event after the window, `flush()` |
| OpenTelemetry [logdedup](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/v0.167.0/processor/logdedupprocessor/config.go) 0.167.0 | 10 s; holds even the first record | a count attribute on the record | ticker, shutdown |
| Unbound [1.26.3](https://github.com/NLnetLabs/unbound/blob/release-1.26.3/util/netevent.h) | 10 s between repeated slow-send lines | none | none |
| Knot [RRL `log-period`](https://github.com/CZ-NIC/knot/blob/v3.6.3/src/knot/modules/rrl/rrl.rst) 3.6.3 | 30 s; one sampled source per period | none | none |
| BIND [RRL](https://github.com/isc-projects/bind9/blob/v9.21.29/lib/dns/include/dns/rrl.h) 9.21.29 | a stop line after 60 s quiet; a reminder at most each 1800 s | no count; names start and stop | traffic, teardown |

No count, and so only interval evidence or none: Abseil
[`LOG_EVERY_N_SEC`](https://github.com/abseil/abseil-cpp/blob/20260817.0/absl/log/log.h), zap's
[sampler](https://github.com/uber-go/zap/blob/v1.28.0/config.go) (1 s tick, first 100 then every 100th),
zerolog [samplers](https://github.com/rs/zerolog/blob/v1.35.1/sampler.go), Envoy
[`ENVOY_LOG_PERIODIC`](https://github.com/envoyproxy/envoy/blob/v1.40.2/source/common/common/logger.h), Log4j 2
[`BurstFilter`](https://github.com/apache/logging-log4j2/blob/rel/2.26.1/log4j-core/src/main/java/org/apache/logging/log4j/core/filter/BurstFilter.java)
(10 events a second, burst 100 times that) and Logback
[`DuplicateMessageFilter`](https://github.com/qos-ch/logback/blob/v_1.6.10/logback-classic/src/main/java/ch/qos/logback/classic/turbo/DuplicateMessageFilter.java)
(no window: a format string is denied for good after a few repeats, until evicted).

### Window shapes and what one kind writes in an unbroken flood

| Shape | Per hour | Per day | Verdict |
|---|---|---|---|
| Fixed window, count only, 1 s | 3,600 | 86,400 | too loud |
| same, 5 s | 720 | 17,280 | |
| same, **10 s** | **360** | **8,640** | recommended |
| same, 30 s | 120 | 2,880 | end of flood seen in up to 60 s |
| same, 60 s | 60 | 1,440 | end seen in up to 2 min |
| same, 5 min | 12 | 288 | too slow to act on |
| Burst 10 per 5 s plus a count (Linux shape) | 7,920 | 190,080 | several full lines; not wanted here |
| Growing gap 30 / 120 / 600 s | 7 in the first hour | about 145 the first day | not one length |
| Restarted by every repeat | 0 | 0 | no count until the flood stops |

Arithmetic on the shapes, per kind, plus the one full first line. Kinds flooded together add up.

## 5. Pitfalls and regrets

### Defects reported against limiters
- **Last count never written.** Vector's module header and rsyslog's
  [socket input documentation](https://github.com/rsyslog/rsyslog/blob/v8.2612.1/doc/source/configuration/modules/imuxsock.rst)
  both state that the count waits for a next message. Linux added the release-time line for the same hole
  ([commit 6b1d174b](https://github.com/torvalds/linux/commit/6b1d174b0c27)).
- **Wall clock moving backwards.** rsyslog stopped logging from the journal after a time jump because its
  limiter kept dropping ([#1354](https://github.com/rsyslog/rsyslog/issues/1354)), fixed in 2017.
- **Unbounded keys.** Cassandra's `NoSpamLogger` kept one entry per distinct message text. The fix is merged
  for 6.0-alpha3, which is not released yet
  ([CASSANDRA-21474](https://issues.apache.org/jira/browse/CASSANDRA-21474)). journald caps its groups. A
  fixed enum of kinds removes the problem.
- **Printing from inside the limiter.** Linux's own count line could deadlock, because a caller may already
  hold a lock that the console path needs
  ([commit 656d61ce](https://github.com/torvalds/linux/commit/656d61ce9666)). The fix defers the print, which
  still happens under the limiter's own lock.
- **Counts lost or reset by the wrong path.** Linux later fixed silent drops when the lock was contended
  ([d343732d](https://github.com/torvalds/linux/commit/d343732ddbfa)) and a window reset that flushed a count
  meant for release ([21ac6e5e](https://github.com/torvalds/linux/commit/21ac6e5edac5)). Hadoop's shared
  recorders drifted out of step ([HADOOP-18567](https://issues.apache.org/jira/browse/HADOOP-18567)).

### Traps specific to this shape
- **A slow steady trickle barely shrinks.** One datagram every 8 s with a 10 s window still writes a count
  line in every window (360 an hour against 450 unlimited).
- **A second source of the same kind is not announced.** Only the count rises. That is the price of not
  counting per sender.
- **Close races the receiver.** Flush after the receive loop has stopped and refuse to arm a timer afterwards,
  or a late datagram leaves a count behind or restarts a thread. OpenTelemetry's
  [shutdown](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/v0.167.0/processor/logdedupprocessor/processor.go)
  stops and joins its timer goroutine before the last flush.
- **Timer and arrival race at the window edge.** Whichever closes the window must take the count atomically.
  Logging outside the lock allows lines to reorder; MySQL's `Log_throttle` documents accepting that.
- **The bound covers WARN only.** With DEBUG enabled the log still grows with every datagram. Count whether or
  not DEBUG is enabled.
- **One shared template for every kind** looks like one repeated message to filters that key on the format
  string, such as Logback's `DuplicateMessageFilter`.

## 6. Recommendation for this repo

**Length: 10,000 ms.** A new flood shows at once; its end shows as a last count within 10 s and silence by
20 s; a flood lasting a day stays at 8,640 short lines per kind. 30 s, Knot's value for the closest use (a
UDP server limiting lines that remote peers cause), is the defensible alternative if daily volume matters
more than reaction time; the constructor parameter already lets a consumer set it. A growing gap is not used
because one length must serve, and a restarting window because it never ends during a flood.

**A long flood:** the full first WARN; then, each window, one count WARN and no further full line. After a
window with nothing held back, the next warning is full again. Exact counting (a lock or atomics, not a lossy
increment) matters because the count is the only evidence at WARN.

**Count line**, one slf4j template from the same logger as the first line:

```kotlin
log.warn("Repeated warning \"{}\": {} more in the last {}, logged at DEBUG only", phrase, count, period)
```

- `phrase` is a constant per kind, copied from its first line: `Malformed 0x90 datagram`,
  `Unhandled datagram type`, `Unframed datagram`, `may have been truncated`, `admit(...) threw`, and so on.
  One search for it finds both lines.
- It does not say "dropped", so it reads correctly for truncation. "N more" needs no plural handling.
- For the handshake kind: `Repeated warning "Refusing malformed handshake" (name empty): 12 more in the last
  10.0s, logged at DEBUG only`. It takes only the fixed defect label. No kind's count line carries an origin,
  name, received text or exception.
- `period` is the measured time the count covers, formatted with `toString(DurationUnit.SECONDS, 1)`. It is
  shorter than the window on close, so printing the configured length there would be wrong.

**Timer:** open a window at the first warning, but arm nothing. The first held-back repeat schedules one task
for the window's remaining time on a daemon thread; an empty window is noticed by comparing monotonic marks at
the next warning. Release the thread once no count is open. The module's `PeriodicScheduler` keeps its thread
until `shutdown()`, so it does not do this unchanged. Make the time source injectable so tests need not sleep.

## 7. Load-bearing claims

Web pages without a version were read on 2026-12-25.
1. Vector 0.64.0 uses a 10 s window and writes its summary only on the next event (module header, `on_event`).
   `Internal log [{}] has been suppressed {} times.`
   [lib.rs](https://github.com/vectordotdev/vector/blob/v0.64.0/lib/tracing-limit/src/lib.rs)
2. Unbound 1.26.3 spaces its slow-send log lines by 10 s. `#define SLOW_LOG_TIME 10`
   [netevent.h](https://github.com/NLnetLabs/unbound/blob/release-1.26.3/util/netevent.h)
3. HDFS 3.5.0 suppresses repeated lock warnings for 10 s (`dfs.lock.suppress.warning.interval`).
   `<value>10s</value>`
   [hdfs-default.xml](https://github.com/apache/hadoop/blob/rel/release-3.5.0/hadoop-hdfs-project/hadoop-hdfs/src/main/resources/hdfs-default.xml)
4. OpenTelemetry logdedup 0.167.0 defaults to 10 s. `defaultInterval = 10 * time.Second`
   [config.go](https://github.com/open-telemetry/opentelemetry-collector-contrib/blob/v0.167.0/processor/logdedupprocessor/config.go)
5. Knot 3.6.3 defaults its limit log period to 30 s. `*Default:* ``30000`` (milliseconds)`
   [rrl.rst](https://github.com/CZ-NIC/knot/blob/v3.6.3/src/knot/modules/rrl/rrl.rst)
6. Linux v7.4 defaults to 5 s with a burst of 10. `#define DEFAULT_RATELIMIT_INTERVAL (5 * HZ)`
   [ratelimit_types.h](https://github.com/torvalds/linux/blob/v7.4/include/linux/ratelimit_types.h)
7. journald v263 defaults to a 30 s interval. `Defaults to 10000 messages in 30s.`
   [journald.conf.xml](https://github.com/systemd/systemd/blob/v263/man/journald.conf.xml)
8. While it runs, rsyslog 8.2612.1's socket input reports drops on the next message after the interval; a
   teardown writes an open count too.
   `once the interval has expired AND the next message is logged`
   [imuxsock.rst](https://github.com/rsyslog/rsyslog/blob/v8.2612.1/doc/source/configuration/modules/imuxsock.rst)
9. A limiter lost messages after the clock jumped backwards (rsyslog 8.23, 2017).
   `rsyslog stops logging from journal when timejump backwards, drop due to rate limit`
   [#1354](https://github.com/rsyslog/rsyslog/issues/1354)
10. Cassandra's limiter grew without bound; the fix is for 6.0-alpha3, not yet released (resolved 2026-08-27).
    `maintains an unbounded cache of log statement keys without any eviction policy`
    [CASSANDRA-21474](https://issues.apache.org/jira/browse/CASSANDRA-21474)
11. Printing from inside Linux's limiter was a deadlock risk, because its callers may hold locks the console
    path needs (2017).
    `it may end up deadlocking the system`
    [commit 656d61ce](https://github.com/torvalds/linux/commit/656d61ce9666)
12. `System.nanoTime` is for elapsed time, not wall-clock time (Java 11).
    `This method can only be used to measure elapsed time`
    [System](https://docs.oracle.com/en/java/javase/11/docs/api/java.base/java/lang/System.html)
13. The monotonic time API is stable from Kotlin 1.9.0, so usable on 2.2.0.
    `In 1.9.0, the remaining time measurement API is Stable.`
    [What's new in 1.9.0](https://kotlinlang.org/docs/whatsnew19.html)
14. `Duration.toString()` can print fractions (v2.2.0).
    `The last component, usually seconds, can be a number with a fractional part.`
    [Duration.kt](https://github.com/JetBrains/kotlin/blob/v2.2.0/libraries/stdlib/src/kotlin/time/Duration.kt)
15. The JDK advises against a scheduled pool that may have no thread (Java 11).
    `it is almost never a good idea to set corePoolSize to zero`
    [ScheduledThreadPoolExecutor](https://docs.oracle.com/en/java/javase/11/docs/api/java.base/java/util/concurrent/ScheduledThreadPoolExecutor.html)
16. kotlinx.coroutines 1.11.0 starts its delay thread on demand and lets it exit after 1 s idle.
    `DEFAULT_KEEP_ALIVE_MS = 1000L`
    [DefaultExecutor.kt](https://github.com/Kotlin/kotlinx.coroutines/blob/1.11.0/kotlinx-coroutines-core/jvm/src/DefaultExecutor.kt)
17. `shutdown()` on a scheduled pool drops the delayed tasks that are not due yet, once
    `setExecuteExistingDelayedTasksAfterShutdownPolicy(false)` is set (the default is `true`), and neither waits
    for nor interrupts a running one (Java 11).
    `does not wait for previously submitted tasks to complete execution`
    [ScheduledThreadPoolExecutor](https://docs.oracle.com/en/java/javase/11/docs/api/java.base/java/util/concurrent/ScheduledThreadPoolExecutor.html)

## 8. Gaps
- No source gives a measured or argued reason for preferring 10 s over 5 s or 30 s. The recommendation rests
  on common practice and on the line counts.
- No library read combines "count only per window" with a timer armed only while a count is open. The parts
  are each established; the combination is this design's own and needs its own tests for the edge races.
- MySQL: where `flush()` is called periodically, if anywhere, was not traced; the tag read is a cluster one.
- WireGuard's user-space implementation and QUIC stacks were not read at a pinned version.
- Behaviour of a monotonic clock across machine suspend differs by platform and was not checked.
