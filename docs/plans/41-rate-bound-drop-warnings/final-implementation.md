# `webtools-udp`: a limit on repeated warnings, as built

What was built for [`SpartanLaboratories/WebTools#41`](https://github.com/SpartanLaboratories/WebTools/issues/41), where
it differs from the [plan](plan.md) and why, what was measured, and what shows that each requirement is met. What the
change does to its surroundings, the known gaps and the follow-ups are in [`consequences.md`](consequences.md).

- **Branch:** `feat/issue-41-rate-bound-drop-warnings`, cut from `master` at `bf50b40`.
- **Code landing:** commit `1e86e9b`. The comments and documents described here land with this record.
- **Published surface and version:** [`consequences.md`, section 1](consequences.md#1-published-artifacts).

## What was built

- **The limit.** `RepeatedWarningLimit` writes the first warning of a kind at WARN and each further one inside the window
  at DEBUG. When the window ends, one WARN gives their count.
- **The kinds.** `WarningKind` is a sealed interface that two enums implement: `DatagramWarning`, with 13 kinds, and
  `HandshakeDefect`, with the 3 defects of a malformed handshake. Each kind has a fixed phrase for its count line.
- **The timer.** The count is written on the one daemon thread of `OneShotScheduler`, which exists only while a count is
  open: `mcups-warnings` on the server, `mcupc-warnings` on the client, `udpsrs-warnings` on `UDPSendReceiveServer`.
- **The wiring.** Each server, client and `UDPSendReceiveServer` has one limit. The server shares its own with
  `CommonChannel`, `HandshakeCoordinator` and every reliable engine, and the client with its engine. The 20 warnings of
  [requirement 1](plan.md#requirements) go through it: eight in `HandshakeCoordinator`, six in the client, three in
  `ReliableChannelEngine`, and one each in `MultiConnectionUDPServer`, `CommonChannel` and `UDPSendReceiveServer`.
- **The setting.** Each of the three public classes has one more constructor, whose last parameter is
  `repeatedWarningWindowMillis`. The earlier forms use
  `MultiConnectionUDPServer.DEFAULT_REPEATED_WARNING_WINDOW_MILLIS` (10 seconds), and
  `MultiConnectionUDPServer.DISABLED_REPEATED_WARNING_WINDOW` (`0`) writes every warning in full.
- **The close.** Both `stop()` functions and `stopListening()` close the limit right after the socket, which writes every
  open count and ends the timer's thread. `shutDown()` and `close()` go through `stopListening()`.
- **The documents.** The KDoc, the protocol and architecture references, the README ("Repeated warnings") and the
  CHANGELOG describe the limit.

## Deviations

Each one names the section of the plan it departs from and, where there is one, the research finding behind that section.

### D1. The timer releases its thread after the task, not before it

*Plan: [`OneShotScheduler.kt`](plan.md#oneshotschedulerkt-new), and "Lock order" in
[Decisions that shape the code](plan.md#decisions-that-shape-the-code). Based on:
[what writes the count](research/README.md#what-writes-the-count).*

In the plan's code the last due task gives up the thread before it runs. While one count is stuck in a blocked log
target, each later window would then start another thread. As built, a task counts as unfinished until it has returned or
thrown, so later counts wait for the one thread.

The timer still holds no schedule lock while a task runs. It takes that lock after the task instead of before it, so a
due task can be waiting for the thread when `shutdown()` is called. That task still runs, after the running one, and
finds nothing to write, because `close()` has already taken every count. The KDoc of `OneShotSchedule.shutdown` and
`RepeatedWarningLimit`, and §8 of the architecture document, describe this order.

### D2. `close()` guards each count by itself

*Plan: [`RepeatedWarningLimit.kt`](plan.md#repeatedwarninglimitkt-new), [Failure handling](plan.md#failure-handling) and
[KDoc of the public classes](plan.md#kdoc-of-the-public-classes-stage-s3). Based on:
[what writes the count](research/README.md#what-writes-the-count).*

The plan's code stops at the first count whose write throws, loses the counts after it and throws, although "Failure
handling" says that `close` never does. As built, every other count is still written and `close()` returns.

A failed write is not reported to the caller. The `@return` of `stopListening()` therefore promises only that the listen
socket was released, where the plan's text also promised the written count. Those of `shutDown()` and of both `stop()`
functions say that a lost count is not reported.

### D3. The client's constructor test has a new name too

*Plan: [gating](plan.md#gating), which renames only the server's test. Based on:
[the constructor parameter](research/README.md#the-constructor-parameter).*

The test in `MultiConnectionUDPClientConstructorGatingTest` was named for four `JvmOverloads` arities and the internal
constructor. The new constructor makes that untrue, so the name now also lists the constructor with the window and the
synthetic one.

### D4. More tests than the plan lists

*Plan: [Test plan](plan.md#test-plan). Based on: [known gaps of the research](research/README.md#known-gaps), which say
that the edges between the limit and its timer need tests.*

These prove behaviour that the plan left untested:

- **gating:** `RepeatedWarningLimitGatingTest` is new. The three constructor tests also check that each supported form is
  public or protected.
- **deterministic:** `WarningKindTest` compares every phrase with its text.
- **component:** `RepeatedWarningLimitTest` adds a repeat that comes after the window's end but before its count, a count
  that is still not scheduled when its window ends or at `close()`, and a log target that throws.
  `HandshakeCoordinatorRepeatedWarningTest` adds two connections' engines on the coordinator's one limit, and the
  credential of a throwing `admit`.
- **integration:** `OneShotSchedulerTest` adds a task that blocks while others come due, a task that throws, and one that
  runs during `shutdown()`. `MultiConnectionUDPServerRepeatedWarningTest` adds the server's truncation warning.
- **nonfunctional:** `OneShotSchedulerNonFunctionalTest` is new. `RepeatedWarningLimitNonFunctionalTest` also closes the
  limit while its callers are still calling.

### D5. The client's test of a rejected window claims the rejection alone

*Plan: [gating](plan.md#gating), `RepeatedWarningWindowValidationGatingTest`. No research finding is behind it.*

A second rejected value shows that the first one bound nothing only where the port is fixed: the server's common port and
the listen port of `UDPSendReceiveServer`. The client's port is ephemeral, so its test would see the same rejection even
if a port had been bound. That none is follows from the code: the limit is built in the argument list of the constructor
call, before the socket.

### D6. The texts describe a constructor that takes the window, not an optional parameter

*Plan: [KDoc of the public classes](plan.md#kdoc-of-the-public-classes-stage-s3),
[`README.md`](plan.md#readmemd-stage-s4) and [`CHANGELOG.md`](plan.md#changelogmd-stage-s4). Based on:
[the constructor parameter](research/README.md#the-constructor-parameter).*

The plan's texts call the window an optional parameter with a default. No constructor has that default: one form requires
the window, and the others use 10 seconds. The KDoc of the parameter, the README and the CHANGELOG say so. In the same
texts:

- the README lists, for each class, what its limit covers;
- the client's KDoc speaks of incoming datagrams, where the plan's text has datagrams from the server endpoint, because
  the truncation warning is written before the source address is checked;
- the KDoc of both `stop()` functions, `stopListening()` and `shutDown()` also says that the timer's thread ends;
- §6 of the architecture document names the client's warnings for a dropped or truncated datagram, where the plan's text
  has each of the client's warnings.

### D7. Two reasons stand in the architecture document, not in the KDoc

*Plan: [`OneShotScheduler.kt`](plan.md#oneshotschedulerkt-new), [`RepeatedWarningLimit.kt`](plan.md#repeatedwarninglimitkt-new)
and [`docs/webtools-udp-architecture.md`](plan.md#docswebtools-udp-architecturemd-stage-s4). Based on:
[codebase facts](research/README.md#codebase-facts) and
[existing findings](research/README.md#existing-findings-this-research-builds-on).*

KDoc states what a declaration does. The component table in §2 of the architecture document says why `PeriodicSchedule`
does not serve as the timer, and why senders and the values in a message are not kept apart. Why `warn` is inline is a
line comment. Three more line comments explain a window that stays open past its end, when a count is scheduled again, and
why a failed schedule releases the thread.

### D8. The `@param` tags follow every section of the class KDoc

*Plan: [KDoc of the public classes](plan.md#kdoc-of-the-public-classes-stage-s3), which adds one tag and leaves the others
in place. No research finding is behind it.*

In `MultiConnectionUDPServer` and `UDPSendReceiveServer`, sections of the class KDoc came after the `@param` tags. Text
after a tag belongs to that tag, so those sections counted as the description of a parameter. All the tags now come last.

### D9. Every line reference that moved is updated

*Plan: [`docs/webtools-udp-protocol.md`](plan.md#docswebtools-udp-protocolmd-stage-s4), which names one reference, and
[`docs/webtools-udp-architecture.md`](plan.md#docswebtools-udp-architecturemd-stage-s4), which names two. No research
finding is behind it.*

The change moves other lines that these documents cite. All of the references follow the final sources.

### D10. Comments outside the plan are corrected too

*Plan: [Documentation impact](plan.md#documentation-impact), which lists the comments to change. No research finding is
behind it.*

These older comments did not match the code, left open which part they meant, or told how a choice was made instead of
what it protects. No code changes with them.

- **`MultiConnectionUDPServer`:** five places name the timer they mean (keepalive, probe or retransmit), and two say how
  long a delivered copy can be.
- **`MultiConnectionUDPClient`:** how long a delivered copy can be, and what the check of the probe interval protects.
- **`Connection`:** how long a delivered copy can be. A default interval that `startKeepAlive` does not have is gone.
- **`HandshakeCoordinator`:** how many roles the class has, what the note on #49 asks for, and what the check of the
  probe interval protects. A default that `idleTimeoutMillis` does not have is gone.
- **`HandshakeWireFormat`:** the parameter names of `IncompatibleProtocolException`, and what the pattern that cleans a
  refusal's reason does.
- **`ReliableChannelEngine`:** what the retransmit tick does, and what its two constants bound.
- **`CommonChannel` and `UDPSendReceiveServer`:** what the failed `Result` of a receive, and of a send, holds. The second
  also says that received text is trimmed.
- **`ReliableChannelEngineRetransmitSchedulingTest`:** which timer its header means.

## Measurements

The test counts of the module, before and after. "Before" is the count in
[#39's record](../39-client-origin-screening/final-implementation.md#3-measurements), whose code this change starts from.

| Set | Before | After | Failed | Skipped |
|---|---|---|---|---|
| gating | 84 | 91 | 0 | 0 |
| component | 245 | 271 | 0 | 0 |
| deterministic | 96 | 100 | 0 | 0 |
| integration | 115 | 133 | 0 | 0 |
| e2e | 34 | 34 | 0 | 0 |
| nonfunctional | 65 | 69 | 0 | 0 |
| **Total** | **639** | **698** | **0** | **0** |

- **Where:** on Windows, with one JDK.
- **On which sources:** gating, component and the API reference ran on the final ones. After the other four sets ran, only
  comments, documents and the version number changed.
- **Repeats:** the timing and contention tests also passed in five further runs.
- **API reference:** `./gradlew dokkaGeneratePublicationHtml` gave no warning.

What the limit and its timer did in those tests:

| Load | Result |
|---|---|
| 10,000 `0x90` frames to the client, 9,980 of them on an unsupported channel | 1 full warning, 9,979 counted |
| 10,000 `0xA0` and `0xA1` frames to the client on an unsupported channel | 1 full warning, 9,999 counted |
| one reserved tag from each of 200 source ports to the server | 1 full warning, 199 counted |
| 800,000 warnings of 4 kinds from 8 threads, with a 20 ms window | each written in full or counted, exactly once |
| 16,000 timer tasks from 8 threads | each ran exactly once, and no thread remained |

What was not tested is under [known gaps](consequences.md#6-known-gaps).

## Acceptance

All twelve [requirements](plan.md#requirements) are met. The numbers are the plan's.

1. **The limit covers 20 warning lines.** The component tests draw the coordinator's eight, the reliable engine's three
   and five of the client's. The truncation warning is drawn in all three receivers. The server's own warning is drawn on
   a live server, by an `admit` that throws.
2. **The first warning keeps its level, logger, text and details.** The tests check level and text. All 20 calls have the
   text and arguments of the calls they replace.
3. **Further ones are at DEBUG and counted.** They have the same text and arguments, a trailing exception included.
4. **One count at the window's end, whether or not another datagram arrives.** On a live server with a 500 ms window, the
   timer's thread writes the count with no further datagram and no `stop()`.
5. **After a quiet window the next warning is written in full.** Until then each window ends in one count.
6. **Closing writes what is open.** The tests show it for both `stop()` functions and for `stopListening()`, which
   `shutDown()` and `close()` call.
7. **No thread while nothing is held back.** A single warning starts none, nor does a disabled window, and the thread ends
   after the last count.
8. **Counts are per object and per kind, never per sender.** 200 source ports give one full warning, and the engines of
   two connections share the server's count.
9. **Handshake defects are counted apart.** Three malformed lines, each sent three times, give three full warnings, three
   counts and nine refusals. No line at any level carries the name or the credential.
10. **The setting.** The default is 10 seconds, `0` writes every warning in full on a live server, and all three classes
    reject a negative window before a port is bound (on the client, see
    [D5](#d5-the-clients-test-of-a-rejected-window-claims-the-rejection-alone)). The client and `UDPSendReceiveServer`
    accept the largest value, and the server builds the same limit.
11. **Every earlier constructor form stays.** The three constructor tests lock the full sets, the synthetic constructors
    that serve defaulted arguments included.
12. **Drops, replies, delivery, INFO lines and ERROR lines do not change.** The earlier automated tests pass. Apart from the
    constructor and flood tests, they change only by the limit they now hand over. No INFO or ERROR line changes in the sources.
    The client's drop of a reserved tag stays at DEBUG, with no count.
