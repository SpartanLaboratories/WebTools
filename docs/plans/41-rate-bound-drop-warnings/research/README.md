# Research: limiting repeated warnings in `webtools-udp`

[SpartanLaboratories/WebTools#41](https://github.com/SpartanLaboratories/WebTools/issues/41).
Related: [#38](https://github.com/SpartanLaboratories/WebTools/issues/38) (the warning for a
malformed handshake), [#40](https://github.com/SpartanLaboratories/WebTools/issues/40) (the
channel-byte warnings), [#53](https://github.com/SpartanLaboratories/WebTools/issues/53) (more
kinds of malformed handshake), [#57](https://github.com/SpartanLaboratories/WebTools/issues/57)
(limiting the server's handshake replies),
[#106](https://github.com/SpartanLaboratories/WebTools/issues/106) (moving the logging to
kotlin-logging), [#111](https://github.com/SpartanLaboratories/WebTools/issues/111) (thread
safety of the tests' log capture).

## The work

`webtools-udp` writes one WARN for every datagram that triggers a warning, so whoever sends
the datagrams decides how fast the log grows. This change bounds that.

- **What is limited:**
  - the dropped-datagram warnings of the server, the client and the reliable channel;
  - the warning for a refused malformed handshake;
  - "may have been truncated" in all three receivers: the server, the client and
    `UDPSendReceiveServer`;
  - the two warnings the server writes when `admit` throws (`HandshakeCoordinator.kt:364`,
    `MultiConnectionUDPServer.kt:353`).
- **What the log shows.**
  - The first warning of a kind is written at once, with the level, text and details it has
    today.
  - Further warnings of that kind inside the window are held back. Each is counted and written
    at DEBUG with the same text and details.
  - When the window ends, one WARN from the same logger gives the count, whether or not more
    datagrams arrive. A count that is still open is written on stop or close.
  - After a window in which nothing was held back, the next warning of that kind is written in
    full again.
- **Each object counts for itself, per kind of warning.** It never counts per sender or per
  value in the message, because a sender controls both. All of a server's clients share one
  count per kind. The malformed-handshake warning counts separately for each of its defects.
- **One setting:** an optional constructor parameter for the window length in milliseconds, on
  by default, with `0` turning the limit off. Every constructor form that exists today stays.
- **Nothing extra runs while nothing is held back.** The module documents that a consumer who
  uses none of the optional features pays for no extra thread
  (`docs/webtools-udp-architecture.md` §5).
- **A malformed handshake is never quoted.** No line about one, at any level, carries the
  received line, its tokens, the name or the credential.
- **Unchanged:** which datagrams are dropped, what is answered and delivered, every INFO line,
  and the client's reserved-tag drop, which is a DEBUG line today.

## Existing findings this research builds on

These are current for the module as it stands (Kotlin 2.2.0, Java 11 floor, slf4j 2.0.13), so
they are not researched again.

- **Adding a constructor parameter:**
  [`../../55-http-client-stack/research/api-shape-and-failures.md`](../../55-http-client-stack/research/api-shape-and-failures.md),
  F7 and claims 8 and 10.
  - A Kotlin caller that leaves out a defaulted argument binds to a synthetic constructor whose
    signature lists every parameter. Adding a parameter, even a defaulted one, removes that
    signature. `@JvmOverloads` does not bring it back, so the old constructor has to stay.
  - `@IntroducedAt` is not available on Kotlin 2.2.0.
- **What the malformed-handshake warning may carry, and what to count it by:**
  [`../../38-handshake-empty-name/research/malformed-line-handling.md`](../../38-handshake-empty-name/research/malformed-line-handling.md).
  The origin and the fixed defect label are safe to log; the received line is not (CWE-117).
  The defect label is the key.
- **Why the count is not kept per sender:**
  [`../../40-channel-byte-guard/architecture.md`](../../40-channel-byte-guard/architecture.md)
  §10 and §11.1. A forged source address defeats a per-sender count on every path that does not
  check where a datagram came from.
- **Why the listener does not wake itself:**
  [`../../10-connection-liveness/plan.md`](../../10-connection-liveness/plan.md) §2.9 and D3. A
  receive timeout on the listener was turned down for idle detection, because it ties a timer to
  the handshake read path.

## Questions

### 1. How do established rate-limited loggers bound a repeated message, and what window do they use by default?

- **Options worth comparing:**
  - **the shape of the window:** a fixed window that starts at the first message; one that
    restarts with every repeat; a burst allowance per window; a gap that grows while the
    repeats go on;
  - **what a long flood writes:** one count per window and nothing else; one full message per
    window with the count attached; several full messages per window;
  - **what writes the last count once the messages stop:** the next message; a timer; a final
    write at shutdown; or nothing, so that the last count is lost. For a timer, also what it
    costs while nothing is held back;
  - **the default length:** from one second to several minutes, and whether one length serves
    every message;
  - **the count itself:** its wording, its level, and whether it names the period it covers.
- **An answer must fit these requirements:**
  - The first occurrence is always written at once and in full.
  - Memory stays bounded whatever a sender does.
  - The count is written when the window ends, without waiting for another datagram.
  - One length serves every kind of warning, and an operator watching the log learns about a
    new flood, and about its end, soon enough to act.
  - A flood that lasts for days leaves a log that is still readable.
- **Evidence that would settle it:**
  - The source and documentation, at a named version, of mature loggers and servers that limit
    repeated messages: their default interval and burst, their window logic, the text of their
    suppressed-count line, and what triggers it.
  - The reasons their maintainers give for the chosen interval, and any change made to it later.
  - Defects reported against such limiters: a last count that is never written, wall-clock
    jumps, keys that grow without bound, a lock held while writing, a counter that is reset by
    the wrong thread.

Findings: [`repeated-warning-limits.md`](repeated-warning-limits.md).

## Verification

### Outside-world claims

All 17 load-bearing claims in [`repeated-warning-limits.md`](repeated-warning-limits.md) §7 were
re-opened at their sources, at the versions they name, on 2026-12-25. Every claim holds as it
stands there. Four needed care:

- **Printing from inside the limiter (claim 11).** Linux's count line could deadlock because a
  caller may already hold a lock the console path needs, not because of the limiter's own lock.
  The fix kept the print under that lock. Writing a count outside the lock therefore rests on
  its own reason: a slow log target must not block the threads that need the lock.
- **rsyslog (claim 8)** writes an open count at teardown as well as on the next message.
- **Unbound (claim 2)** spaces log lines, not warnings, by 10 s.
- **Cassandra (claim 10)** has the fix for its unbounded keys merged for 6.0-alpha3, which is
  not released yet.

### Codebase facts

Checked against the sources as of `bbab146`, the last commit that changed them:

- **The 20 lines in scope:**
  - `HandshakeCoordinator.kt:190`, `:206`, `:226`, `:243`, `:284`, `:317`, `:364`, `:418`;
  - `MultiConnectionUDPServer.kt:353`;
  - `CommonChannel.kt:66`;
  - `MultiConnectionUDPClient.kt:557`, `:587`, `:601`, `:609`, `:629`, `:653`;
  - `ReliableChannelEngine.kt:108`, `:124`, `:132`;
  - `UDPSendReceiveServer.kt:129`.
- **All 20 run on the listener thread** of their object. The timer and whoever calls `stop()`,
  `stopListening()`, `shutDown()` or `close()` are the only other threads the limit meets.
- **`MultiConnectionUDPServer.kt:353` is a general line.** It reports whatever failed while a
  datagram was handled, a throwing `admit` among it. Its count must not say that `admit` threw.
- **`PeriodicScheduler` does not fit the timer.** It repeats, it is keyed by a peer address, and
  it keeps its thread until `shutdown()` (`PeriodicScheduler.kt:68-133`).
- **The module calls only slf4j methods that 1.7 also has**: `trace`, `debug`, `info`, `warn` and
  `error`, read from the compiled classes. Its build file asks for `slf4j-api:2.0.13`.

### Measured

Trials outside the repository, on Kotlin 2.2.0 for Java 11, run on JDK 23.0.2 with the module's
own `slf4j-api` 2.0.13 and Logback 1.5.6 unless stated:

- **The window logic**, with a hand-driven clock and timer:
  - A first warning arms nothing. A repeat 4 s into a 10 s window arms the timer for 6 s.
  - After a window with nothing held back, the next warning is written in full.
  - Closing writes every open count, and later warnings are written in full.
  - A clock that overflows during a window changes nothing.
- **Exact counts under contention.** 8 threads and 8 kinds with a 20 ms window for 3 s gave
  22,268,170 calls: 8 written in full and 22,268,162 counted, in 1,047 count lines.
- **The timer's thread.** None before the first held-back repeat, one while a count was open,
  none after the count was written.
- **Closing** returned in 11 µs while a count was blocked in a slow log target. It did not
  interrupt that write, and the count was written once.
- **The longest window** (`Long.MAX_VALUE` milliseconds) works: its count is written on close.
- **The period's text.** `Duration.toString(DurationUnit.SECONDS, 1)` prints `10.0s` under a
  German default locale, where `String.format` prints `10,0`.
- **The JDK's shared timer.** 1.5 s after the only task of `CompletableFuture.delayedExecutor`
  had run, its `CompletableFutureDelayScheduler` thread was still alive.
- **Ways to write a limited line**, each switching between WARN and DEBUG:

  | Way | Place a log pattern prints | Text seen by a Logback turbo filter | With slf4j 1.7.36 |
  |---|---|---|---|
  | `warn`/`debug` in an inline function | the caller's class, method and file; the line number is off | yes | works |
  | `warn`/`debug` in a plain function | the function, not its caller | yes | works |
  | `atWarn()`/`atDebug()`, new in slf4j 2.0 | the caller, line included | not on Logback 1.5.6 | `NoSuchMethodError` |

- **The constructors.** See "The constructor parameter" below.

## Summary

### The window and its default

- **A fixed window of 10 seconds that opens at the first warning.** 10 s is the default or the
  constant in four of the projects read; the neighbours run from 5 s to 30 s. No standard exists
  and no source argues for one number, so the length rests on common practice and on the line
  counts: 360 short lines an hour per kind in an unbroken flood.
- **30 s is the alternative** where volume matters more than reaction time. The parameter lets a
  consumer choose it.
- **Not used:**
  - a window that restarts with every repeat, because it never ends during a flood;
  - a growing gap, because one length serves every kind;
  - a burst allowance, because the first line already says what an operator needs.

### What a long flood writes

- **One warning in full, then one count per window** and nothing else at WARN, until a window
  passes with nothing held back.
- **Each held-back warning goes to DEBUG** with its own text and details. That answers the main
  objection to collapsing repeats: log analysers need each message.
- **The count line** is
  `Repeated warning "Malformed 0x90 datagram": 5321 more in the last 10.0s, logged at DEBUG only`.
  - The quoted part repeats fixed words of the full line, so one search finds both.
  - It does not say "dropped", since a truncated datagram is still delivered.
  - It gives the measured period, which is shorter than the window on a close.
  - It carries no sender address, name, received text or exception.
- **What the count does not show.** A second sender of the same kind, or a different exception
  from `admit` inside the window, only raises the count at WARN. Its details are at DEBUG.
- **A slow, steady trickle barely shrinks.** One datagram every 8 s still writes a count in every
  window.

### What writes the count

- **A one-shot timer, armed by the first held-back repeat** for the time the window has left.
  Most limiters write the count only when another message arrives, so the last count of a flood
  can be lost. Closing writes whatever is still open.
- **The timer's thread lives only while a count is open.** It is a one-thread
  `ScheduledThreadPoolExecutor` that is created for the first waiting count and shut down when
  none is left.
- **Not used:**
  - `PeriodicScheduler`, which keeps its thread until `shutdown()`;
  - a pool whose core thread times out, which the JDK documentation advises against;
  - `CompletableFuture.delayedExecutor`, whose thread stays for the life of the JVM;
  - the dispatch thread, where a slow message handler would delay the count.
- **The count is taken under the lock and written outside it.** The clock is
  `System.nanoTime()`, because a limiter elsewhere went silent when the wall clock jumped back.
- **Counts are kept per kind of warning, from a fixed list.** Memory cannot grow with what a
  sender puts in a datagram or in its source address.

### How a limited line is written

The limit calls `warn` or `debug` itself, in an inline function, so a pattern that prints the
caller still names the class and method that wrote the warning. The fluent `atWarn()` would give
the exact line as well. It is not used, because it fails in a build that resolves slf4j 1.7,
which the module works with today.

### The constructor parameter

- **Each class keeps today's constructor as it is**, defaults and `@JvmOverloads` included. A
  second constructor takes the window as a **required last parameter**, with the earlier ones
  still defaulted.
- **Measured** for the shapes of all three classes:
  - Callers compiled against the old class run unchanged against the new one: Kotlin callers
    with every mix of defaults, Java callers and an anonymous subclass.
  - The old sources compile again without ambiguity.
  - Each class gains exactly one visible constructor and loses none, the synthetic one that
    serves defaulted arguments included.
- **Not used:** one constructor with the new parameter defaulted and the old one hidden. It does
  not compile on Kotlin 2.2.0, because the generated overload has the hidden constructor's JVM
  signature.

### Known gaps

- No library read combines one count per window with a timer that runs only while a count is
  open. Each part is established; the edges between them need tests here.
- How `System.nanoTime()` behaves while a machine sleeps differs by platform and was not checked.
  The worst case is a count that is written late.
