# webtools-udp wire protocol

Applies to `webtools-udp` `2.x` as of `2.1.0` — wire protocol version `2`; §9
lists where an earlier release behaves differently. This is a
descriptive reference, not an RFC-2119 normative specification: it states
what the code does, including its as-built quirks, and marks tuning values
as informative where they are not part of the contract. Code
(`DatagramType`, `TransportWireFormat`, `ReliableWireFormat`) is authoritative
on any conflict with this document. The threads, locks and lifecycles behind
these bytes are in [webtools-udp-architecture.md](webtools-udp-architecture.md).

History (decision records, not current fact):
[design](plans/14-reliable-ordered-channel/architecture.md) ·
[Stage 1 plan](plans/14-reliable-ordered-channel/plan-framing-prefix.md) ·
[Stage 2 plan](plans/14-reliable-ordered-channel/plan-reliable-engine.md) ·
[Stage 3 plan](plans/14-reliable-ordered-channel/plan-reliable-channel-api.md) ·
[Stage 4 plan](plans/14-reliable-ordered-channel/plan-finalisation.md) ·
[Issue #34 probe-cadence fix](plans/34-probe-cadence/architecture.md).

## 1. Scope & audience

This document is the complete, self-contained wire reference for
`webtools-udp` `2.x`; a reader should never need the design doc or the
source to understand the wire. Code wins on any conflict with what is
written here.

## 2. Conventions, transport & size limits

All multi-byte integers are big-endian (`TransportWireFormat.kt:81-152`,
`ReliableWireFormat.kt:13-29`). Byte-layout tables use `Offset | Size |
Field | Type | Meaning`; there are no ASCII bit diagrams, because every
field in this protocol is byte-aligned.

"Contract" vs "informative" — contract values (tags, layouts, byte order,
the version token, the 250 ms probe floor, the 1024/8192 message cap) are
stated plainly; tuning values (window, RTO floor/cap, retransmit tick/cap)
carry an explicit *Informative* marker and live only in §7.

**Transport & addressing.** Plain UDP. The server binds one common port,
`9998` (`MultiConnectionUDPServer.COMMON_LISTEN_PORT`,
`MultiConnectionUDPServer.kt:634`), and serves every client on it. The
client uses exactly one socket for the handshake and the whole session
(`MultiConnectionUDPClient.kt:16-29,265-266`). That socket is unconnected,
so the client's listener checks every datagram's source against the server
endpoint before it reads the tag (`MultiConnectionUDPClient.kt:617-620`),
so a server must reply from the address and port the client sent to. The
one read it does not check is the reply `handshake()` waits for
([#110](https://github.com/SpartanLaboratories/WebTools/issues/110)). Every
server datagram is addressed to the client's **observed post-NAT source**
address and port, never to anything carried in a payload
(`CommonChannel.kt:73,91-93`) — which is what lets the session traverse NAT.

**Size limits.** One application message is one datagram — there is no
fragmentation at any layer of this protocol. The largest UDP payload over
IPv4 is 65507 bytes (`MultiConnectionUDPServer.MAX_UDP_PAYLOAD_BYTES`); every
receiver's buffer is `receiveBufferBytes`, 512..65507, default 65507, and a
larger datagram is delivered **truncated**. A datagram that fills a buffer
smaller than 65507 bytes draws a WARN, because it may have been truncated; one
that fits exactly loses nothing.
Keep datagrams under the ~1200-byte path MTU for real-network use
(documentation advice, not enforced). Framing overhead on application data:
2 bytes for unreliable (`0x90` + channel), 10 bytes for reliable (`0xA0`
header). Control datagrams are small and fixed-size: a keepalive is 1 byte,
a probe 9, a standalone ack 8.

## 3. Handshake

Plain UTF-8 text, unframed.

A client sends `Iam <name>` or `Iam <name> <credential>`, tokens separated
by a single space, to the server's common port from the socket it will use
for the session. `name` must be non-empty and whitespace-free; `credential`
is optional, whitespace-free, opaque to the library, and travels in
cleartext (`HandshakeWireFormat.kt:14-25,78-92`). The server enforces only
the non-empty part (see the malformed-line rule below).

The server trims the datagram text (`CommonChannel.kt:80`), splits it once on a
single U+0020 (`HandshakeCoordinator.kt:260`), and parses the tokens
(`HandshakeProtocol.kt:81-101`). A line whose first token is exactly `Iam` is a
handshake line; any other unframed datagram (`Iam<TAB>bob` included) is not, and is
dropped with a WARN ("sender may be pre-2.0") and no reply. `name = tokens[1]`;
`credential = tokens[2]`, or `""` when that slot is absent; any token past the
credential slot is ignored at DEBUG, empty ones included, so `Iam bob tok  x`
registers `bob` with credential `tok` (`HandshakeCoordinator.kt:304-305`).

**Malformed lines.** Because the split is on a single space, consecutive spaces
produce empty tokens. An `Iam` line is **malformed** when:

- the name slot is missing (a bare `Iam`);
- the name slot is empty (`Iam  x`); or
- the credential slot is present but empty (`Iam bob  tok`).

An absent credential (`Iam bob`) is not malformed. The server answers every
malformed line `REFUSED malformed` — one fixed text for all three shapes —
whatever the state of the sender's origin
(`HandshakeCoordinator.kt:332-339`; the reply bytes are built once at
`HandshakeProtocol.kt:46-49`). A malformed line never reaches `admit`,
never supersedes a same-name registration, registers nothing, and fires no
`onClientConnect`. Which slot was defective is written to the server log only, at
WARN, together with the origin and whether it holds a registration; the line and
its tokens are never logged.

The reason `malformed` is **informative, not contract**: a client treats any
`REFUSED` as a refusal and must not branch on the text, and an application's
`admit` may return the same text, so the text alone does not show which layer
refused.

*From an origin that already holds a registration,* the registration is not torn
down, superseded or re-screened, and no `onClientDisconnect` fires — but the reply
still goes out. Like every inbound datagram from a registered origin, the line also
refreshes that registration's liveness stamp and clears its idle-timeout latch when
idle detection is on (§5, `0x80` KEEPALIVE). A peer that is mid-session can
therefore receive an unframed
`REFUSED malformed`: the library client's session listener drops it with a WARN
(`MultiConnectionUDPClient.kt:696-706`), and a third-party client may read it as a
disconnect while the server keeps it registered. A genuine retransmit repeats the
registering line byte for byte, so it is well-formed and still gets `REGISTERED 2`.

**Known gap ([#53](https://github.com/SpartanLaboratories/WebTools/issues/53)).**
Only the single-space split is checked. Whitespace other than U+0020 *inside* a
name or credential — a tab, CR/LF, a no-break space — is not rejected, so such a
name still registers. Client-side validation of the same tokens is
[#52](https://github.com/SpartanLaboratories/WebTools/issues/52).

Accepted reply: `REGISTERED 2` (`HandshakeWireFormat.kt:98`).
`registeredProtocolVersion` (`:110-118`) is strict: a bare `REGISTERED` → `1`;
exactly one canonical decimal token → that number; `02`, `2 3`, `x`, or a
trailing space → `null`. `isRegistered` holds only when that version is `2`.

Refusal: `REFUSED <reason>`, or a bare `REFUSED`; the reason is trimmed and
control/whitespace runs collapsed to one space (`HandshakeWireFormat.kt:136-141`).
It is sent when `admit` returns `Refused`, and for a malformed line (reason
`malformed`, above).

**Replies to unverified origins.** The server answers a datagram before it can
know that the sender's source address is genuine, and UDP does not authenticate
source addresses, so a forged source makes the server send its reply to a third
party. A source address that holds no registration can draw three replies:
`REGISTERED 2` (12 bytes) to any well-formed `Iam <name>`, which also registers it;
`REFUSED <reason>` when `admit` refuses, of a length the application chooses; and
`REFUSED malformed` (17 bytes) to a malformed line, which registers nothing. A
source address that does hold a registration can draw two handshake replies:
`REGISTERED 2` to a well-formed `Iam`, and `REFUSED malformed` to a malformed one —
so a forged source that knows a registered client's `ip:port` can make the server
send that client unframed 17-byte datagrams, one per trigger datagram, at a rate the
sender chooses. Each handshake trigger draws at most one reply. Outside the
handshake, a registered source address also draws the transport's own replies: a
9-byte `0x82` for each valid `0x81` (§5), and at most one standalone 8-byte `0xA1` per
retransmit tick after an inbound `0xA0` (§6). In UDP payload bytes the
smallest well-formed trigger (`Iam a`, 5 bytes) draws 12, a ratio of 2.4; the
smallest malformed trigger (a bare `Iam`, 3 bytes) draws 17, a ratio of 5.7, and
`Iam  x` (6 bytes) a ratio of 2.8; with 28 bytes of IPv4 and UDP headers counted
in both directions the ratios are 1.2 and 1.45. The server performs no
address-validation exchange and no reply rate limiting
([#57](https://github.com/SpartanLaboratories/WebTools/issues/57)), so a deployment
reachable from untrusted networks should rate-limit unregistered sources at the
network edge.

Server handshake handling (`HandshakeCoordinator.kt:292-417`): a malformed
`Iam` is refused as above, from any origin; a well-formed `Iam` from an
already-registered origin gets `REGISTERED 2` again with no `admit` and no
re-screening (the lookup is by origin, whatever name the line carries:
[#56](https://github.com/SpartanLaboratories/WebTools/issues/56)); a
well-formed `Iam` from a new origin runs `admit` inline first — `Refused` replies
`REFUSED <reason>` and registers nothing; `Admitted` supersedes any
same-name registration under another origin (cancelling its schedules,
closing its engine, firing `onClientDisconnect(SUPERSEDED)`, `terminate()`ing
it), then registers the new origin, replies `REGISTERED 2`, and fires
`onClientConnect` inline.

Client `handshake()` is one-shot and blocking, default timeout 4000 ms
(`MultiConnectionUDPClient.kt:923`), no built-in retry. `REFUSED` →
`HandshakeRefusedException`; `REGISTERED 2` → success; bare `REGISTERED`, or
`REGISTERED n` with `n != 2` → `IncompatibleProtocolException(remoteVersion, localVersion=2)`;
anything else → `IllegalStateException`.
A malformed line reaches the client as an ordinary `REFUSED`
(`HandshakeRefusedException`, `reason == "malformed"`). A library client sends one
whenever the line `handshake(name, credential = …)` builds has an empty name or
credential slot once the server trims it and splits it on single U+0020: for example
`handshake("")` (`Iam `, trimmed to a bare `Iam`), `handshake(" x")` (`Iam  x`),
`handshake("a  b")` (`Iam a  b`), and `handshake("bob ", credential = "tok")` or
`handshake("bob", credential = " tok")` (both `Iam bob  tok`). Not every input with a
space is malformed: `handshake("bob", credential = " ")` trims to the valid `Iam bob`,
and `handshake("a b")` is the valid `Iam a b` (name `a`, credential `b`). Client-side
validation ([#52](https://github.com/SpartanLaboratories/WebTools/issues/52)) will
reject such input locally.

## 4. Tag catalogue (byte 0)

| Byte 0        | Entry           | Plane    |
|---------------|-----------------|----------|
| `0x00`–`0x7F` | *(none)*        | handshake text only — not a valid post-handshake tag |
| `0x80`        | `KEEPALIVE`     | control  |
| `0x81`        | `PROBE_PING`    | control  |
| `0x82`        | `PROBE_PONG`    | control  |
| `0x83`–`0x8F` | *reserved*      | control — future transport control (MTU probe, graceful close, …) |
| `0x90`        | `UNRELIABLE`    | app data |
| `0x91`–`0x9F` | *reserved*      | app data — future unreliable variants (unreliable-sequenced, newest-wins) |
| `0xA0`        | `RELIABLE_DATA` | app data |
| `0xA1`        | `RELIABLE_ACK`  | app data |
| `0xA2`–`0xAF` | *reserved*      | app data — reliable-channel control (SACK ranges, window updates, channel open/close) |
| `0xB0`–`0xFF` | *reserved*      | unallocated |

Source: `DatagramType.kt:9-27`. Every live tag is `>= 0x80`, so it cannot
collide with the ASCII first byte of `Iam` (`0x49`) or
`REGISTERED`/`REFUSED` (`0x52`).

## 5. Per-datagram sections

### `0x80` KEEPALIVE

| Offset | Size | Field | Type | Meaning |
|---|---|---|---|---|
| 0 | 1 | tag | u8 | `0x80` |

No body. Either side may send it — the client's is authoritative for NAT
purposes; a server → client keepalive refreshes only cone NATs. Idle-aware:
sent once output has been idle for at least the interval (default 20 000 ms),
polled at a quarter of the interval clamped to 250–5000 ms (`KeepAlive.kt:10-44`)
— so it can fire up to one poll late. The receiver drops it at TRACE. With
idle detection on, **any** inbound datagram from a registered origin stamps
its liveness before classification (`HandshakeCoordinator.kt:169-177`).

### `0x81` PROBE_PING / `0x82` PROBE_PONG

| Offset | Size | Field | Type | Meaning |
|---|---|---|---|---|
| 0 | 1 | tag | u8 | `0x81` (ping) or `0x82` (pong) |
| 1 | 8 | seq | u64 (big-endian) | the prober's sequence number; a `0x82` echoes the `0x81`'s value verbatim |

9 bytes total, either direction. Opt-in; runs at an **exact** cadence
(`scheduleTick`, since Issue #34) — `intervalMillis` must be `>=
TransportWireFormat.MIN_PROBE_INTERVAL_MILLIS` (250 ms; a lower value is
**rejected** with `IllegalArgumentException`, not clamped); default 1000 ms.
Each side answers a valid `0x81` only from its peer of record: the server
from a registered origin, the client from `serverEndpoint`. A `0x81` from any
other source is dropped at DEBUG with no reply
(`HandshakeCoordinator.kt:186-200`; `MultiConnectionUDPClient.kt:617-620`),
and a `0x82` from any other source completes no probe. RTT estimator constants (informative tuning, §7): loss horizon 3
intervals (`Rtt.LOSS_HORIZON_INTERVALS`); EWMA α = 1/8, β = 1/4 (`Rtt.kt:11-18`).

### `0x90` UNRELIABLE

| Offset | Size | Field | Type | Meaning |
|---|---|---|---|---|
| 0 | 1 | tag | u8 | `0x90` |
| 1 | 1 | channel | u8 | always `0x00` in `2.x`; any other value is dropped — see "Channel byte" below |
| 2 | variable (>= 0) | payload | bytes | application payload, verbatim |

Minimum size 2 (an empty payload is allowed). Malformed (< 2 bytes): WARN,
dropped, on both sides. The payload goes to the bytes handler verbatim, or
the text handler UTF-8-decoded and `.trim()`ed
(`HandshakeCoordinator.kt:209-218,429-464`; `MultiConnectionUDPClient.kt:638-664`).
Server: from an unregistered origin → DEBUG, dropped
(`HandshakeCoordinator.kt:430-431`). Client: from a source other than
`serverEndpoint` → DEBUG, dropped.

### `0xA0` RELIABLE_DATA

| Offset | Size | Field | Type | Meaning |
|---|---|---|---|---|
| 0 | 1 | tag | u8 | `0xA0` |
| 1 | 1 | channel | u8 | always `0x00` in `2.x`; any other value is dropped — see "Channel byte" below |
| 2 | 2 | seq | u16 (big-endian) | this datagram's sequence number (RFC 1982 serial arithmetic) |
| 4 | 2 | ack | u16 (big-endian) | the highest sequence received **at all** from the peer — gaps allowed, never "highest in-order" |
| 6 | 4 | ackBits | u32 (big-endian) | bit *n* set ⇒ `ack − n − 1` was also received (delivered or buffered) |
| 10 | variable (>= 0) | payload | bytes | one application message |

Minimum size 10. Malformed (< 10 bytes): engine WARN, dropped; **never
throws** (`ReliableChannelEngine.kt:104-113`). Ack processing runs **before**
delivery on every inbound `0xA0` (`:119-121`). Every well-formed inbound `0xA0`
sets `ackPending`, including duplicates and out-of-window ones. Server: from
an unregistered origin → DEBUG, dropped, **no engine created**
(`HandshakeCoordinator.kt:220-225`).

### `0xA1` RELIABLE_ACK

| Offset | Size | Field | Type | Meaning |
|---|---|---|---|---|
| 0 | 1 | tag | u8 | `0xA1` |
| 1 | 1 | channel | u8 | always `0x00` in `2.x`; any other value is dropped — see "Channel byte" below |
| 2 | 2 | ack | u16 (big-endian) | the highest sequence received **at all** from the peer — gaps allowed |
| 4 | 4 | ackBits | u32 (big-endian) | bit *n* set ⇒ `ack − n − 1` was also received |

**Exactly** 8 bytes, no payload. Malformed (!= 8 bytes): engine WARN, dropped.
Sent on a retransmit tick only if nothing was due for retransmit, `ackPending`
is set, and the pair is not the sentinel `(0xFFFF, 0)` (before anything has
been received) (`ReliableChannelEngine.kt:161-175`).

### Channel byte

The channel byte (byte 1 of every `0x90`, `0xA0` and `0xA1` datagram) is
always `0x00` in `2.x`; wire protocol 2 has one unreliable and one reliable
channel. A receiver drops any such datagram whose channel byte is not `0x00`
and logs it at WARN; the log line names the channel byte and the datagram's
origin. It takes no other action: nothing is delivered, no acknowledgement
in it is processed, and no reliable channel is created for it.

Both receivers screen a datagram's origin (the server's probe and data
branches against the registrations, every client branch against
`serverEndpoint`), and the channel check comes after that screening, so a
datagram from an unknown source is still dropped at DEBUG whatever its
channel byte.

A future multi-channel feature must not send a non-zero channel to a peer
that has not signalled support for it — a `2.x` peer without it drops that
traffic.

Senders always emit `0x00` (`TransportWireFormat.DEFAULT_UNRELIABLE_CHANNEL`,
`ReliableWireFormat.DEFAULT_RELIABLE_CHANNEL`).

## 6. Reliable-channel behaviour

**Contract.** Sequence numbers are per direction, 16-bit, RFC 1982 serial
arithmetic, first seq `0`; the ack/ackBits semantics above (repeated once
more here for a reader who jumped straight to this section: **highest
sequence received at all, gaps allowed** — never "highest in-order");
piggybacked acks on every `0xA0`; a standalone `0xA1` per the rule above;
oversize send fails before the engine ever sequences, buffers, or transmits,
with `ReliableMessageTooLargeException` (`reliableMaxMessageBytes`, default
1024, max 8192, validated `1..8192` in both constructors); a full window
fails immediately with `ReliableWindowFullException(inFlight)`, no absorb
queue; receive-side `seq == cursor` delivers and drains buffered successors,
ahead-within-window buffers, beyond-window drops (sender retransmits),
duplicate drops (still re-acked); teardown (`terminate()`, a supersede,
`stop()` on either side) closes the engine and discards every in-flight or
buffered message; a client reliable send after `stop()` →
`IllegalStateException("client stopped")` (`MultiConnectionUDPClient.kt:569`);
a server reliable send to an unregistered peer → `IllegalStateException`
(`HandshakeCoordinator.kt:613-614`); idle `TIMEOUT` only notifies, the
engine stays intact; retransmits never refresh the peer's inbound liveness.
There is no disconnect datagram in wire protocol 2: teardown on one side
sends the peer nothing, and un-acked reliable data is simply discarded.

**Retransmission and timing (mechanism; the numbers themselves are §7's
informative values — referenced here, not restated as contract):**

- The first transmission of an accepted message happens immediately, inside
  the `send` call. A send that fails at the socket is not reported to the
  caller — the message is already buffered and the next retransmit tick
  retries it (`ReliableChannelEngine.kt:74-87`).
- An acknowledgement removes a buffered message when `ack` equals its seq
  exactly, or when bit *n* of `ackBits` is set for seq `ack − n − 1`
  (`ReliableRetransmitBuffer.kt:73-101`).
- A message is due for retransmission once its own retransmission timeout
  (RTO) has elapsed since it was last sent; each retransmission doubles that
  message's own RTO, up to the RTO cap. A retransmit tick resends at most a
  fixed number of due messages; if nothing is due and an inbound `0xA0` has
  arrived since this side last acked, the tick sends one standalone `0xA1`
  instead; otherwise an idle channel sends nothing at all
  (`ReliableRetransmitBuffer.kt:103-136`, `ReliableChannelEngine.kt:161-175`).
- The RTO follows RFC 6298: a per-connection estimator (independent of the
  link-quality probe's) seeds SRTT = the first sample and RTTVAR = half of
  it, then applies the α = 1/8, β = 1/4 EWMA; RTO = SRTT + 4·RTTVAR, clamped
  to [floor, cap], with **no** clock-granularity term; before the first
  sample the RTO is the floor. Karn's algorithm applies: a message that was
  retransmitted yields no RTT sample when acked
  (`ReliableRtoEstimator.kt:39-59`, `Rtt.kt`).
- Delivered payloads reach the reliable handler in order, on the side's
  dispatch thread: bytes verbatim via `actuateBytes`, or UTF-8-decoded and
  `.trim()`ed via `actuate` (`UdpChannel.kt:41-52`). With no reliable handler
  bound, delivered payloads are dropped at DEBUG — but they are still acked.
- Either side's engine exists only once that side's reliable channel is in
  use — see the Lifecycles section of
  [webtools-udp-architecture.md](webtools-udp-architecture.md) for the exact
  creation rules rather than restating them here. It is also created on an
  inbound reliable datagram on channel `0x00`, so a peer that never opened
  the channel still acknowledges. A non-zero-channel frame never creates one;
  it is dropped first (see "Channel byte").

## 7. Tuning values (informative, not contract)

| Value | Default | Why informative |
|---|---|---|
| In-flight / reorder window | 256 | shared bound between send and receive sides; a maintainer may retune without a major |
| RTO floor | 200 ms | internal estimator parameter |
| RTO cap | 5000 ms | internal estimator parameter |
| Retransmit tick | 50 ms | internal scheduling cadence |
| Max retransmits per tick | 32 | internal scheduling cadence |
| Keepalive poll clamp | 250–5000 ms | internal scheduling cadence |
| Probe loss horizon | 3 probe intervals | estimator internals |
| RTT EWMA constants | α = 1/8, β = 1/4 | estimator internals |

**Not tuning, but not wire contract either:** the default keepalive interval
(20 000 ms, `TransportWireFormat.DEFAULT_KEEPALIVE_INTERVAL_MILLIS`) and
default probe interval (1000 ms,
`TransportWireFormat.DEFAULT_PROBE_INTERVAL_MILLIS`) are public API
constants, governed by the README's API-stability note like any other
public member. On the wire, a peer may send keepalives and probes at any
cadence it chooses.

**Contract**, restated so a reader does not have to cross-reference: the tag
values, the wire layouts and byte order above, `FRAMED_PROTOCOL_VERSION = 2`,
`TransportWireFormat.MIN_PROBE_INTERVAL_MILLIS = 250`,
`UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES = 1024`, and
`UdpChannel.MAX_RELIABLE_MESSAGE_BYTES = 8192`.

## 8. Malformed / unexpected input

| Condition | Server | Client |
|---|---|---|
| Reserved tag (`0x83`–`0x8F`, `0x91`–`0x9F`, `0xA2`–`0xAF`, `0xB0`–`0xFF`) | WARN, dropped | DEBUG, dropped |
| Byte 0 `< 0x80` and the first space-separated token is not exactly `Iam` (`Iam<TAB>bob` included) | WARN ("sender may be pre-2.0"), dropped, no reply | WARN, dropped |
| `Iam` with a missing name (a bare `Iam`), an empty name slot, or a present-but-empty credential slot, from any origin | WARN (origin, defect label, whether the origin is registered — never the line), nothing registered, no `admit`, no `onClientConnect`; reply `REFUSED malformed` (informative text, not contract) | *(the client never receives `Iam`)*; a handshaking client sees the reply as `HandshakeRefusedException` with `reason == "malformed"` |
| The same malformed `Iam` from an origin that already holds a registration | as above; the registration is not torn down, superseded or re-screened (like any inbound datagram, the line refreshes its liveness stamp when idle detection is on, §5) | a library client's session listener drops the unframed `REFUSED malformed` with a WARN (`MultiConnectionUDPClient.kt:696-706`); a third-party client may read it as a disconnect |
| `Iam` with a name and, optionally, a non-empty credential, followed by any further tokens (empty ones included) | extra tokens ignored at DEBUG; accepted (a registered origin gets `REGISTERED 2` again, whatever name the line carries: [#56](https://github.com/SpartanLaboratories/WebTools/issues/56)) | *(not applicable)* |
| `0x81` malformed (not exactly 9 bytes) | WARN, dropped | WARN, dropped |
| `0x82` malformed | silently ignored | silently ignored |
| `0x90` malformed (< 2 bytes) | WARN, dropped | WARN, dropped |
| `0xA0` malformed (< 10 bytes) | engine WARN, dropped; never throws | engine WARN, dropped; never throws |
| `0xA1` malformed (`!= 8` bytes) | engine WARN, dropped | engine WARN, dropped |
| `0x90` from an unregistered origin | DEBUG, dropped | from a source other than `serverEndpoint`: DEBUG, dropped |
| `0xA0`/`0xA1` from an unregistered origin | DEBUG, dropped, no engine created | from a source other than `serverEndpoint`: DEBUG, dropped, no engine created |
| `0x90`/`0xA0`/`0xA1` whose channel byte is not `0x00` | after origin screening: WARN, dropped; no delivery, no ack processing, no engine created | after the `serverEndpoint` check: WARN, dropped; no delivery, no ack processing, no engine created |
| Datagram from an origin other than the peer of record | *(server addresses per-registration; not applicable)* | every datagram, of any tag, is checked first: from a source other than `serverEndpoint` it is dropped at DEBUG, and nothing is delivered, answered, completed or created for it; the one exception is the reply `handshake()` waits for, which takes the first datagram to arrive |
| Datagram larger than the configured receive buffer | delivered truncated, WARN | from `serverEndpoint`: delivered truncated, WARN; from any other source: the truncation WARN, then dropped at DEBUG |

**How often a WARN is written.** A server or client writes the first warning of a
kind in full. Further ones of that kind inside its window
(`repeatedWarningWindowMillis`, 10 seconds by default; `0` writes every one) are
written at DEBUG, and one WARN then gives their count. After a window in which
nothing was held back, the next one is written in full again. This applies
wherever this document says a datagram is logged at WARN, the truncation warning
included. It is the library's own logging, not part of the wire contract.

Which drop wins when a datagram is **both truncated and on a non-zero
channel**:
- **`0x90`:** the length check comes first. A `0x90` under 2 bytes has no
  channel byte, so it is a malformed drop.
- **`0xA0`/`0xA1`:** the channel check comes first. It reads byte 1 on its
  own, so a truncated frame with a non-zero byte 1 gets the channel WARN and
  never reaches the engine. Only a truncated frame on channel `0x00` (or one
  too short to have a byte 1) gets the engine's malformed WARN.

## 9. Versioning & cross-version behaviour

| Client | Server | Outcome |
|---|---|---|
| `2.0` | `2.0` | success |
| `2.0` | `1.x` | client `handshake()` fails with `IncompatibleProtocolException(remoteVersion=1, localVersion=2)` |
| `1.x` | `2.0` | client fails with `IllegalStateException`, but **the server has already registered it and fired `onClientConnect`** — that transient registration is removed only by idle detection, a supersede, or `terminate()` |
| any | before `2.0.0a` (every `1.x`, and `2.0.0`) | a malformed `Iam` is not refused: `Iam  x` registers the name `""`, `Iam bob  tok` registers `bob` with credential `""` (the token after the empty slot is ignored), and a bare `Iam` gets no reply, so the client's `handshake()` times out. `REFUSED malformed` comes from `2.0.0a` on (§3) |
| `2.0.0` to `2.0.1` | any | only the `0xA0`/`0xA1` branch screens the source; a `0x81` from any source is answered, an `0x82` completes a probe, a `0x90` is delivered, and an unframed datagram draws a WARN (§5, §8) |

Source: `HandshakeWireFormat.kt:32-36` (rows 1-3), `:41-44` (row 4).

`REGISTERED 2` names wire protocol version `2`, which every `2.x` release
speaks. Changing the layout or meaning of any existing datagram is a new
wire-protocol version, and so a new library major. A later `2.x` minor may
allocate a new datagram type from a reserved range (see *Reserved ranges &
extension rules*); an older `2.x` peer drops that datagram (see *Malformed /
unexpected input*), so a feature built on a new type works only when both
ends support it.

## 10. Reserved ranges & extension rules

Reserved bands: `0x83`–`0x8F` (future transport control), `0x91`–`0x9F`
(future unreliable variants), `0xA2`–`0xAF` (future reliable-channel
control), `0xB0`–`0xFF` (unallocated). A receiver never dispatches a
reserved tag (see *Malformed / unexpected input*). Allocating a reserved tag
changes the wire protocol, and this document is updated in the same change
that allocates it.

## 11. Glossary

- **Datagram-type tag** — byte 0 of every post-handshake datagram; selects
  which codec and handling path applies (§4).
- **Reliable channel** — the acked, retransmitted, in-order delivery plane
  carried by `0xA0`/`0xA1`.
- **In-flight window** — the sender-side bound on unacked messages; full
  means backpressure, not congestion control.
- **Reorder buffer** — the receiver-side bound holding out-of-order messages
  ahead of the delivery cursor, within the window.
- **RTO** — retransmission timeout; how long the sender waits before
  resending an unacked message.
- **Karn's algorithm** — a retransmitted message contributes no RTT sample,
  so the RTO estimator is not skewed by ambiguous round trips.
- **Piggybacked ack** — the `(ack, ackBits)` pair carried on every outbound
  `0xA0`, free on any two-way traffic.
- **Standalone ack** — an `0xA1` sent purely to acknowledge, when there is
  nothing else to send.
- **Sentinel ack pair** — `(0xFFFF, 0)`, meaning "nothing received yet";
  never sent as a standalone ack.
- **Supersede** — a fresh `Iam` under an already-registered name from a
  different origin, replacing the old registration and resetting its
  reliable channel.
- **Idle sweep** — the periodic check (opt-in) that reports a connection
  with no recent inbound datagram via `onClientDisconnect(TIMEOUT)`.
