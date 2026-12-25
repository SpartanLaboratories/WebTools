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
