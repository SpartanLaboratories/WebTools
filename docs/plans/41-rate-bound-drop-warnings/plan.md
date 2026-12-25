# `webtools-udp`: a limit on repeated warnings

- **Covers:** [`SpartanLaboratories/WebTools#41`](https://github.com/SpartanLaboratories/WebTools/issues/41), "webtools-udp: rate-bound the per-datagram-drop WARN logs on server and client".
- **Architecture:** one system and one unit. The [Design](#design) section carries the system's shape.
- **Branch:** `feat/issue-41-rate-bound-drop-warnings`, cut from `origin/master` at `bf50b40`.
- **Plans:** the implementation of the limit, its wiring, its one setting, its tests and its documents.
- **Related documents:** [research](research/README.md) and [consequences](consequences.md).
- **Status:** built. The as-built record, with every deviation from this plan, is [`final-implementation.md`](final-implementation.md).
- **Version:** `2.1.0`, set with its comment line in `webtools-udp/build.gradle.kts`.

Line numbers are those of the sources before this change.

## Requirements

1. The limit covers 20 warning lines:
   - the dropped-datagram warnings of the server, the client and the reliable channel;
   - the three defects of a malformed handshake;
   - "may have been truncated" in all three receivers;
   - the two warnings the server writes when the application's `admit` throws.
2. The first warning of a kind keeps today's level (WARN), logger, text and details.
3. Each further one inside the window is written at DEBUG, with today's text and details, and is counted.
4. When the window ends, one WARN from the same logger gives the count, whether or not another datagram arrives. It is written only if something was held back.
5. After a window in which nothing was held back, the next warning is written in full again. An unbroken flood gives one full line, then one count per window.
6. `stop()`, `stopListening()`, `shutDown()` and `close()` write whatever is still open.
7. No extra thread and no timer runs while nothing is held back.
8. Each server, client and `UDPSendReceiveServer` object counts for itself, per kind of warning.
   - Never per sender and never per value in the message.
   - All of a server's clients share one count per kind.
9. The malformed-handshake warning counts each defect separately.
   - No line about one, at WARN or DEBUG, and no count line carries the received line, its tokens, the name or the credential.
   - Every refusal is still sent.
10. `MultiConnectionUDPServer`, `MultiConnectionUDPClient` and `UDPSendReceiveServer` take one optional constructor parameter, `repeatedWarningWindowMillis`.
    - Default: 10 seconds.
    - `0` writes every warning in full.
    - A negative value is an `IllegalArgumentException`, thrown before any port is bound.
    - There is no upper bound.
11. Every old constructor form stays, for compiled callers and existing sources.
12. Drops, replies, delivery, INFO lines and ERROR lines do not change. The client's reserved-tag drop stays at DEBUG.

## Current state

- The module's sources last changed at `bbab146`.
- Each of the 20 lines writes one WARN per datagram, so the sender decides how fast the log grows.
- All 20 run on the listener thread of their object ([research, codebase facts](research/README.md#codebase-facts)).
- The server's constructor is `@JvmOverloads` with three defaulted parameters (`MultiConnectionUDPServer.kt:210-214`).
- The client has an internal constructor that takes its schedules and a public `@JvmOverloads` one (`MultiConnectionUDPClient.kt:170-209`).
- `UDPSendReceiveServer` has one `@JvmOverloads` constructor (`UDPSendReceiveServer.kt:40-45`).
- The teardown paths are `MultiConnectionUDPServer.kt:535-561`, `MultiConnectionUDPClient.kt:836-868` and `UDPSendReceiveServer.kt:156-161`.
- `PeriodicScheduler` cannot serve as the timer: it repeats, is keyed by a peer and keeps its thread until `shutdown()` (`PeriodicScheduler.kt:68-133`).
- The module calls only slf4j methods that 1.7 also has ([research](research/README.md#codebase-facts)).
- No other module depends on `webtools-udp`. Only the root build names it, for the API reference.
- The limit's code below compiles with the module's Kotlin and slf4j versions and has been exercised:
  - the window logic and the real timer;
  - 14.9 million contended calls, counted exactly;
  - the same classes on slf4j 1.7.36 with Logback 1.2.3.
- Applied to a copy of the module, the edits below compile after each of S1, S2 and S3. With all three in, the module's existing tests pass with the changes listed under Test plan, and its API reference builds without a warning.
- The outside facts this rests on, with their sources: [research, summary](research/README.md#summary) and [findings](research/repeated-warning-limits.md).
- The constructor arrangement in Design was measured to keep every old compiled and source caller working ([research](research/README.md#the-constructor-parameter)).

## Assumptions

| Assumption | If it is false |
|---|---|
| `System.nanoTime()` keeps counting while the machine sleeps. | A count is written later by the time slept. Nothing is lost. |
| Loopback delivers every datagram of the flood tests, as the existing ones assume. | The counts fall short, and a flood test has to compare with what arrived. |

## Non-goals

- The warnings for a throwing application handler: `HandshakeCoordinator.kt:433`, `:437`, `:486`; `MultiConnectionUDPClient.kt:468`; `UDPSendReceiveServer.kt:145`.
- The client's warning for a failed receive (`MultiConnectionUDPClient.kt:662`). It reports the socket, not a datagram.
- Every other WARN that File-by-file changes does not list.
- INFO and ERROR lines. A sender can also repeat some INFO lines ([#130](https://github.com/SpartanLaboratories/WebTools/issues/130)).
- Counts per sender, or a sender's address in the count line.
- Limiting the server's handshake replies ([#57](https://github.com/SpartanLaboratories/WebTools/issues/57)).
- The move to kotlin-logging ([#106](https://github.com/SpartanLaboratories/WebTools/issues/106)).
- The unsynchronised log list of `captureLogsOf` ([#111](https://github.com/SpartanLaboratories/WebTools/issues/111)). New tests do not add to it.

## Design

### The system

- **Name:** the limit on repeated warnings.
- **Responsibility:** decide whether a warning that incoming datagrams can repeat is written at WARN or at DEBUG, and write the count. It does nothing else: the caller still drops, replies and delivers.
- **Seams:**
  - `RepeatedWarningLimit.warn(log, kind, format, args)`, what every call site uses;
  - `RepeatedWarningLimit.close()`, what every teardown uses;
  - `WarningKind`, the fixed list of what is counted;
  - `OneShotSchedule` and `nanoClock`, what tests replace.
- **Openness:** every type is `internal` and closed. The one policy a consumer can set is the window.
- **Stability tier:**
  - The constructor parameter and its two constants join the module's Stable Core surface (README, "API stability").
  - Everything else is internal. There is no Supported Extension seam, so no `@SupportedExtension` marker.
- **The change is additive and on by default.** It changes which lines appear at WARN.

| Part | Signature | Role |
|---|---|---|
| `RepeatedWarningLimit` | `(windowMillis, schedule, nanoClock = System::nanoTime)`; `inline fun warn(log, kind, format, vararg args)`; `fun holdBack(log, kind): Boolean`; `fun close()` | The window logic. It never throws after construction. |
| `WarningKind` | sealed interface with `phrase` | Implemented by `DatagramWarning` and `HandshakeDefect` only. Memory cannot grow with input. |
| `OneShotSchedule` / `OneShotScheduler(threadName)` | `schedule(delayNanos, task): Result<Unit>`; `shutdown()` | A run-once timer. Its one daemon thread exists only while a count is open. |

Thread names: `mcups-warnings` (server), `mcupc-warnings` (client), `udpsrs-warnings` (`UDPSendReceiveServer`).

### How it attaches

```mermaid
flowchart LR
    subgraph server["one MultiConnectionUDPServer"]
        SL["receive loop, stop()"] --> L1["RepeatedWarningLimit"]
        CC["CommonChannel"] --> L1
        HC["HandshakeCoordinator"] --> L1
        RE["ReliableChannelEngine, 0..N"] --> L1
        L1 --> T1["OneShotScheduler<br/>mcups-warnings"]
    end
    subgraph client["one MultiConnectionUDPClient"]
        CL["receive loop, stop()"] --> L2["RepeatedWarningLimit"]
        CE["ReliableChannelEngine, 0..1"] --> L2
        L2 --> T2["OneShotScheduler<br/>mcupc-warnings"]
    end
    subgraph pair["one UDPSendReceiveServer"]
        PL["receive loop, stopListening()"] --> L3["RepeatedWarningLimit"]
        L3 --> T3["OneShotScheduler<br/>udpsrs-warnings"]
    end
```

The exchange between a caller, the limit, the timer and the log is the sequence diagram in the KDoc of `RepeatedWarningLimit`, below.

- **One object per server.**
  - It is passed to `CommonChannel(port, warningLimit)`.
  - It is passed to `HandshakeCoordinator(…, warningLimit)` as a new last parameter.
  - The coordinator passes it to every `ReliableChannelEngine(sendRaw, warningLimit, …)` as the new second parameter.
  - The server uses the same object in its own receive loop.
- **The client's** internal constructor takes it as a new last parameter and passes it to its engine.
- **All of these parameters are required, with no default**, so that a forgotten argument does not compile.
- **A negative window is rejected before a port is bound.**
  - Server and `UDPSendReceiveServer`: the property is declared after the `init` block with the `require`s and before the first socket property.
  - Client: the object is built in the argument list of the constructor call.

### What the log shows

| Event | Level | Logger | Text |
|---|---|---|---|
| First warning of a kind | WARN | the call site's class | today's |
| Further one in the window | DEBUG | the same | today's |
| Count | WARN | the same | `Repeated warning "{}": {} more in the last {}, logged at DEBUG only` |
| The timer cannot start a thread | DEBUG | the same | `Could not schedule the count of repeated warnings, the next one tries again` |
| The limit cannot be closed | WARN | server, client or `UDPSendReceiveServer` | `Could not cleanly close the repeated-warning limit` |

### Decisions that shape the code

- **`warn` calls slf4j's plain `warn` and `debug`, not `atWarn()`.** The module today calls only methods that slf4j 1.7 also has. `atWarn()` would fail at run time in a build that resolves 1.7.
- **`warn` is inline.** A log pattern that prints the caller then shows the call site's class and method. The line number it prints is off.
- **Counts are written outside the limit's lock**, so a slow log target does not block the threads that need the lock. The one line written under it is the DEBUG line for a timer that cannot start.
- **Lock order:** the reliable engine's own lock, then the limit's, then the schedule's, never the other way. The timer takes the schedule's lock and releases it before it takes the limit's.
- **If the timer cannot start a thread**, the warning is still held back and counted, one DEBUG line says so, and the next repeat tries again.
- **`close()` may return just before** a count that the timer has already taken is written.
- **A new kind, or a new `HandshakeDefect`** ([#53](https://github.com/SpartanLaboratories/WebTools/issues/53) adds some), needs only its phrase or label.
- **What it bounds:** after its first line, a kind writes at most one WARN per window, whatever the datagram rate.

### Failure handling

| Signature | On failure |
|---|---|
| `RepeatedWarningLimit(windowMillis, …)` | Throws `IllegalArgumentException` for a negative window: a programmer error. |
| `warn`, `holdBack`, `close` | Never throw, so a warning cannot end a listener thread. |
| `OneShotSchedule.schedule` | `Result.failure`: `IllegalStateException` after `shutdown()`, or what kept the thread from starting. Unwrapped in `holdBack`. |
| `OneShotSchedule.shutdown` | Idempotent, returns `Unit`. |
| The new public constructors | Throw `IllegalArgumentException` for a negative window. |
| `stop()`, `stopListening()` | The close of the limit is a step of its own, whose `Result` joins the `flatMap` chain. |

### Closing

The step has this form in all three places:

```kotlin
val warningLimitClosed = runCatching { warningLimit.close() }
    .onFailure { log.warn("Could not cleanly close the repeated-warning limit", it) }
```

| Method | Where the step goes | Why there |
|---|---|---|
| Server `stop()` | Right after `commonChannel.closeResult()`, before the liveness executor is shut. | The socket takes no more datagrams. |
| Client `stop()` | Right after the socket is closed, before `dispatchExecutor.shutdownNow()`. | When `stop()` runs on the dispatch thread, the interrupt from `shutdownNow()` cannot reach the write. |
| `UDPSendReceiveServer.stopListening()` | Right after the listen socket is closed. | `shutDown()` and `close()` go through it. |

A warning that arrives after the close is written in full.

### Constructors

- The new parameter is a plain constructor parameter, not a property.
- It is required in the new form, not defaulted: with a default and `@JvmOverloads`, the generated overload has the old constructor's JVM signature, and Kotlin 2.2.0 rejects the class.
- Each class keeps its old form and gains one that takes the window as a required last parameter.

Non-synthetic constructors afterwards:

| Class | Count | Signatures |
|---|---|---|
| Server | 5 | `()`, `(int)`, `(int,long)`, `(int,long,int)`, `(int,long,int,long)` |
| Client | 6 | the four old public ones, `(InetAddress,int,int,int,long)`, the internal one |
| `UDPSendReceiveServer` | 3 | `(InetAddress,int,int)`, `(InetAddress,int,int,int)`, `(InetAddress,int,int,int,long)` |

The old synthetic constructors that serve defaulted arguments stay.

### Options that do not fit

| About | Option | Why not |
|---|---|---|
| Scope | Limit only the dropped-datagram warnings | A sender can repeat the truncation warnings, and those of a throwing `admit`, just as easily. |
| Scope | Limit the warnings of a throwing message handler too | They report the application's own fault, and each can carry another exception, which the limit would hold back. |
| Scope | Raise the client's reserved-tag drop to WARN and limit it | It is at DEBUG today, as both reference documents say, so it needs no limit. |
| Window | Write the count only when another message arrives | The last count can be lost. |
| Window | Write it then, or on `stop()` | The last count can come hours late. |
| Window | A window that restarts with every repeat | It never ends in a flood. |
| Window | A growing gap | One length serves every kind, and the end of a long flood would show late. |
| Window | A burst allowance | The first line already says what an operator needs. |
| Key | Counts per sender | A sender controls the key. |
| Key | The message template as the key | The three handshake defects share one template, and a built message could add keys without bound. |
| Key | A limit for each reliable engine | Every connection would write its own full line and its own counts. |
| Detail | Count the repeats and write none of them | A second sender could not be traced, even with DEBUG on. |
| Detail | The latest sender's address in the count line | It names one sender of many. The DEBUG lines name each one. |
| Setting | No setting | One window does not suit every application, and the other numbers of these classes are constructor parameters. |
| Setting | A public interface that decides what is logged | It would be a permanent contract for what `0` and the application's own logging set-up already give. |
| Building block | `PeriodicScheduler` | It repeats, is keyed by a peer and keeps its thread until shutdown. |
| Building block | `CompletableFuture.delayedExecutor` | Its thread stays for the life of the JVM. |
| Building block | slf4j's fluent API | It fails on slf4j 1.7. |
| Building block | A plain, not inline, helper | The log would name the helper as the caller. |

### Stages

Each stage can land by itself.

| id | name | brief | kind | steps |
|---|---|---|---|---|
| S1 | The limit | A limit on repeated warnings exists, with its kinds, its timer and its own tests | work | S1.1: Warning kinds; S1.2: One-shot timer; S1.3: The limit; S1.4: Test support; S1.5: Tests of the limit |
| S2 | Every warning through it | Every warning in scope is written through the limit, with a fixed 10-second window | work | S2.1: Server side; S2.2: Client; S2.3: Send and receive server; S2.4: Existing tests; S2.5: Tests of the wiring |
| S3 | The window parameter | The window is a constructor parameter of the three public classes | work | S3.1: Constants and constructors; S3.2: Public KDoc; S3.3: Tests of the parameter |
| S4 | The documents | The reference documents, the README and the changelog describe the limit | work | S4.1: Protocol; S4.2: Architecture; S4.3: README; S4.4: CHANGELOG |
| S5 | Verification | The module's tests and the documentation build pass | check | S5.1: Module tests; S5.2: Documentation build |

#### S1: the limit

1. Add `WarningKind.kt`, `OneShotScheduler.kt` and `RepeatedWarningLimit.kt`.
2. Change `HandshakeDefect` in `HandshakeProtocol.kt`.
3. Add the test support files.
4. Add `WarningKindTest`, `RepeatedWarningLimitTest`, `OneShotSchedulerTest` and `RepeatedWarningLimitNonFunctionalTest`.

#### S2: every warning through it

1. Wire one limit into each object and change the 20 calls.
2. The window is the literal `10_000L`:
   - server: `private val warningLimit = RepeatedWarningLimit(10_000L, OneShotScheduler("mcups-warnings"))`;
   - `UDPSendReceiveServer`: the same with `"udpsrs-warnings"`;
   - client: the public constructor passes `RepeatedWarningLimit(10_000L, OneShotScheduler("mcupc-warnings"))` as the internal constructor's last argument.
3. Add the three close steps.
4. Change the KDoc of `HandshakeCoordinator`, `ReliableChannelEngine` and `CommonChannel`, and add the client's `@param warningLimit`.
5. Edit the existing tests (48 constructions, the client's internal-constructor signature in the gating test, the two flood tests, the UAT step).
6. Add the tests of the wiring: the three component classes, the truncation tests, the live-server tests that use the default window, and the server flood test.

#### S3: the window parameter

1. Add the two constants and the new constructor forms. Replace the three `10_000L` literals in main code with the parameter.
2. Write the public KDoc and the `DatagramType` clause.
3. Add the constructor tests and the two live-server tests that set the window.

#### S4: the documents

Make the edits under Documentation impact.

#### S5: verification

Run the commands under Test plan.

## File-by-file changes

All main files are in `webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/`.

In the receive loops, only the warning calls listed here change.

### `WarningKind.kt` (new)

```kotlin
package com.spartanlabs.webtools.udp

/**
 * Names one kind of warning for [RepeatedWarningLimit], which counts each kind by itself.
 *
 * Sealed, and implemented by enums only, so the kinds are a fixed list: nothing in a datagram or in
 * its source address can add one, and the limit's memory cannot grow with what a sender does.
 */
internal sealed interface WarningKind {
    /**
     * Fixed words that name the warning in its count line, taken from the full warning's own text.
     * Never contains input.
     */
    val phrase: String
}

/**
 * The kinds of warning the receive paths write. A malformed handshake is not among them: each
 * [HandshakeDefect] is a kind of its own.
 */
internal enum class DatagramWarning(override val phrase: String) : WarningKind {
    /** A `0x81` that is not exactly 9 bytes. */
    MALFORMED_PROBE("Malformed 0x81 probe"),

    /** A `0x90` too short to carry its channel byte. */
    MALFORMED_UNRELIABLE("Malformed 0x90 datagram"),

    /** A `0x90` whose channel byte is not `0x00`. */
    UNSUPPORTED_UNRELIABLE_CHANNEL("Unreliable datagram on unsupported channel"),

    /** An `0xA0` or `0xA1` whose channel byte is not `0x00`. */
    UNSUPPORTED_RELIABLE_CHANNEL("Reliable datagram on unsupported channel"),

    /** A reserved tag, at the server. The client drops one at DEBUG. */
    RESERVED_TAG("Unhandled datagram type"),

    /** An unframed datagram that is not an `Iam`, at the server. */
    UNFRAMED("Unframed datagram"),

    /** An unframed datagram from the server, at the client. */
    UNFRAMED_FROM_SERVER("Unframed/unknown datagram"),

    /** An `0xA0` too short for its header. */
    MALFORMED_RELIABLE_DATA("Malformed 0xA0 reliable-data datagram"),

    /** An `0xA1` that is not exactly 8 bytes. */
    MALFORMED_RELIABLE_ACK("Malformed 0xA1 reliable-ack datagram"),

    /** Anything else handed to the reliable engine, which its callers never do. */
    UNRECOGNIZED_BY_ENGINE("Unrecognized or malformed datagram fed to the reliable engine"),

    /** A datagram that filled a lowered receive buffer. It is still delivered. */
    POSSIBLY_TRUNCATED("Datagram may have been truncated"),

    /** A handshake for which the application's `admit` threw. */
    ADMIT_THREW("admit(...) threw"),

    /** Any failure while the server handled a datagram, a throwing `admit` included. */
    HANDLING_FAILED("Failed to handle incoming datagram"),
}
```

### `OneShotScheduler.kt` (new)

```kotlin
package com.spartanlabs.webtools.udp

import java.util.concurrent.ScheduledThreadPoolExecutor
import java.util.concurrent.TimeUnit

/**
 * The seam [RepeatedWarningLimit] needs onto a task that runs once, so that the limit can be tested
 * without a real timer. [PeriodicSchedule] does not fit: it repeats, it is keyed by a peer, and its
 * thread stays until it is shut down.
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
     * interrupted nor waited for. Idempotent.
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

    /** How many tasks have been scheduled and are not due yet. */
    private var waiting = 0

    private var shutDown = false

    @Synchronized
    override fun schedule(delayNanos: Long, task: () -> Unit): Result<Unit> = runCatching<Unit> {
        check(!shutDown) { "one-shot scheduler already shut down" }
        executor().schedule({ due(); task() }, delayNanos, TimeUnit.NANOSECONDS)
        waiting++
    }.onFailure { if (waiting == 0) releaseThread() }

    @Synchronized
    override fun shutdown() {
        shutDown = true
        releaseThread()
    }

    /** Runs first in every due task. The last one releases the thread, which ends once that task returns. */
    @Synchronized
    private fun due() {
        waiting--
        if (waiting == 0) releaseThread()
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
```

### `RepeatedWarningLimit.kt` (new)

```kotlin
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
 * [UDPSendReceiveServer]. It never keeps apart senders, or values in a message, because a sender
 * controls both. It decides how a warning is written and nothing else: the caller still drops,
 * replies and delivers as before.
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
 * delays only the thread that writes to it. Locks are taken in one order: the caller's own (the
 * reliable engine's), this object's, the schedule's.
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
     *
     * Inline so that a log pattern that prints the caller names the class and method that wrote the
     * warning, not this one.
     * @param log the caller's logger; the counts of [kind] go to it too
     * @param kind which warning this is
     * @param format the slf4j message pattern
     * @param args the pattern's arguments; a trailing [Throwable] is logged with its stack trace
     */
    @Suppress("NOTHING_TO_INLINE") // inlined for the caller's place in the log, not for speed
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
    fun holdBack(log: Logger, kind: WarningKind): Boolean {
        if (!limiting) return false
        val now = nanoClock()
        val window = windows[kind]
        if (window == null || window.isQuietAt(now)) {
            windows[kind] = Window(log, kind, now)
            return false
        }
        window.heldBack++
        if (!window.countScheduled) {
            window.countScheduled = schedule.schedule(window.remainingNanosAt(now)) { writeCount(window) }
                .onFailure { log.debug("Could not schedule the count of repeated warnings, the next one tries again", it) }
                .isSuccess
        }
        return true
    }

    /**
     * Writes every open count and stops limiting: from here on each warning is written in full.
     * Idempotent. A count that the timer's thread has already taken may be written just after this
     * returns.
     */
    fun close() {
        val open = synchronized(this) {
            limiting = false
            val now = nanoClock()
            windows.values.mapNotNull { it.takeCountAt(now) }.also { windows.clear() }
        }
        schedule.shutdown()
        open.forEach(Count::write)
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
```

### `HandshakeProtocol.kt`

Replace `HandshakeDefect` and its KDoc (from `:134` to `:148`) with this. Nothing else in the file changes.

```kotlin
/**
 * Which slot of an `Iam` line is defective. The [label]s are the server-log
 * vocabulary for a malformed line; they are fixed text and never contain input.
 * Each defect is also a [WarningKind], so [RepeatedWarningLimit] counts it by itself.
 * @property label fixed, log-safe description of the defect
 */
internal enum class HandshakeDefect(val label: String) : WarningKind {
    /** The name slot is missing: a bare `Iam`. */
    NAME_MISSING("name missing"),

    /** The name slot is present but empty: `Iam  x`. */
    NAME_EMPTY("name empty"),

    /** The credential slot is present but empty: `Iam bob  tok`. */
    CREDENTIAL_EMPTY("credential empty"),
    ;

    override val phrase: String get() = "Refusing malformed handshake ($label)"
}
```

### `HandshakeCoordinator.kt`

- Add the last constructor parameter, after `reliableMaxMessageBytes`:
  ```kotlin
  private val warningLimit: RepeatedWarningLimit,
  ```
- In `reliableEngineFor` (`:458`):
  ```kotlin
  val engine = ReliableChannelEngine(sendRaw = { send(it, reg.origin) }, warningLimit = warningLimit)
  ```
- Replace the eight `log.warn` calls:

```kotlin
// :190
warningLimit.warn(log, DatagramWarning.MALFORMED_PROBE, "Malformed 0x81 probe from {}, dropping", origin)

// :206
warningLimit.warn(log, DatagramWarning.MALFORMED_UNRELIABLE, "Malformed 0x90 datagram from {}, dropping", origin)

// :226
warningLimit.warn(
    log, DatagramWarning.UNSUPPORTED_RELIABLE_CHANNEL,
    "Reliable datagram on unsupported channel 0x{} from {}; sender may be a newer 2.x, dropping",
    Integer.toHexString(channel.toInt() and 0xFF), origin,
)

// :243
warningLimit.warn(
    log, DatagramWarning.RESERVED_TAG,
    "Unhandled datagram type 0x{} from {}, dropping", Integer.toHexString(byte0), origin,
)

// :284
warningLimit.warn(log, DatagramWarning.UNFRAMED, "Unframed datagram from {}; sender may be pre-2.0, dropping", origin)

// :317
warningLimit.warn(
    log, defect,
    "Refusing malformed handshake from {} ({}); origin registered: {}",
    origin, defect.label, registrations.findByOrigin(origin) != null,
)

// :364
warningLimit.warn(
    log, DatagramWarning.ADMIT_THREW,
    "admit(...) threw for '{}' from {} - dropping the handshake", name, origin, cause,
)

// :418
warningLimit.warn(
    log, DatagramWarning.UNSUPPORTED_UNRELIABLE_CHANNEL,
    "Unreliable datagram on unsupported channel 0x{} from {}; sender may be a newer 2.x, dropping",
    Integer.toHexString(channel.toInt() and 0xFF), origin,
)
```

### `ReliableChannelEngine.kt`

- Add the second constructor parameter, between `sendRaw` and `windowSize`:
  ```kotlin
  private val warningLimit: RepeatedWarningLimit,
  ```
- Replace the three `log.warn` calls:

```kotlin
// :108
warningLimit.warn(log, DatagramWarning.MALFORMED_RELIABLE_DATA, "Malformed 0xA0 reliable-data datagram, dropping")

// :124
warningLimit.warn(log, DatagramWarning.MALFORMED_RELIABLE_ACK, "Malformed 0xA1 reliable-ack datagram, dropping")

// :132
warningLimit.warn(
    log, DatagramWarning.UNRECOGNIZED_BY_ENGINE,
    "Unrecognized or malformed datagram fed to the reliable engine, dropping",
)
```

### `CommonChannel.kt`

- The class header becomes:
  ```kotlin
  internal class CommonChannel(port: Int, private val warningLimit: RepeatedWarningLimit) {
  ```
- Replace the call at `:66`:

```kotlin
warningLimit.warn(
    log, DatagramWarning.POSSIBLY_TRUNCATED,
    "Datagram from {} filled the {}-byte receive buffer and may have been truncated",
    packet.socketAddress, buffer.size,
)
```

### `MultiConnectionUDPServer.kt`

**Stage S2.**

- After the `init` block with the `require`s (`:215-225`) and before `listening` and `commonChannel`, add:
  ```kotlin
  /** Built before [commonChannel], so that a negative window is rejected before the port is bound. */
  private val warningLimit = RepeatedWarningLimit(10_000L, OneShotScheduler("mcups-warnings"))
  ```
- `:235`: `private val commonChannel = CommonChannel(COMMON_LISTEN_PORT, warningLimit)`.
- In the `HandshakeCoordinator(...)` call, add `warningLimit = warningLimit,` as the last argument.
- Replace the call at `:353`:
  ```kotlin
  warningLimit.warn(log, DatagramWarning.HANDLING_FAILED, "Failed to handle incoming datagram: {}", cause.message, cause)
  ```
- In `stop()`, add the close step right after `val socketClosed = commonChannel.closeResult()`.
- The returned chain becomes:
  ```kotlin
  return connectionsTerminated.flatMap { listenerJoined }.flatMap { socketClosed }
      .flatMap { warningLimitClosed }
      .flatMap { livenessStopped }.flatMap { keepAliveStopped }.flatMap { probeStopped }
      .flatMap { retransmitStopped }.flatMap { executorStopped }
  ```

**Stage S3.** The class header and the start of the body become:

```kotlin
abstract class MultiConnectionUDPServer
/** (KDoc below) */
protected constructor(
    private val receiveBufferBytes: Int = DEFAULT_RECEIVE_BUFFER_BYTES,
    private val idleTimeoutMillis: Long = DISABLED_IDLE_TIMEOUT,
    private val reliableMaxMessageBytes: Int = UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES,
    repeatedWarningWindowMillis: Long,
) {
    /** (KDoc below) */
    @JvmOverloads
    protected constructor(
        receiveBufferBytes: Int = DEFAULT_RECEIVE_BUFFER_BYTES,
        idleTimeoutMillis: Long = DISABLED_IDLE_TIMEOUT,
        reliableMaxMessageBytes: Int = UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES,
    ) : this(receiveBufferBytes, idleTimeoutMillis, reliableMaxMessageBytes, DEFAULT_REPEATED_WARNING_WINDOW_MILLIS)
```

- The primary constructor has no `@JvmOverloads`.
- `warningLimit` becomes `RepeatedWarningLimit(repeatedWarningWindowMillis, OneShotScheduler("mcups-warnings"))`.
- In the companion, after `DISABLED_IDLE_TIMEOUT`, add:

```kotlin
/**
 * Default window for repeated warnings, in milliseconds (10 seconds). [MultiConnectionUDPClient] and
 * [UDPSendReceiveServer] use it too.
 */
const val DEFAULT_REPEATED_WARNING_WINDOW_MILLIS = 10_000L

/** The window that turns the limit off: every repeated warning is written in full. */
const val DISABLED_REPEATED_WARNING_WINDOW = 0L
```

KDoc of the primary constructor:

```kotlin
/**
 * A server with its own window for repeated warnings; see "Repeated warnings" in the class documentation.
 *
 * @param receiveBufferBytes size of the datagram receive buffer,
 * [MIN_RECEIVE_BUFFER_BYTES]..[MAX_UDP_PAYLOAD_BYTES]
 * @param idleTimeoutMillis idle-connection threshold in milliseconds; `0` disables idle detection
 * @param reliableMaxMessageBytes the reliable-channel payload cap, `1..`[UdpChannel.MAX_RELIABLE_MESSAGE_BYTES]
 * @param repeatedWarningWindowMillis how long, in milliseconds, further warnings of one kind are held back;
 * `0` writes every warning in full
 * @throws java.net.SocketException if [COMMON_LISTEN_PORT] could not be bound
 * @throws IllegalArgumentException if a parameter is out of its range, or `repeatedWarningWindowMillis` is negative
 */
```

KDoc of the secondary constructor:

```kotlin
/**
 * A server whose window for repeated warnings is [DEFAULT_REPEATED_WARNING_WINDOW_MILLIS].
 *
 * @param receiveBufferBytes size of the datagram receive buffer,
 * [MIN_RECEIVE_BUFFER_BYTES]..[MAX_UDP_PAYLOAD_BYTES]
 * @param idleTimeoutMillis idle-connection threshold in milliseconds; `0` disables idle detection
 * @param reliableMaxMessageBytes the reliable-channel payload cap, `1..`[UdpChannel.MAX_RELIABLE_MESSAGE_BYTES]
 * @throws java.net.SocketException if [COMMON_LISTEN_PORT] could not be bound
 * @throws IllegalArgumentException if a parameter is out of its range
 */
```

### `MultiConnectionUDPClient.kt`

**Stage S2.**

- Add the last parameter of the internal constructor:
  ```kotlin
  private val warningLimit: RepeatedWarningLimit,
  ```
- The public constructor's `this(...)` call gets `RepeatedWarningLimit(10_000L, OneShotScheduler("mcupc-warnings")),` as its last argument.
- In `reliableEngine()` (`:509`):
  ```kotlin
  val engine = ReliableChannelEngine(sendRaw = ::sendDatagram, warningLimit = warningLimit)
  ```
- Replace the six calls:

```kotlin
// :557
warningLimit.warn(
    log, DatagramWarning.POSSIBLY_TRUNCATED,
    "Datagram from {} filled the {}-byte receive buffer and may have been truncated",
    packet.socketAddress, buffer.size,
)

// :587
warningLimit.warn(log, DatagramWarning.MALFORMED_PROBE, "Malformed 0x81 probe from server, dropping")

// :601
warningLimit.warn(log, DatagramWarning.MALFORMED_UNRELIABLE, "Malformed 0x90 datagram from server, dropping")

// :609
warningLimit.warn(
    log, DatagramWarning.UNSUPPORTED_UNRELIABLE_CHANNEL,
    "Unreliable datagram on unsupported channel 0x{} from {}; sender may be a newer 2.x, dropping",
    Integer.toHexString(channel.toInt() and 0xFF), origin,
)

// :629
warningLimit.warn(
    log, DatagramWarning.UNSUPPORTED_RELIABLE_CHANNEL,
    "Reliable datagram on unsupported channel 0x{} from {}; sender may be a newer 2.x, dropping",
    Integer.toHexString(channel.toInt() and 0xFF), origin,
)

// :653
warningLimit.warn(
    log, DatagramWarning.UNFRAMED_FROM_SERVER,
    "Unframed/unknown datagram from server (byte0={}), dropping", byte0,
)
```

- In `stop()`, add the close step right after `val socketClosed = ...`, before `val executorStopped = ...`.
- The returned chain becomes:
  ```kotlin
  return listenerJoined.flatMap { keepAliveStopped }.flatMap { probeStopped }
      .flatMap { retransmitStopped }.flatMap { reliableEngineClosed }.flatMap { socketClosed }
      .flatMap { warningLimitClosed }.flatMap { executorStopped }
  ```

**Stage S3.** The two public constructors become:

```kotlin
/** (KDoc below) */
@JvmOverloads
constructor(
    serverAddress: InetAddress,
    serverPort: Int = MultiConnectionUDPServer.COMMON_LISTEN_PORT,
    receiveBufferBytes: Int = MultiConnectionUDPServer.DEFAULT_RECEIVE_BUFFER_BYTES,
    reliableMaxMessageBytes: Int = UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES,
) : this(
    serverAddress, serverPort, receiveBufferBytes, reliableMaxMessageBytes,
    MultiConnectionUDPServer.DEFAULT_REPEATED_WARNING_WINDOW_MILLIS,
)

/** (KDoc below) */
constructor(
    serverAddress: InetAddress,
    serverPort: Int = MultiConnectionUDPServer.COMMON_LISTEN_PORT,
    receiveBufferBytes: Int = MultiConnectionUDPServer.DEFAULT_RECEIVE_BUFFER_BYTES,
    reliableMaxMessageBytes: Int = UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES,
    repeatedWarningWindowMillis: Long,
) : this(
    serverAddress, serverPort, receiveBufferBytes,
    PeriodicScheduler("mcupc-keepalive"), PeriodicScheduler("mcupc-probe"), PeriodicScheduler("mcupc-retransmit"),
    reliableMaxMessageBytes,
    RepeatedWarningLimit(repeatedWarningWindowMillis, OneShotScheduler("mcupc-warnings")),
)
```

The second one has no `@JvmOverloads`.

KDoc of the first: keep today's text (`:179-198`) and make two edits.

- Add after the first paragraph: `Its window for repeated warnings is [MultiConnectionUDPServer.DEFAULT_REPEATED_WARNING_WINDOW_MILLIS].`
- In `@param receiveBufferBytes`, replace `(a WARN is logged)` with `(a warning is logged; see "Repeated warnings")`.

KDoc of the second:

```kotlin
/**
 * The public client constructor with its own window for repeated warnings; see "Repeated warnings" in the
 * class documentation. It binds an ephemeral OS UDP port immediately.
 *
 * @param serverAddress the server's address to hand shake with and send to
 * @param serverPort the server's common listen port
 * @param receiveBufferBytes size of the datagram receive buffer, 512..65507
 * @param reliableMaxMessageBytes the reliable-channel payload cap, `1..`[UdpChannel.MAX_RELIABLE_MESSAGE_BYTES]
 * @param repeatedWarningWindowMillis how long, in milliseconds, further warnings of one kind are held back;
 * `0` writes every warning in full
 * @throws java.net.SocketException if an ephemeral local port could not be bound
 * @throws IllegalArgumentException if a parameter is out of its range, or `repeatedWarningWindowMillis` is negative
 */
```

### `UDPSendReceiveServer.kt`

**Stage S2.**

- After the `init` block (`:47-55`) and before `sendSocket`, add:
  ```kotlin
  /** Built before the sockets, so that a negative window is rejected before a port is bound. */
  private val warningLimit = RepeatedWarningLimit(10_000L, OneShotScheduler("udpsrs-warnings"))
  ```
- Replace the call at `:129`:
  ```kotlin
  warningLimit.warn(
      log, DatagramWarning.POSSIBLY_TRUNCATED,
      "Datagram from {} filled the {}-byte receive buffer and may have been truncated",
      packet.socketAddress, buffer.size,
  )
  ```
- `stopListening()` becomes:
  ```kotlin
  fun stopListening(): Result<Unit> {
      log.info("Stopping listener on port {}", listenPort)
      listening = false
      val socketClosed = runCatching { listenSocket.close() }
          .onFailure { cause -> log.error("Could not close the listen socket on port {}", listenPort, cause) }
      val warningLimitClosed = runCatching { warningLimit.close() }
          .onFailure { log.warn("Could not cleanly close the repeated-warning limit", it) }
      return socketClosed.flatMap { warningLimitClosed }
  }
  ```

**Stage S3.** The class header and the start of the body become:

```kotlin
class UDPSendReceiveServer
/** (KDoc below) */
constructor(
    private val targetAddress: InetAddress,
    private val sendPort: Int,
    private val listenPort: Int,
    private val receiveBufferBytes: Int = MultiConnectionUDPServer.DEFAULT_RECEIVE_BUFFER_BYTES,
    repeatedWarningWindowMillis: Long,
) : AutoCloseable {
    /** (KDoc below) */
    @JvmOverloads
    constructor(
        targetAddress: InetAddress,
        sendPort: Int,
        listenPort: Int,
        receiveBufferBytes: Int = MultiConnectionUDPServer.DEFAULT_RECEIVE_BUFFER_BYTES,
    ) : this(
        targetAddress, sendPort, listenPort, receiveBufferBytes,
        MultiConnectionUDPServer.DEFAULT_REPEATED_WARNING_WINDOW_MILLIS,
    )
```

- `warningLimit` becomes `RepeatedWarningLimit(repeatedWarningWindowMillis, OneShotScheduler("udpsrs-warnings"))`.

KDoc of the primary constructor:

```kotlin
/**
 * A socket pair with its own window for repeated warnings; see "Repeated warnings" in the class documentation.
 *
 * @param targetAddress the address [send] delivers to
 * @param sendPort the port [send] delivers to
 * @param listenPort the local port to receive on
 * @param receiveBufferBytes size of the datagram receive buffer, 512..65507
 * @param repeatedWarningWindowMillis how long, in milliseconds, further truncation warnings are held back;
 * `0` writes every one in full
 * @throws java.net.SocketException if a socket could not be bound
 * @throws IllegalArgumentException if `receiveBufferBytes` is out of its range, or
 * `repeatedWarningWindowMillis` is negative
 */
```

KDoc of the secondary constructor:

```kotlin
/**
 * A socket pair whose window for repeated warnings is
 * [MultiConnectionUDPServer.DEFAULT_REPEATED_WARNING_WINDOW_MILLIS].
 *
 * @param targetAddress the address [send] delivers to
 * @param sendPort the port [send] delivers to
 * @param listenPort the local port to receive on
 * @param receiveBufferBytes size of the datagram receive buffer, 512..65507
 * @throws java.net.SocketException if a socket could not be bound
 * @throws IllegalArgumentException if `receiveBufferBytes` is out of its range
 */
```

## Documentation impact

Levels touched:

- **Level 1:** KDoc (API contracts, thread and lifecycle behaviour, the sequence diagram of the limit).
- **Level 2:** the Dokka reference, regenerated from that KDoc.
- **Level 3:** this plan, the two reference documents, the README and the CHANGELOG.
- **Level 4:** nothing to write: the boards are generated.

In KDoc prose, `repeatedWarningWindowMillis` is written in backticks, never as a `[link]`: CI runs `./gradlew dokkaGeneratePublicationHtml`, which fails on a broken link or an undocumented public declaration.

### KDoc of the internal classes (stage S2)

**`HandshakeCoordinator`**

- Add after `@param reliableMaxMessageBytes`:
  ```
  @param warningLimit bounds the repeated warnings of this coordinator and of every
  [ReliableChannelEngine] it mints: the warnings for a dropped datagram, a malformed `Iam` and a
  throwing [admit] go through it
  ```
- In the KDoc of `refuseMalformed`, replace the paragraph "Logs one WARN with a fixed message template. ..." with:
  ```
  Logs one warning with a fixed message template, at WARN, or at DEBUG when [warningLimit] holds it
  back; each [HandshakeDefect] is counted by itself, and its count line quotes only the defect's
  fixed words and label. The warning's arguments are the origin (rendered from the socket address),
  [defect]'s fixed label and the registered flag. No line, at either level, carries the received
  line, its tokens, the name or the credential, which are untrusted input (CR/LF, access tokens) and
  stay out of the log.
  ```

**`ReliableChannelEngine`**

- Add after `@param sendRaw`: `@param warningLimit bounds the warnings of [onInboundDatagram]; shared with the engine's owner`.
- In the KDoc of `onInboundDatagram`, replace "is WARN-logged and yields an empty list" with "is logged as a warning through [warningLimit] and yields an empty list".

**`CommonChannel`**

- Add after `@param port`: `@param warningLimit bounds the warning for a datagram that fills the receive buffer`.

**`MultiConnectionUDPClient`**

- Add after `@param reliableMaxMessageBytes` in the class KDoc: `@param warningLimit bounds the repeated warnings of this client and its reliable engine; [stop] closes it`.

**Every other KDoc or comment that says one of these warnings is a WARN.** Replace "WARN" with "warning", so that it holds at both levels:

| Place | Today | Becomes |
|---|---|---|
| `HandshakeCoordinator.kt:32`, `:34`, `:141`, `:145` | "is dropped with a WARN", "dropped with a WARN" | "is dropped with a warning", "dropped with a warning" |
| `HandshakeCoordinator.kt:405` | "(otherwise dropped with a WARN)" | "(otherwise dropped with a warning)" |
| `MultiConnectionUDPClient.kt:546` | "is dropped with a WARN" | "is dropped with a warning" |
| `MultiConnectionUDPClient.kt:573` | "non-zero-channel WARN" | "non-zero-channel warning" |
| `ReliableWireFormat.kt:36`, `:42` | "with a WARN" | "with a warning" |

**`HandshakeDefect`:** as in the code under File-by-file changes (stage S1).

### KDoc of the public classes (stage S3)

**`MultiConnectionUDPServer`**

- Insert before `@param receiveBufferBytes` (`:105`):
  ```
  ### Repeated warnings
  A warning that incoming datagrams can repeat is written in full at WARN once. Further ones of the
  same kind inside the window (`repeatedWarningWindowMillis`, 10 seconds by default) are written at
  DEBUG and counted, and one WARN gives the count when the window ends, or from [stop]. After a
  window in which nothing was held back, the next one is written in full again. This covers the
  dropped-datagram warnings, those of the reliable channel included, the refusal of a malformed
  `Iam` (counted per defect), the truncation warning, the warning for a handshake whose [admit]
  threw, and the warning for any failure while a datagram was handled. Warnings are counted per
  server and per kind, never per sender. A window of `0` writes every warning in full; a negative one
  throws [IllegalArgumentException] before a port is bound.
  ```
- Add as the last block of the class KDoc:
  ```
  @param repeatedWarningWindowMillis the window for repeated warnings in milliseconds; defaults to
  [DEFAULT_REPEATED_WARNING_WINDOW_MILLIS], [DISABLED_REPEATED_WARNING_WINDOW] turns the limit off
  ```
- In the receive-buffer paragraph (`:90`), replace "a WARN is logged" with "a warning is logged (see "Repeated warnings")".
- "Construction side effects": append `A negative `repeatedWarningWindowMillis` throws [IllegalArgumentException] too.`
- "Concurrency": add after the `mcups-retransmit` sentences:
  ```
  A seventh daemon thread - `mcups-warnings` - exists **only while a count of repeated warnings is
  open**; it writes that count and runs no application code.
  ```
- `stop()`: in the first sentence, after "releases the common socket," add "writes any open count of repeated warnings,".
- Companion KDoc (`:564-565`):
  ```
  The server's constants: [COMMON_LISTEN_PORT], the receive-buffer bounds and default
  ([MAX_UDP_PAYLOAD_BYTES], [MIN_RECEIVE_BUFFER_BYTES], [DEFAULT_RECEIVE_BUFFER_BYTES]),
  [DISABLED_IDLE_TIMEOUT] and the window for repeated warnings
  ([DEFAULT_REPEATED_WARNING_WINDOW_MILLIS], [DISABLED_REPEATED_WARNING_WINDOW]).
  ```

**`MultiConnectionUDPClient`**

- Insert before `@param serverAddress` (`:147`):
  ```
  ### Repeated warnings
  A warning that datagrams from the server endpoint can repeat is written in full at WARN once.
  Further ones of the same kind inside the window (`repeatedWarningWindowMillis`, 10 seconds by
  default) are written at DEBUG and counted, and one WARN gives the count when the window ends, or
  from [stop]. After a window in which nothing was held back, the next one is written in full again.
  This covers the dropped-datagram warnings, those of the reliable channel included, and the
  truncation warning. Warnings are counted per client and per kind. A window of `0` writes every
  warning in full; a negative one throws [IllegalArgumentException] before a port is bound.
  ```
- Class `@throws IllegalArgumentException`: append ", or if the `repeatedWarningWindowMillis` given to the constructor that takes it is negative".
- "Datagram origin": replace "still logs the truncation WARN before it is dropped" with "still draws the truncation warning before it is dropped".
- `@param receiveBufferBytes` (`:152`): replace "(a WARN is logged)" with "(a warning is logged; see "Repeated warnings")".
- "Concurrency": add after the `mcupc-retransmit` paragraph:
  ```
  A sixth daemon thread (`mcupc-warnings`) exists **only while a count of repeated warnings is
  open**; it writes that count and runs no application code.
  ```
- `stop()`: replace "closes the socket, and shuts the dispatch executor" with "closes the socket, writes any open count of repeated warnings, and shuts the dispatch executor".

**`UDPSendReceiveServer`** (it has no "Concurrency" section, so its thread is named in the new section)

- In "Maximum payload", replace "(a WARN is logged)" with "(a warning is logged; see "Repeated warnings")".
- Insert before `@param targetAddress` (`:25`):
  ```
  ### Repeated warnings
  The warning for a truncated datagram is written in full at WARN once. Further ones inside the
  window (`repeatedWarningWindowMillis`, 10 seconds by default) are written at DEBUG and counted, and
  one WARN gives the count when the window ends, or from [stopListening]. After a window in which
  nothing was held back, the next one is written in full again. A daemon thread `udpsrs-warnings`
  exists only while such a count is open. A window of `0` writes every warning in full; a negative
  one throws [IllegalArgumentException] before a port is bound.
  ```
- Add as the last block of the class KDoc:
  ```
  @param repeatedWarningWindowMillis the window for repeated warnings in milliseconds; defaults to
  [MultiConnectionUDPServer.DEFAULT_REPEATED_WARNING_WINDOW_MILLIS], `0` turns the limit off
  ```
- `stopListening()`: replace its first paragraph with:
  ```
  Signals the background listener loop to stop, closes [listenSocket], interrupting any in-progress
  blocking `receive()` call, and writes any open count of repeated warnings. From then on each warning
  is written in full.
  ```
- Its `@return`: "if the listen socket was released and the open count written, or the failure that prevented it".
- `shutDown()`: replace "Stops listening, closes both" with "Stops listening (which writes any open count of repeated warnings), closes both".

**`DatagramType`** (`DatagramType.kt:36-37`): replace "the server logs it at WARN, the client at DEBUG." with "the server logs it at WARN, subject to its limit on repeated warnings, the client at DEBUG."

**`TransportWireFormat`** (`TransportWireFormat.kt:37`): replace "with a WARN" with "with a warning".

**`HandshakeWireFormat`** (`HandshakeWireFormat.kt:55`): replace "logs a WARN" with "logs a warning".

### `docs/webtools-udp-protocol.md` (stage S4)

- In §8, add below the table, before "Which drop wins", one paragraph for every row. A note in each row would repeat one rule.
  > **How often a WARN is written.** A server or client writes the first warning of a kind in full. Further ones of that kind inside its window (`repeatedWarningWindowMillis`, 10 seconds by default; `0` writes every one) are written at DEBUG, and one WARN then gives their count. After a window in which nothing was held back, the next one is written in full again. This applies wherever this document says a datagram is logged at WARN, the truncation warning included. It is the library's own logging, not part of the wire contract.
- The row for a registered origin cites `MultiConnectionUDPClient.kt:648-655`. Change it to the lines that the `null ->` branch of the tag `when` has once all source edits are made.

### `docs/webtools-udp-architecture.md` (stage S4)

**§2, component map.** Add three rows:

| Component | Visibility | Role |
|---|---|---|
| `RepeatedWarningLimit` | internal | Bounds the warnings that incoming datagrams can repeat: the first of a kind in full, further ones in its window at DEBUG, then one count |
| `WarningKind` / `DatagramWarning` / `HandshakeDefect` | internal | The fixed list of warning kinds the limit counts by |
| `OneShotSchedule` / `OneShotScheduler` | internal | The run-once timer seam behind the count, on one daemon thread that exists only while a count is open |

**§2, ownership paragraph.**

- Add: "The server owns one `RepeatedWarningLimit`, shared by its listener loop, `CommonChannel`, the coordinator and every engine. A client owns one, shared with its engine. `UDPSendReceiveServer` has its own (§10). Each limit owns one `OneShotScheduler`."
- Set the line in `MultiConnectionUDPServer.kt:277` to the line of `private val coordinator = HandshakeCoordinator(` after the source edits. `Registrations.kt:50,87` does not move.

**§3, thread inventory.**

- "11 threads ... at most 6 server-side, 5 client-side" becomes "13 threads ... at most 7 server-side, 6 client-side".
- Add after the `mcups-retransmit` row, and after the `mcupc-retransmit` row:

| Side | Thread | Created | Runs |
|---|---|---|---|
| server | `mcups-warnings` | on the first held-back warning; ends once no count is open | writes the counts of repeated warnings |
| client | `mcupc-warnings` | on the first held-back warning; ends once no count is open | writes the counts of repeated warnings |

**§5.** Replace "A consumer that opts into none of these pays for no extra thread and no per-datagram cost beyond the tag switch." with:

> A consumer that opts into none of these pays for no extra thread and no per-datagram cost beyond the tag switch while nothing draws a warning. The limit on repeated warnings is on by default and is not one of these features: a datagram that draws a warning also takes the limit's lock, and a `mcup{c,s}-warnings` thread exists only while a count is open.

**§6.** Add one sentence after the paragraph on the two channel-byte decisions: "Every WARN in this chart, and each of the client's, is written through the limit on repeated warnings (`RepeatedWarningLimit`)."

**§7.** The two orders become:

- Server: `stopNotifying` → `terminateAll` → listener join (<= 1 s) → close the socket → write open warning counts → liveness → keepalive → probe → retransmit → dispatch.
- Client: `stopped = true` → `listening = false` → join → keepalive → probe → retransmit → `engine.close()` → close the socket → write open warning counts → dispatch.

**§8.** Add a bullet: "`RepeatedWarningLimit` and `OneShotScheduler` are synchronized. Lock order is engine → limit → schedule, never reversed. A count is written outside the limit's lock, and the timer releases the schedule's lock before it takes the limit's."

**§10.**

- Add: "It has a `RepeatedWarningLimit` of its own, for its one warning (the truncated datagram), with a `udpsrs-warnings` daemon thread that exists only while a count is open. `stopListening()` writes an open count."
- Set `UDPSendReceiveServer.kt:30-38` to the lines that the "No `DeliveryMode`" KDoc section has after the source edits.

### `README.md` (stage S4)

- Receive-buffer paragraph (`:446-447`): "the configured size is truncated and a WARN is logged" becomes "the configured size is truncated and a WARN is logged (see [Repeated warnings](#repeated-warnings))".
- `:617`: "is dropped with a WARN and creates nothing.)" becomes "is dropped with a WARN, subject to [Repeated warnings](#repeated-warnings), and creates nothing.)"
- Add this subsection before `### Connection liveness`:

````markdown
### Repeated warnings

A datagram that is dropped, refused or truncated, or that makes `admit` throw, is logged as a warning, and whoever sends
the datagrams decides how often that happens. Each `MultiConnectionUDPServer`, `MultiConnectionUDPClient` and
`UDPSendReceiveServer` therefore limits these warnings, per kind of warning and never per sender:

- The first warning of a kind is written in full at WARN.
- Further ones of that kind inside the window are written in full at DEBUG and counted.
- When the window ends, or on `stop()`, `stopListening()`, `shutDown()` or `close()`, one WARN gives the count:
  `Repeated warning "Unhandled datagram type": 5321 more in the last 10.0s, logged at DEBUG only`.
- After a window in which nothing was held back, the next one is written in full again.

The window is 10 seconds. The `repeatedWarningWindowMillis` constructor parameter changes it, and `0` writes every
warning in full:

```kotlin
val server = object : MultiConnectionUDPServer(
    repeatedWarningWindowMillis = MultiConnectionUDPServer.DISABLED_REPEATED_WARNING_WINDOW,
) {
    override fun onClientConnect(connection: Connection) { /* ... */ }
}
val client = MultiConnectionUDPClient(serverAddress, repeatedWarningWindowMillis = 30_000L)
```
````

### `CHANGELOG.md` (stage S4)

Under `## [Unreleased]`, add an `### Added` section above the existing `### Changed`:

```markdown
### Added

- `webtools-udp`: `MultiConnectionUDPServer`, `MultiConnectionUDPClient` and `UDPSendReceiveServer` take an optional
  `repeatedWarningWindowMillis` constructor parameter, the window of the new limit on repeated warnings. It defaults to
  `MultiConnectionUDPServer.DEFAULT_REPEATED_WARNING_WINDOW_MILLIS` (10 seconds),
  `MultiConnectionUDPServer.DISABLED_REPEATED_WARNING_WINDOW` (`0`) writes every warning in full, and a negative value
  throws `IllegalArgumentException`. Every earlier constructor form stays (Issue #41).
```

Add this entry under `### Changed`:

```markdown
- `webtools-udp`: when incoming datagrams repeat a warning, only the first of its kind is written in full at WARN.
  Further ones within the window are written at DEBUG, and one WARN then gives their count. This covers the
  dropped-datagram and truncated-datagram warnings, the refusal of a malformed `Iam`, the warning for a throwing
  `admit` and the server's warning for a datagram it failed to handle. It is on by default, so a log holds fewer WARN
  lines, and anything that counts them or alerts on their number sees fewer. Drops, replies and delivery are unchanged
  (Issue #41).
```

The landing that sets the version moves both entries under that version's heading.

## Test plan

Test sources are in `webtools-udp/src/test/kotlin/com/spartanlabs/testing/`. The package of each file is `com.spartanlabs.testing.<set>.webtools.udp`. Use JUnit 5, `kotlin.test` and `@Tag("<set>")`, in the module's style.

Two rules for every test below:

- A test that reads lines written by another thread uses `collectLogsOf`, not `captureLogsOf`.
- A count line contains the kind's phrase. Select a full warning by its template (`fullWarnings`), never by a fragment.

### Support (`support/webtools/udp/`, stage S1)

**`FakeOneShotSchedule.kt` (new)**

```kotlin
internal class FakeOneShotSchedule(var scheduleResult: Result<Unit> = Result.success(Unit)) : OneShotSchedule {
    data class Scheduled(val delayNanos: Long, val task: () -> Unit)
    val scheduleCalls: MutableList<Scheduled>   // every call, failed ones included
    var shutdownCalls: Int                      // private set
    // schedule: records the call, keeps it waiting if scheduleResult is a success, returns scheduleResult
    // shutdown: counts the call and drops what waits
    fun runNext()                               // removes and runs the oldest waiting task; fails if none waits
}

/** A limit that writes every warning in full, for tests that are not about the limit. */
internal fun unlimitedWarnings(): RepeatedWarningLimit = RepeatedWarningLimit(0L, FakeOneShotSchedule())
```

**`LogCollector.kt` (new)**

```kotlin
internal const val COUNT_LINE_TEMPLATE = "Repeated warning \"{}\": {} more in the last {}, logged at DEBUG only"

/** A thread-safe capture of one logger's events, for lines written by other threads. */
internal class LogCollector : AppenderBase<ILoggingEvent>() {
    private val collected = CopyOnWriteArrayList<ILoggingEvent>()
    val events: List<ILoggingEvent> get() = collected.toList()
    override fun append(event: ILoggingEvent) {
        event.prepareForDeferredProcessing() // fixes the thread name and the message on the logging thread
        collected += event
    }
    /** Polls every 20 ms until [condition] holds or the deadline passes; returns whether it held. */
    fun await(timeoutMillis: Long = 5_000, condition: (List<ILoggingEvent>) -> Boolean): Boolean
}

/** Attaches a [LogCollector] to [type]'s logger for [block]; level and detach rules as in captureLogsOf. */
internal fun <T> collectLogsOf(type: Class<*>, level: Level? = null, block: (LogCollector) -> T): T

/** The sum of the counts in the count lines that quote [phrase]. */
internal fun List<ILoggingEvent>.countedRepeats(phrase: String): Long =
    filter { it.message == COUNT_LINE_TEMPLATE && it.argumentArray[0] == phrase }
        .sumOf { (it.argumentArray[1] as Number).toLong() }

/** How many WARN events have exactly the message template [template]. */
internal fun List<ILoggingEvent>.fullWarnings(template: String): Int =
    count { it.level == Level.WARN && it.message == template }
```

### Existing tests that change to compile (stage S2)

48 constructions, each with `unlimitedWarnings()`.

| Construction | Argument to add | Files and lines |
|---|---|---|
| `HandshakeCoordinator(` (17) | `warningLimit = unlimitedWarnings(),` | component `FramingComponentTest:32`, `HandshakeCoordinatorReliableTest:42`, `HandshakeCoordinatorTest:74,511,540,570,947,984`; gating `ChannelByteGuardGatingTest:31`, `HandshakeCoordinatorGatingTest:37`; nonfunctional `FramingNonFunctionalTest:79,131`, `HandshakeNonFunctionalTest:47,70,113`, `ReliableChannelNonFunctionalTest:34,137` |
| `ReliableChannelEngine(` (9) | `warningLimit = unlimitedWarnings(),` | component `ReliableChannelEngineAckPendingTest:26`, `ReliableChannelEngineTest:42`; integration `ReliableChannelEngineRetransmitSchedulingTest:44,60`; nonfunctional `ReliableChannelNonFunctionalTest:97`, `ReliableEngineNonFunctionalTest:52,59,122,134` |
| `CommonChannel(` (15) | second argument `unlimitedWarnings()` | integration `CommonChannelTest:25,35,36,52,53,70,71,90,91,108,109,127,128,145,156` |
| Client's internal constructor (7) | last argument `unlimitedWarnings()` | component `MultiConnectionUDPClientFramingTest:40`, `MultiConnectionUDPClientKeepAliveTest:42`, `MultiConnectionUDPClientOriginScreenTest:50`, `MultiConnectionUDPClientProbeTest:39`, `MultiConnectionUDPClientReliableTest:49`; gating `ClientOriginScreenGatingTest:45`; nonfunctional `MultiConnectionUDPClientNonFunctionalTest:51` |

- `ReliableChannelNonFunctionalTest:85` calls the public constructor and needs no change.
- `MultiConnectionUDPClientNonFunctionalTest:51`: the helper becomes `newClientWithRetransmit(peerPort: Int, retransmit: FakePeriodicSchedule, warningLimit: RepeatedWarningLimit = unlimitedWarnings())` and passes `warningLimit` on.
- The tests in `HandshakeCoordinatorReliableTest` that expect the same warning twice on one coordinator (`:113-131`, `:200-213`) keep passing with `unlimitedWarnings()`.

### gating

| File | New or edited | Stage | Locks |
|---|---|---|---|
| `gating/webtools/udp/MultiConnectionUDPClientConstructorGatingTest.kt` | edited | S2, S3 | S2: the internal signature ends in `int, RepeatedWarningLimit`. S3: adds `(InetAddress,int,int,int,long)`; exactly 6; the old synthetic `(InetAddress,int,int,int,int,DefaultConstructorMarker)` exists. |
| `gating/webtools/udp/IdleTimeoutValidationGatingTest.kt` | edited | S3 | The server has exactly the 5 constructors of Design, and the old synthetic `(int,long,int,int,DefaultConstructorMarker)`. Rename the arity test to say so. |
| `gating/webtools/udp/UDPSendReceiveServerConstructorGatingTest.kt` | new | S3 | Exactly the 3 constructors, and the old synthetic `(InetAddress,int,int,int,int,DefaultConstructorMarker)`. |
| `gating/webtools/udp/RepeatedWarningWindowValidationGatingTest.kt` | new | S3 | `-1L` and `Long.MIN_VALUE` are rejected by all three classes; the two constants are `10_000L` and `0L`; `0L` and `Long.MAX_VALUE` are accepted by the client and `UDPSendReceiveServer`. |

- Follow the pattern of `ReceiveBufferValidationGatingTest`.
- The server cases pass `repeatedWarningWindowMillis = ...` by name. Two rejected values show that the first one bound nothing.
- `UDPSendReceiveServer` uses ports 41421 and 41422 for the rejected values, and 41423 and 41424 for the accepted ones.
- The client's accepted and rejected cases pass the window by name.

### deterministic

**`deterministic/webtools/udp/WarningKindTest.kt`** (new, S1), over `DatagramWarning.entries + HandshakeDefect.entries`:

- every phrase is distinct;
- no phrase contains `{}`;
- a defect's phrase is exactly `Refusing malformed handshake (<label>)`.

### component

**`component/webtools/udp/RepeatedWarningLimitTest.kt`** (new, S1). Fake schedule, a hand-driven clock, `captureLogsOf` at DEBUG.

- The first warning is written in full at WARN, and nothing is scheduled.
- A repeat 4 s into a 10 s window is at DEBUG with the same template and arguments, and arms the timer once for 6 s.
- A third one arms nothing more.
- A trailing throwable is on the full line and on the DEBUG line.
- Running the task writes one WARN count with the phrase, the count and the period `10.0s`.
- The next window opens at once: the next warning is held back.
- After a window with nothing held back, the next warning is written in full.
- Two kinds count apart.
- A clock that overflows inside a window changes nothing.
- A schedule that fails: the warning is still held back, one DEBUG line says so, the next repeat schedules again, and the count includes both.
- Window `0`: every warning at WARN, nothing scheduled.
- `close()` writes every open count, shuts the schedule, and later warnings are written in full.
- A second `close()` writes nothing more.
- A task run after `close()` writes nothing (`scheduleCalls.last().task()`).
- A negative window throws `IllegalArgumentException`.

**`component/webtools/udp/HandshakeCoordinatorRepeatedWarningTest.kt`** (new, S2). One coordinator, one limit with a fake schedule. `admit` throws for the name `boom` only.

- Each of the eight coordinator warnings, sent three times, gives one WARN and two DEBUG lines, and `close()` writes a count of 2 under its phrase. Inputs:

| Kind | Input | Origin |
|---|---|---|
| `MALFORMED_PROBE` | `0x81` alone | registered |
| `MALFORMED_UNRELIABLE` | `0x90` alone | any |
| `UNSUPPORTED_RELIABLE_CHANNEL` | `0xA0` on channel `0x01` | registered |
| `RESERVED_TAG` | `0x83` | any |
| `UNFRAMED` | `hello` | any |
| the defect | `Iam` | any |
| `ADMIT_THREW` | `Iam boom` | not registered |
| `UNSUPPORTED_UNRELIABLE_CHANNEL` | `0x90` on channel `0x01` | registered |

- The three defects count apart. Send `Iam`, `Iam  leak-cred` and `Iam leak-name  leak-cred` three times each:
  - three full WARNs and three counts of 2;
  - no line at any level contains `leak-name` or `leak-cred`;
  - nine `REFUSED malformed` replies.

**`component/webtools/udp/ReliableChannelEngineRepeatedWarningTest.kt`** (new, S2)

- Each of the three engine warnings (`0xA0` alone, `0xA1` alone, a first byte of `0x42`), sent three times, gives one WARN, two DEBUG lines and a count of 2.
- Two engines that share one limit give one WARN between them for the same kind.

**`component/webtools/udp/MultiConnectionUDPClientRepeatedWarningTest.kt`** (new, S2). The client's internal constructor with fake periodic schedules and a 10 s limit on a `FakeOneShotSchedule`; a fake peer socket; a bound unreliable handler.

- Send each of these twice: `0x81` alone, `0x90` alone, `0x90` on channel `0x01`, `0xA0` on channel `0x01`, `x`, a two-byte `0xA0 0x00`, and `0x83`.
- Then send a good `0x90` frame and wait for its delivery.
- Each drop has one WARN and one DEBUG line.
- `0x83` gives two DEBUG lines, no WARN and no count.
- `client.stop()` writes a count of 1 for each limited kind.
- The `0xA0 0x00` lines come from the `ReliableChannelEngine` logger, so collect that logger too.

### integration

| File | New or edited | Stage | Locks |
|---|---|---|---|
| `integration/webtools/udp/OneShotSchedulerTest.kt` | new | S1 | The real thread, with a thread name of its own per test. |
| `integration/webtools/udp/MultiConnectionUDPServerRepeatedWarningTest.kt` | new | S2, S3 | A live server. |
| `integration/webtools/udp/CommonChannelTest.kt` | edited | S2 | Two datagrams that fill the buffer give one WARN; after `close()` on the limit, a count of 1. |
| `integration/webtools/udp/MultiConnectionUDPClientTest.kt` | edited | S2 | Two truncated datagrams at a 2048-byte buffer give one WARN; `client.stop()` writes a count of 1. |
| `integration/webtools/udp/UDPSendReceiveServerTest.kt` | edited | S2 | The same with a 512-byte buffer on ports 41247 and 41248; `stopListening()` writes the count. |

`OneShotSchedulerTest`:

- no thread before the first task;
- two waiting tasks share one daemon thread;
- no thread after the last task has run;
- a task scheduled after that starts a new thread and runs;
- `shutdown()` drops the tasks that are not due, and the thread ends;
- `schedule` after `shutdown()` returns a failed `Result` with `IllegalStateException`.

`MultiConnectionUDPServerRepeatedWarningTest`, one server per test, stopped at its end. A "barrier" is a later datagram whose reply the test waits for, such as a good `Iam` or a bare `Iam`.

- S2: one reserved-tag datagram and a barrier: one WARN, and no `mcups-warnings` thread.
- S2: five reserved-tag datagrams, a barrier, then `stop()`: one WARN, and `stop()` writes a count of 4.
- S2: an `admit` that throws for `boom`, `Iam boom` three times, a barrier, then `stop()`: a count of 2 for `ADMIT_THREW` on the coordinator's logger and of 2 for `HANDLING_FAILED` on the server's.
- S3: a window of 500 ms, 20 reserved-tag datagrams, then silence:
  - with no `stop()`, the full WARNs and the counts add up to 20, and there is at least one count line;
  - the count line's thread is `mcups-warnings`;
  - that thread then ends.
- S3: `DISABLED_REPEATED_WARNING_WINDOW` and five reserved-tag datagrams give five WARNs, no count and no thread.

### nonfunctional

**`nonfunctional/webtools/udp/RepeatedWarningLimitNonFunctionalTest.kt`** (new, S1)

- 8 threads make 100,000 calls each over 4 kinds, with a 20 ms window and a real `OneShotScheduler`.
- Every call passes the test class's logger and the one template `contended {}`. Collect that logger at its default level.
- After `close()`, await: full warnings plus the counted repeats of the 4 kinds equal 800,000. The timer may write a count it has already taken just after `close()` returns.

**`nonfunctional/webtools/udp/MultiConnectionUDPServerRepeatedWarningNonFunctionalTest.kt`** (new, S2)

- 200 sockets, each on its own port, send one reserved-tag datagram. Then a barrier and `stop()`.
- One full WARN, and counts that add up to 199, not a line per source.

**`nonfunctional/webtools/udp/MultiConnectionUDPClientNonFunctionalTest.kt`** (edited, S2)

Both flood tests run with a real limit. With `unlimitedWarnings()` they would pass almost unchanged and show nothing of the limit.

The first flood test (`:266-308`):

- Rename it to ``a 10000-frame flood of non-zero-channel 0x90 frames is entirely dropped, with one full WARN and counts for the rest - only the channel-0x00 frames sent among them are ever delivered``.
- Use `collectLogsOf`. After the delivery wait, call `client.stop()`.
- Await: full warnings plus counted repeats equal `FLOOD_SIZE - genuineFramesInFlood`.
- Assert exactly one full warning.

The second flood test (`:310-384`):

- Pass `RepeatedWarningLimit(10_000L, OneShotScheduler("mcupc-warnings"))` to the helper.
- Put one `collectLogsOf` around both phases, and remove the two per-phase WARN counts. The two phases then share a scope, so rename the second `deadline`.
- After phase 2, call `client.stop()`.
- Await: full warnings plus counted repeats equal `2 * RELIABLE_FLOOD_PHASE_SIZE`. Assert exactly one full warning.
- Update the comment about reading the events list, which describes `captureLogsOf`.

### e2e

Nothing new: no exchange between the two ends changes.

### uat (stage S2)

`uat/webtools/udp/MultiConnectionUDPServerUatTest.kt:226-232`, step 4. Replace PASS (e) and FAIL (e) with:

```kotlin
        // PASS (e): for each of the two kinds of frame, the server log shows one WARN that names the
        //           channel byte and the sender's address/port. The frames of that kind that follow
        //           within 10 s get no WARN of their own, only a count line (`Repeated warning "...":
        //           N more in the last ..., logged at DEBUG only`); with DEBUG enabled each of them also
        //           has its own line naming channel and sender. The game's snapshot and reliable-event
        //           handlers never see any of them; the channel-0x00 traffic in steps 1-3 is completely
        //           unaffected by their presence.
        // FAIL (e): any of the injected frames is delivered to a handler, the full WARNs and counts of a
        //           kind do not add up to the frames sent once the server has stopped, or a full WARN
        //           does not identify the sending peer.
```

It is run by hand. What a flood does to a log on a real network is not covered by an automated test.

### Commands (stage S5)

```bash
./gradlew :webtools-udp:gatingTest :webtools-udp:componentTest :webtools-udp:deterministicTest :webtools-udp:integrationTest :webtools-udp:e2eTest :webtools-udp:nonfunctionalTest
./gradlew dokkaGeneratePublicationHtml
```

No other module's tests are run.

## Risks and edge cases

- **Fewer WARN lines.** Anyone who counts them or alerts on their number sees fewer.
- **Later detail is at DEBUG.** A second sender of the same kind, or a different exception from `admit` inside the window, shows only in the count at WARN.
- **DEBUG is not bounded.** With DEBUG on, a flood still writes one line per datagram.
- **A slow, steady trickle barely shrinks.** One datagram every 8 s still gives a count per window.
- **Order.** A count is written by another thread and outside the lock, so it can stand beside the next window's lines out of order.
- **A process that ends without `stop()`** loses the count of its open window: the timer's thread is a daemon.
- **A timer that cannot start** and no later repeat leaves the count open until the object is closed.
- **A window under 50 ms** gives a period of `0.0s` in the count line.
- **Line numbers.** A log pattern with line numbers shows a wrong number for these lines. A count line names the limit's class as its caller.
- **Compatibility.** No wire change. No public signature is removed.

## Version control

- **Branch:** `feat/issue-41-rate-bound-drop-warnings`.
- **One unit:** all stages land together as one `feat:` change: sources, tests and documents.
- **Keep out:** the generated boards (`docs/dashboards/`, and `dashboard.html`, `plan.js` and `plan.json` under `docs/plans/`).
- **Do not edit** the landed documents of other issues.

## Interfaces with sibling units

There are none.

## Sequencing and follow-ups

Order: S1, S2, S3, S4, S5.

Follow-ups, none of them part of this change:

- INFO lines that a sender can also repeat: a handshake from a registered origin (`HandshakeCoordinator.kt:339`), a refused one (`:368`), and one from a new address each time (`:381`, `:394`). Tracked as [#130](https://github.com/SpartanLaboratories/WebTools/issues/130), "webtools-udp: bound the per-handshake INFO logs on the server".
- [#106](https://github.com/SpartanLaboratories/WebTools/issues/106) will change how `warn` is called.
