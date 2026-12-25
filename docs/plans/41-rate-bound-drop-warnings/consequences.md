# `webtools-udp`: a limit on repeated warnings (consequences)

- **Covers:** [`SpartanLaboratories/WebTools#41`](https://github.com/SpartanLaboratories/WebTools/issues/41), "webtools-udp: rate-bound the per-datagram-drop WARN logs on server and client".
- **What this covers:** what the published module, this repository and the neighbouring issues gain or lose with the change, and what it leaves behind. The file-level detail is in [`plan.md`](plan.md).
- **Baseline:** `master` at `bf50b40`; branch `feat/issue-41-rate-bound-drop-warnings`.
- **Status:** built at the code-landing commit `1e86e9b`. The as-built record, with its deviations, measurements and acceptance, is [`final-implementation.md`](final-implementation.md).

## 1. Published artifacts

| Artifact | What changes |
|---|---|
| `webtools-udp` | `MultiConnectionUDPServer`, `MultiConnectionUDPClient` and `UDPSendReceiveServer` each gain one constructor, which takes `repeatedWarningWindowMillis`. `MultiConnectionUDPServer` gains two constants. All of it is Stable Core. No earlier constructor form goes, nothing changes on the wire, and there is no new dependency. The version goes from `2.0.1a` to `2.1.0`. |
| Every other module | Nothing. None depends on `webtools-udp`. |

What a consumer sees without changing any code:

- **Fewer WARN lines.** A warning that goes through the limit is written in full once, then as at most one count per 10 seconds. Anything that counts these lines, or alerts on their number, sees fewer.
- **Repeated details only at DEBUG.** The sender and values of a held-back warning are not in a log that starts at INFO or WARN.
- **One more thread, for a while.** `mcups-warnings`, `mcupc-warnings` or `udpsrs-warnings` exists only while a count is open.
- **The same calls.** Compiled callers link and existing sources compile. A window of `0` brings back one WARN per datagram.

## 2. Blast radius in this repository

| Area | What changes |
|---|---|
| Main sources | 3 new files and 7 changed ones. 5 more change in comments only: `Connection.kt`, `DatagramType.kt`, `HandshakeWireFormat.kt`, `ReliableWireFormat.kt`, `TransportWireFormat.kt`. |
| Existing tests | 48 constructions in 20 files take the new argument, because the internal constructors have no default for it. Two gating tests lock the new constructor sets. Two flood tests now expect one full warning and a count. Three integration classes gain a truncation test. One manual acceptance step expects counts. |
| New tests | 13 classes and 2 support files. |
| Documents | The protocol and architecture references, the README and the CHANGELOG. |
| Boards | The module's board (`docs/dashboards/webtools-udp/`) names the level of each drop and lists the threads. It is generated from the code. |

## 3. Adoption

| Log lines | Verdict | Why |
|---|---|---|
| The 20 warnings of the plan's [requirement 1](plan.md#requirements) | Through the limit | Until now whoever sent the datagrams set the pace of the log. |
| A throwing application handler (`HandshakeCoordinator.kt:433`, `:437`, `:486`; `MultiConnectionUDPClient.kt:468`; `UDPSendReceiveServer.kt:145`) | Unchanged | Each reports a fault in the application's own handler, with its exception. |
| The client's failed receive (`MultiConnectionUDPClient.kt:662`) | Unchanged | It reports the socket, not a datagram. |
| The client's drop of a reserved tag | Unchanged | It is already at DEBUG. |
| Failed scheduled sends and retransmits, failed ticks | Unchanged | The module's own timers and the application's sends set their pace. |
| Warnings of set-up and teardown | Unchanged | At most a few per connection or object. |
| INFO and ERROR lines | Unchanged | They are not warnings. The INFO lines a sender can repeat are a [follow-up](#7-follow-ups). |

- `PeriodicScheduler` keeps its uses (keepalive, probe, retransmit). `OneShotScheduler` stands beside it and replaces none of them.
- `captureLogsOf` and most of its users stay as they are. New tests that read another thread's lines, and the two flood tests, use the new `collectLogsOf`.

## 4. Sibling units

None: the issue has no parent and no sub-issues.

## 5. Neighbouring issues

- **#40 (closed):** this change closes the follow-up it left, to bound drop logging on the receive paths ([architecture, section 11.1](../40-channel-byte-guard/architecture.md#111-follow-up-candidates-not-blocking-40)).
- **#38 (closed):** its warning for a malformed handshake is covered, as [its follow-ups](../38-handshake-empty-name/impact.md#6-follow-ups) expected. Each defect is counted by itself. No line carries the received line, its tokens, the name or the credential.
- **#48 (open), the order of steps in `stop()`:** the limit is closed after the listener has been joined and the socket closed, so it fits either order of those two.
- **#50 (open), a portable protocol core:** `ReliableChannelEngine` now also needs the limit, which uses slf4j, a JVM lock and a thread. Moving the engine to common code has to cover that too.
- **#53 (open), more handshake checks:** a new `HandshakeDefect` needs only its label, and is then counted by itself.
- **#54 (open), a throwing `onClientConnect`:** a warning its fix adds can go through the limit as a new kind.
- **#57 (open), limiting handshake replies:** untouched. Every reply is still sent.
- **#104 (open), an ABI dump:** a dump taken after this change holds the new constructor forms and the two constants.
- **#106 (open), kotlin-logging:** the move also has to change `RepeatedWarningLimit`, which takes an slf4j `Logger` and a format string, and the calls to it.
- **#111 (open), the unsynchronised log list:** the new `LogCollector` is thread-safe and could take that list's place. `captureLogsOf` itself does not change.

## 6. Known gaps

- **The full warning and the count are per object and per kind, never per sender.** All the clients of a server share them. A second sender of the same kind inside the window only raises the number, and who it was is at DEBUG. Anything that counts WARN lines sees fewer of them and cannot tell the senders apart. A window of `0` brings every line back.
- **No flood on a real network was tried.** The flood tests run on loopback. The manual acceptance test, one step of which checks the counts between real machines, was not run on this build.
- **One system and one JDK.** The module's tests ran on Windows with one JDK. The repository's CI builds the API reference and runs no tests ([#58](https://github.com/SpartanLaboratories/WebTools/issues/58)).
- **The build was not run against slf4j 1.7.** Its compiled classes call only methods that 1.7 also has, and the design was tried on 1.7.36 before the build ([plan](plan.md#current-state)). A consumer that resolves 1.7 should therefore be unaffected, but no run of the built module shows it.
- **A machine that sleeps was not tried.** A count may then be written later by the time slept. Nothing is lost.

The limits of the design itself, such as DEBUG lines staying one per datagram, are the plan's [risks](plan.md#risks-and-edge-cases).

## 7. Follow-ups

Open, from the [plan](plan.md#sequencing-and-follow-ups):

- **INFO lines that a sender can also repeat:** [#130](https://github.com/SpartanLaboratories/WebTools/issues/130), "webtools-udp: bound the per-handshake INFO logs on the server". The server writes one for each handshake from a registered origin, for each refused one, and for each one from a new address.

The plan's other follow-up, #106, is under [section 5](#5-neighbouring-issues).

## 8. The plan's assumptions

| [Assumption](plan.md#assumptions) | Outcome |
|---|---|
| `System.nanoTime()` keeps counting while the machine sleeps. | **Not tested**, so neither confirmed nor refuted. It stays a [known gap](#6-known-gaps). |
| Loopback delivers every datagram of the flood tests. | **Held** in the tests on Windows with one JDK: every datagram of both client floods was written in full or counted. No other system was tried. |
