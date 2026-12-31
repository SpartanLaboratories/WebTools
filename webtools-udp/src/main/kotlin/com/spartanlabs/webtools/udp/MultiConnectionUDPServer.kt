package com.spartanlabs.webtools.udp

import org.slf4j.LoggerFactory
import java.net.InetSocketAddress
import java.net.SocketException
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledExecutorService
import java.util.concurrent.TimeUnit

/**
 * A UDP server that multiplexes **all** traffic for any number of clients over a
 * single well-known "common" socket ([COMMON_LISTEN_PORT]).
 *
 * A client registers by sending `Iam <name>` (optionally `Iam <name> <credential>`
 * with an opaque trailing token) to the common port from a socket it keeps open.
 * The handshake stays plain UTF-8 text. The server itself refuses a **malformed**
 * `Iam` - a missing or empty name, or a credential slot that is present but empty
 * (`Iam  x`, `Iam bob  tok`) - with `REFUSED malformed`, whatever the state of its
 * origin and without consulting [admit]. It screens every other new handshake
 * through [admit] and either replies - from that same socket, addressed straight
 * back to the datagram's source address and port - `REGISTERED 2` (the accepted
 * verb plus [TransportWireFormat.FRAMED_PROTOCOL_VERSION], the framed-transport
 * wire major), or refuses it with `REFUSED <reason>` (registering nothing, firing
 * no [onClientConnect]). A cross-major peer fails its `handshake()` cleanly on the
 * version token; both ends must be on `webtools-udp` `2.0.0`+.
 * From then on every datagram in either direction is **framed** - it leads with a
 * 1-byte [DatagramType] tag ([TransportWireFormat]): `0x80` keepalive, `0x81`/
 * `0x82` link-quality probe, `0x90` unreliable application data. The server
 * addresses every datagram back to the client's observed post-NAT source. Because
 * the server only ever transmits on a 5-tuple the client already opened, the data
 * path traverses NAT and the server binds no per-client ports.
 *
 * A client sends a bare `0x80` datagram on an idle interval (~20 s recommended) to
 * keep its NAT mapping warm; the server consumes inbound `0x80` without
 * dispatching it, but - when idle detection is enabled (see below) - an inbound
 * `0x80`, like any other datagram from that client, refreshes its liveness timestamp.
 *
 * This class is abstract because it does not itself decide what to do once a
 * client has finished the handshake - subclasses implement [onClientConnect]
 * (e.g. call [Connection.actuate], track the connection, notify the application).
 *
 * The handshake rules live in [HandshakeProtocol] (pure) and [HandshakeCoordinator]
 * (the state machine + inbound router); this class binds them to a real socket.
 *
 * ### Handshake screening & credentials
 * Override [admit] to accept or refuse a handshake before it is registered. The
 * default admits every well-formed `Iam`, which for a well-formed line is identical
 * to the behaviour before `webtools-udp` `1.4.0`. An `Iam` is **well-formed** unless
 * its name slot is missing or empty, or its credential slot is present but empty.
 * Since `webtools-udp` `2.0.0a` the server refuses a malformed one itself
 * (`REFUSED malformed`, an informative reason
 * that a client must not branch on) before [admit] is consulted, so [admit] never
 * sees an empty `name` and sees `credential` as `""` only when the client sent none;
 * an earlier server registered the empty-name and empty-credential shapes and left a
 * bare `Iam` unanswered. The refusal is sent even to an origin that already holds a
 * registration. That registration is not torn down, superseded or re-screened, and
 * no [onClientDisconnect] fires; like any inbound datagram from a registered origin,
 * the line does refresh its idle-detection stamp when [idleTimeoutMillis] is
 * positive (see "Connection liveness" below). A peer that is mid-session can
 * therefore receive the unframed `REFUSED`.
 * [admit] returns [Admission.Admitted] or [Admission.Refused]`(reason)`; on a
 * refusal the server sends `REFUSED <reason>` back to the `Iam` origin, mints no
 * [Connection], adds no registration, and does not call [onClientConnect] - the
 * client surfaces it as a typed [HandshakeRefusedException]. This removes the old
 * "reply `REGISTERED`, then silently drop" workaround for capacity/auth refusals.
 * A client may carry an opaque, whitespace-free `<credential>` token in its `Iam`
 * line (`Iam <name> <credential>`); it is passed to [admit] verbatim, never
 * interpreted by the library, and rides in cleartext. [admit] runs **inline on
 * the common listener thread**, so it must return promptly.
 *
 * ### Binary application payloads
 * Post-handshake application data may be raw bytes: [Connection.push] takes a
 * `ByteArray`, [Connection.actuateBytes] / [startBytes] register a raw-bytes
 * inbound handler, and [pushToAll] has a `ByteArray` overload. The transport
 * wraps the payload in an `0x90` unreliable frame and strips it before delivery;
 * delivery is an exact-length copy of that payload - no UTF-8 decode, no
 * `.trim()`. Inbound routing is a switch on the `0x90` / `0x8x` [DatagramType]
 * tag, so **any** payload bytes ride intact - there is no reserved first byte and
 * the pre-`2.0` "lead with `0x00` / `>= 0x80`" rule is gone. An inbound datagram larger than
 * the receive buffer (65507 bytes by default) is delivered truncated to it, not rejected; on send
 * ([Connection.push] / [pushToAll]), a payload over the OS datagram limit fails
 * the `Result` (cause logged) rather than being sent. Keep frames under the path
 * MTU (~1200 bytes) for real-network use.
 *
 * The receive buffer size is a constructor parameter [receiveBufferBytes],
 * defaulting to [DEFAULT_RECEIVE_BUFFER_BYTES] (65507) so that by default no
 * well-formed datagram is ever truncated on receive. A datagram larger than the
 * configured size is delivered truncated, not rejected; when a datagram fills a
 * sub-maximum buffer a warning is logged (see "Repeated warnings").
 *
 * ### Construction side effects
 * Instantiating a subclass **binds the OS UDP port [COMMON_LISTEN_PORT]** and
 * starts a daemon listener thread plus a single daemon dispatch thread.
 * Construction throws [java.net.SocketException] (typically
 * [java.net.BindException]) if that port is already in use, so only one instance
 * can exist per JVM/host at a time. Call [stop] to release the port; the instance
 * is single-use afterwards. Construction throws [IllegalArgumentException] if
 * [receiveBufferBytes] is outside [MIN_RECEIVE_BUFFER_BYTES]..[MAX_UDP_PAYLOAD_BYTES],
 * or if [idleTimeoutMillis] is negative, or if [reliableMaxMessageBytes] is outside
 * 1..[UdpChannel.MAX_RELIABLE_MESSAGE_BYTES]. A positive [idleTimeoutMillis] also
 * starts the `mcups-liveness` daemon thread. A negative `repeatedWarningWindowMillis` throws
 * [IllegalArgumentException] too.
 *
 * ### Repeated warnings
 * A warning that incoming datagrams can repeat is written in full at WARN once. Further ones of the
 * same kind inside the window (`repeatedWarningWindowMillis`, 10 seconds by default) are written at
 * DEBUG and counted, and one WARN gives the count when the window ends, or from [stop]. After a
 * window in which nothing was held back, the next one is written in full again. This covers the
 * dropped-datagram warnings, those of the reliable channel included, the refusal of a malformed
 * `Iam` (counted per defect), the truncation warning, the warning for a handshake whose [admit]
 * threw, and the warning for any failure while a datagram was handled. Warnings are counted per
 * server and per kind, never per sender. A window of `0` writes every warning in full; a negative one
 * throws [IllegalArgumentException] before a port is bound.
 *
 * ### Connection liveness
 * With a positive [idleTimeoutMillis], every registered connection carries the
 * monotonic time of its last inbound datagram of any kind (application data, a
 * `0x80` keepalive, a probe, a handshake line - even one that is dropped), and a
 * dedicated `mcups-liveness` daemon thread periodically reports any connection
 * idle beyond the threshold via [onClientDisconnect] with
 * [DisconnectReason.TIMEOUT]. This is **notify-only**: the registration stays in
 * place and addressable by [pushToAll] until the application calls
 * [Connection.terminate] itself. A same-name supersede
 * ([DisconnectReason.SUPERSEDED]) and an application [Connection.terminate]
 * ([DisconnectReason.TERMINATED]) also flow through [onClientDisconnect].
 * [stop] teardown does not.
 *
 * ### Scheduled keepalive
 * Opt-in and per-connection: [Connection.startKeepAlive]`(intervalMillis)` arms an
 * idle-aware background keepalive that sends one `0x80` datagram to that client
 * every ~`intervalMillis` of output silence (application traffic defers it), and
 * [Connection.stopKeepAlive] / [Connection.terminate] / [stop] cancel it. The
 * one-shot [Connection.keepAlive] primitive is unchanged. Server -> client
 * keepalives refresh only endpoint-independent (cone) NAT mappings - the
 * authoritative keepalive is still the client's own. No wire-format change.
 *
 * ### Link quality (RTT & packet loss)
 * Opt-in and per-connection: [Connection.startProbe]`(intervalMillis)` arms a
 * periodic transport-level `0x81`/`0x82` probe round trip (an 8-byte big-endian
 * sequence) toward that client, yielding a smoothed RTT, an RTT-variance (jitter
 * proxy), and a windowed packet-loss ratio as a single [LinkQuality] snapshot
 * readable via [Connection.linkQuality] (`null` until the first `0x82` resolves).
 * Off by default (one `mcups-probe` daemon thread, created lazily on the first
 * [Connection.startProbe]); cancelled by [Connection.stopProbe] /
 * [Connection.terminate] / [stop]. The server also answers any inbound `0x81`
 * probe from a registered origin with an `0x82` reply inline on the listener
 * thread, so a client can measure even if no server-side probe is armed. `0x81` /
 * `0x82` are transport-consumed on both sides, and `packetLossRatio` is lagging
 * and windowed - not a fast congestion signal. See
 * the sequence diagram in docs/plans/13-link-quality-probe/plan.md §2.9.
 *
 * ### Reliable-ordered channel
 * `connection.channel(DeliveryMode.RELIABLE_ORDERED)` (or the convenience
 * [startReliable] / [pushToAllReliable]) sends acked, retransmitted, in-order
 * `0xA0`/`0xA1` traffic to a client - see [UdpChannel] and [DeliveryMode] for the
 * full contract, including the size cap ([reliableMaxMessageBytes]), the
 * in-flight-window backpressure ([ReliableWindowFullException]), and the
 * inherent head-of-line blocking. Each connection's engine is created lazily, on
 * the first reliable `send` to that peer, the first `startReliable` /
 * `channel(RELIABLE_ORDERED).actuate*` binding for it, or the first inbound
 * `0xA0`/`0xA1` on channel `0x00` from it, whichever comes first - obtaining
 * the handle alone creates nothing, and a frame on any other channel is
 * dropped without creating one. One `mcups-retransmit` daemon thread backs
 * every connection's retransmit tick.
 *
 * ### Concurrency
 * One long-lived daemon listener thread (`mcups-listener`) only *demultiplexes*: `receive()` ->
 * switch on the [DatagramType] tag (or an unframed `Iam`) -> run the socket-free
 * handshake state machine inline, drop a keepalive/probe, or hand the stripped
 * `0x90` payload to the dispatch executor. The
 * [admit] screen runs inline on this listener thread too (like [onClientConnect]),
 * so a slow [admit] stalls demultiplexing for every client. A
 * third daemon thread - `mcups-liveness`, a [ScheduledExecutorService] - exists
 * **only when [idleTimeoutMillis] > 0**; it runs the idle-connection sweep and
 * never runs application code (the [onClientDisconnect] hook is handed to
 * `mcups-dispatch`). A fourth daemon thread - `mcups-keepalive`, also a
 * [ScheduledExecutorService] - exists **only once a consumer calls
 * [Connection.startKeepAlive]**; it sends `0x80` keepalive datagrams and runs no application
 * code. It is a separate keepalive executor, *not* the `mcups-liveness` one: liveness
 * exists only for `idleTimeoutMillis > 0` and has a different cadence and
 * lifecycle. See the scheduled-keepalive sequence diagram in
 * docs/plans/12-scheduled-keepalive/plan.md §2.8. A fifth daemon thread -
 * `mcups-probe`, also a [ScheduledExecutorService] - exists **only once a consumer
 * calls [Connection.startProbe]**; it sends `0x81` probe datagrams and runs no
 * application code, and has its own probe executor so the probe and keepalive
 * lifecycles stay independent. See docs/plans/13-link-quality-probe/plan.md §2.9.
 * A sixth daemon thread - `mcups-retransmit`, also a [ScheduledExecutorService] -
 * exists **only once a reliable channel is opened** (by either side); it retransmits
 * unacked `0xA0` frames and emits standalone `0xA1` acks, and runs no application
 * code - delivery itself still goes through `mcups-dispatch`.
 * A seventh daemon thread - `mcups-warnings` - exists **only while a count of repeated warnings is
 * open**; it writes that count and runs no application code.
 *
 * The dispatch executor is a **single** daemon thread (`mcups-dispatch`) that invokes
 * [Connection] message handlers, so per-client message order is preserved and a
 * slow handler cannot stall the listener or the handshake. Accepted trade-off:
 * a slow handler delays delivery to *other* clients - handlers must return
 * promptly. The common socket is received on only by the listener thread but sent
 * on from any thread (the JDK permits a concurrent send during a receive); the
 * registration list is copy-on-write.
 *
 * See the sequence diagram in `docs/plans/1-nat-traversal/plan-tier-2.md` §2.1 for the canonical
 * end-to-end flow, and `docs/plans/10-connection-liveness/plan.md` §2.8 for the
 * idle-sweep sequence.
 *
 * See `docs/webtools-udp-protocol.md` for the complete wire reference and
 * `docs/webtools-udp-architecture.md` for the complete thread/lifecycle picture this KDoc
 * only summarises.
 *
 * @param receiveBufferBytes size of the datagram receive buffer,
 * [MIN_RECEIVE_BUFFER_BYTES]..[MAX_UDP_PAYLOAD_BYTES]; defaults to
 * [DEFAULT_RECEIVE_BUFFER_BYTES] (65507) so no well-formed datagram is truncated
 * @param idleTimeoutMillis opt-in idle-connection threshold in milliseconds; `0`
 * (the default, [DISABLED_IDLE_TIMEOUT]) disables idle detection entirely - no
 * extra thread, no per-datagram work. Must be `>= 0`; a negative value throws
 * [IllegalArgumentException]; `0` disables detection.
 * @param reliableMaxMessageBytes the reliable-channel application-payload cap, in
 * bytes; defaults to [UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES] (1024) and
 * must be in `1..`[UdpChannel.MAX_RELIABLE_MESSAGE_BYTES] (8192) - v1 does not
 * fragment, so a larger reliable send fails with [ReliableMessageTooLargeException]
 * @param repeatedWarningWindowMillis the window for repeated warnings in milliseconds; a constructor
 * without it uses [DEFAULT_REPEATED_WARNING_WINDOW_MILLIS], [DISABLED_REPEATED_WARNING_WINDOW] turns the limit off
 */
public abstract class MultiConnectionUDPServer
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
protected constructor(
    private val receiveBufferBytes: Int = DEFAULT_RECEIVE_BUFFER_BYTES,
    private val idleTimeoutMillis: Long = DISABLED_IDLE_TIMEOUT,
    private val reliableMaxMessageBytes: Int = UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES,
    repeatedWarningWindowMillis: Long,
) {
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
    @JvmOverloads
    protected constructor(
        receiveBufferBytes: Int = DEFAULT_RECEIVE_BUFFER_BYTES,
        idleTimeoutMillis: Long = DISABLED_IDLE_TIMEOUT,
        reliableMaxMessageBytes: Int = UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES,
    ) : this(receiveBufferBytes, idleTimeoutMillis, reliableMaxMessageBytes, DEFAULT_REPEATED_WARNING_WINDOW_MILLIS)

    init {
        require(receiveBufferBytes in MIN_RECEIVE_BUFFER_BYTES..MAX_UDP_PAYLOAD_BYTES) {
            "receiveBufferBytes must be $MIN_RECEIVE_BUFFER_BYTES..$MAX_UDP_PAYLOAD_BYTES, was $receiveBufferBytes"
        }
        require(idleTimeoutMillis >= 0L) {
            "idleTimeoutMillis must be >= 0 (0 disables idle detection), was $idleTimeoutMillis"
        }
        require(reliableMaxMessageBytes in 1..UdpChannel.MAX_RELIABLE_MESSAGE_BYTES) {
            "reliableMaxMessageBytes must be 1..${UdpChannel.MAX_RELIABLE_MESSAGE_BYTES}, was $reliableMaxMessageBytes"
        }
    }

    /** Built before [commonChannel], so that a negative window is rejected before the port is bound. */
    private val warningLimit = RepeatedWarningLimit(repeatedWarningWindowMillis, OneShotScheduler("mcups-warnings"))

    /** Guard flag for the common listener loop, cleared by [stop]. */
    @Volatile
    private var listening = true

    /** Background thread that services [commonChannel]. */
    private var commonListenerThread: Thread? = null

    /** The single socket every client's traffic is multiplexed over. */
    private val commonChannel = CommonChannel(COMMON_LISTEN_PORT, warningLimit)

    /**
     * Single daemon thread that runs [Connection] message handlers, off the
     * listener thread. Single-threaded so per-client message ordering holds.
     */
    private val dispatchExecutor: ExecutorService =
        Executors.newSingleThreadExecutor { r -> Thread(r, "mcups-dispatch").apply { isDaemon = true } }

    /**
     * The opt-in scheduled-keepalive executor - a single `mcups-keepalive` daemon
     * thread. Constructed unconditionally as an object, but its keepalive executor and thread are
     * created lazily on the first [Connection.startKeepAlive] call, so a server
     * whose consumers never opt in spawns no keepalive thread.
     */
    private val keepAliveScheduler = PeriodicScheduler("mcups-keepalive")

    /**
     * The opt-in link-quality probe scheduler - a single `mcups-probe` daemon
     * thread. Constructed unconditionally as an object, but its probe executor and thread are
     * created lazily on the first [Connection.startProbe] call, so a server whose
     * consumers never opt in spawns no probe thread. A separate instance from
     * [keepAliveScheduler] so the two features' cancellation and shutdown stay
     * independent.
     */
    private val probeScheduler = PeriodicScheduler("mcups-probe")

    /**
     * The opt-in reliable-channel retransmit scheduler - a single
     * `mcups-retransmit` daemon thread. Constructed unconditionally as an
     * object, but its retransmit executor and thread are created lazily on the first reliable
     * channel opened (by either side), so a server whose consumers never open
     * one spawns no retransmit thread. A separate instance from
     * [keepAliveScheduler] / [probeScheduler] so all three features' lifecycles
     * stay independent.
     */
    private val retransmitScheduler = PeriodicScheduler("mcups-retransmit")

    /**
     * The handshake state machine + inbound router, wired to this server's real
     * socket and a real [UDPConnection] factory.
     */
    private val coordinator = HandshakeCoordinator(
        newConnection = { name, peer, channel -> UDPConnection(name, peer, channel) },
        sender = commonChannel::send,
        onRegistered = ::onClientConnect,
        admit = ::admit,
        dispatch = { block -> dispatchExecutor.execute(block) },
        onDisconnect = { connection, reason ->
            dispatchExecutor.execute {
                runCatching { onClientDisconnect(connection, reason) }
                    .onFailure { log.warn("onClientDisconnect threw for '{}'", connection.name, it) }
            }
        },
        idleTimeoutMillis = idleTimeoutMillis,
        keepAliveSchedule = keepAliveScheduler,
        probeSchedule = probeScheduler,
        retransmitSchedule = retransmitScheduler,
        reliableMaxMessageBytes = reliableMaxMessageBytes,
        warningLimit = warningLimit,
    )

    /**
     * Optional idle-connection sweep executor - a single `mcups-liveness` daemon
     * thread, created only when [idleTimeoutMillis] > 0.
     */
    private val livenessExecutor: ScheduledExecutorService? =
        if (idleTimeoutMillis > 0)
            Executors.newSingleThreadScheduledExecutor { r ->
                Thread(r, "mcups-liveness").apply { isDaemon = true }
            }
        else null

    init {
        livenessExecutor?.let { exec ->
            val interval = Liveness.sweepIntervalMillis(idleTimeoutMillis)
            // scheduleWithFixedDelay (not AtFixedRate): a delay between runs prevents sweep
            // pile-up if one sweep is stalled by a GC or scheduler pause.
            exec.scheduleWithFixedDelay(
                {
                    // runCatching is load-bearing: a ScheduledExecutorService silently cancels a
                    // repeating task forever the first time it throws, which would disable idle
                    // detection permanently - so every sweep must swallow its own failure.
                    runCatching { coordinator.sweepIdleConnections() }
                        .onFailure { log.warn("Liveness sweep failed; detection continues", it) }
                },
                interval, interval, TimeUnit.MILLISECONDS,
            )
        }
    }

    /**
     * Starts the common listener thread, which demultiplexes every inbound
     * datagram through [HandshakeCoordinator.accept].
     */
    init {
        log.info("Starting common listener thread on port {}", commonChannel.localPort)
        commonListenerThread = Thread { receiveLoop() }.apply {
            name = "mcups-listener"
            isDaemon = true
            start()
        }
    }

    /**
     * Body of the common listener thread: receives and routes datagrams until
     * [listening] is cleared or the common socket is closed. Each iteration's
     * failure is logged and skipped so one malformed datagram cannot kill the server.
     */
    private fun receiveLoop() {
        val buffer = ByteArray(receiveBufferBytes)
        while (listening) {
            commonChannel.receive(buffer)
                .flatMap { inbound -> coordinator.accept(inbound.origin, inbound.bytes, inbound.text) }
                .onFailure { cause ->
                    if (cause is SocketException) {
                        log.debug("Common listen socket was closed, stopping listener")
                        listening = false
                    } else {
                        warningLimit.warn(
                            log, DatagramWarning.HANDLING_FAILED,
                            "Failed to handle incoming datagram: {}", cause.message, cause,
                        )
                    }
                }
        }
    }

    /**
     * Called once a client has completed the `Iam` handshake and its [Connection]
     * has been registered. Subclasses decide what to do with the newly connected
     * client here - for example calling [Connection.actuate] to register a message
     * handler, or storing a reference to it.
     *
     * Invoked on the common listener thread, so implementations should return
     * quickly and hand off any lengthy work to another thread.
     * @param connection the connection that was just registered
     */
    public abstract fun onClientConnect(connection: Connection)

    /**
     * Screens an incoming `Iam` handshake before it is accepted. The default
     * admits every well-formed handshake - today's behaviour. A **malformed** `Iam`
     * (a missing or empty name, or a credential slot that is present but empty)
     * never reaches here: the server answers it `REFUSED malformed` first, from any
     * origin, so [name] is never empty and [credential] is `""` only when the client
     * sent none. Override to validate
     * [credential] (an opaque token the client supplied, empty if it sent none) or
     * to refuse for application reasons (over capacity, banned): return
     * [Admission.Refused] and the client receives `REFUSED <reason>` as a typed
     * [HandshakeRefusedException], with nothing registered and no
     * [onClientConnect] call. This replaces the old "reply `REGISTERED` then
     * silently drop the client" pattern for a connect-time refusal.
     *
     * Runs **inline on the common listener thread** (like [onClientConnect]), so it
     * must return promptly - a blocking credential lookup stalls inbound handling
     * for every client. Do fast, local checks here; hand a slow verification to
     * another thread and gate on its cached result.
     *
     * Called only for a first well-formed `Iam` from an unknown origin - not for a
     * retransmit from an already-registered origin, and never for a malformed line.
     * Called for a same-name reconnect from a
     * **new** origin *before* the stale registration is superseded, so refusing it
     * leaves the existing connection intact.
     *
     * A thrown exception is caught, logged, and the handshake is dropped (no
     * reply, no registration); the client sees a timeout and may retry.
     *
     * @param name the client's chosen name; never empty
     * @param peer the client's observed post-NAT origin
     * @param credential the opaque token from `Iam <name> <credential>`, verbatim;
     * the empty string only if the client sent `Iam <name>` with no credential slot
     * (a present-but-empty slot is malformed and never reaches here). A custom
     * implementation must tolerate arbitrary/garbage credential strings (a legacy
     * client may put an unrelated trailing token there).
     * @return [Admission.Admitted] to accept, [Admission.Refused] to reject
     */
    public open fun admit(name: String, peer: InetSocketAddress, credential: String): Admission =
        Admission.Admitted

    /**
     * Called when a registered client connection stops being addressable - see
     * [DisconnectReason]. Runs on the single-threaded dispatch executor
     * (`mcups-dispatch`), not the caller's thread, so it must return promptly.
     *
     * The default implementation does nothing; override to react (e.g. start a
     * reconnect grace window on [DisconnectReason.TIMEOUT], then keep the entities
     * alive and rebind on a resume token).
     *
     * Notify-only: [DisconnectReason.TIMEOUT] does **not** remove the registration
     * or call [Connection.terminate] - the connection stays addressable by
     * [pushToAll] until the application decides. A subsequent [Connection.terminate]
     * then produces a second call here with [DisconnectReason.TERMINATED].
     *
     * Not called during [stop]; a full server shutdown is not a per-connection event.
     *
     * @param connection the connection that stopped being addressable
     * @param reason why
     */
    public open fun onClientDisconnect(connection: Connection, reason: DisconnectReason) {}

    /**
     * Binds [onClientMessage] as the message handler on every currently-registered
     * connection. No socket is started - the one shared socket is already running.
     * @param onClientMessage callback invoked with the raw message body whenever any
     * connection receives an application datagram; it runs on the single-threaded
     * dispatch executor, not the caller's thread, so it must return quickly
     * @return [Result.success] if every connection was actuated, or the first failure
     */
    public fun start(onClientMessage: (String) -> Unit): Result<Unit> {
        log.info("Actuating {} connection(s)", coordinator.size)
        return coordinator.actuateAll(onClientMessage)
    }

    /**
     * Binds [onClientMessage] as the raw-bytes handler on every currently-registered
     * connection: each receives an exact-length, undecoded, untrimmed copy of every
     * application datagram (an inbound datagram larger than `receiveBufferBytes`, 65507 by default,
     * is delivered truncated to it, not rejected). Mutually exclusive with [start] per connection (last
     * call wins). No socket is started - the one shared socket is already running.
     * @param onClientMessage callback invoked with the raw datagram body; it runs on
     * the single-threaded dispatch executor, not the caller's thread, so it must return quickly
     * @return [Result.success] if every connection was actuated, or the first failure
     */
    public fun startBytes(onClientMessage: (ByteArray) -> Unit): Result<Unit> {
        log.info("Actuating (bytes) {} connection(s)", coordinator.size)
        return coordinator.actuateAllBytes(onClientMessage)
    }

    /**
     * Binds [onClientMessage] as the reliable-ordered handler on every
     * currently-registered connection, opening (or reusing) each connection's
     * reliable channel as needed. Unlike [start] / [startBytes], **every**
     * connection is attempted even if an earlier one failed - a single peer's
     * full in-flight window is routine and must not stop the rest from being
     * bound; only the reported [Result] short-circuits to the first failure.
     * @param onClientMessage callback invoked with the exact-length payload of
     * every reliable message a connection receives, once, in send order; it runs
     * on the single-threaded dispatch executor, not the caller's thread
     * @return [Result.success] if every connection was actuated, or the first failure
     */
    public fun startReliable(onClientMessage: (ByteArray) -> Unit): Result<Unit> {
        log.info("Actuating (reliable) {} connection(s)", coordinator.size)
        return coordinator.actuateAllReliable(onClientMessage)
    }

    /**
     * Broadcasts a message to every registered client's endpoint over the common socket.
     * "Registered" here means *currently* registered - a connection that has been
     * `terminate()`d, or superseded by a same-name reconnect from a new origin, is
     * pruned and no longer addressed.
     * @param message the text to send to all clients
     * @return [Result.success] if the message reached every client, or the first failure
     */
    public fun pushToAll(message: String): Result<Unit> {
        log.info("Pushing message to all {} connection(s)", coordinator.size)
        return coordinator.broadcast(message)
    }

    /**
     * Broadcasts [bytes] verbatim to every registered client's endpoint over the
     * common socket - no encoding, no trim. Raw-bytes mirror of [pushToAll]`(String)`.
     * A payload above the OS datagram limit fails the [Result] (cause logged)
     * rather than being sent.
     * @param bytes the raw payload to send to all clients
     * @return [Result.success] if the datagram reached every client, or the first failure
     */
    public fun pushToAll(bytes: ByteArray): Result<Unit> {
        log.info("Pushing datagram to all {} connection(s)", coordinator.size)
        return coordinator.broadcast(bytes)
    }

    /**
     * Sends [bytes] reliably to every registered client's endpoint, opening (or
     * reusing) each connection's reliable channel as needed. Unlike [pushToAll],
     * which short-circuits at the first failure, **every** peer is attempted
     * even if an earlier one failed - a single peer's full in-flight window is
     * routine and must not stop the broadcast from reaching everyone else; only
     * the reported [Result] is the first failure.
     * @param bytes the raw payload to send reliably to every client
     * @return [Result.success] if every send was accepted, or the first failure
     */
    public fun pushToAllReliable(bytes: ByteArray): Result<Unit> {
        log.info("Pushing (reliable) datagram to all {} connection(s)", coordinator.size)
        return coordinator.broadcastReliable(bytes)
    }

    /**
     * Shuts the server down: terminates (fully deregisters) every registered
     * [Connection], leaving `Registrations` empty, then stops the common listener
     * thread, releases the common socket, writes any open count of repeated
     * warnings and ends the `mcups-warnings` thread that writes them (once a count it is
     * already writing is out), shuts the `mcups-liveness` executor (if one was started), shuts the
     * `mcups-keepalive`, `mcups-probe`, and `mcups-retransmit` executors (if any were
     * started), and shuts the dispatch executor.
     *
     * Fires no [onClientDisconnect] callbacks: [stop] calls the coordinator's
     * `stopNotifying()` before `terminateAll()`, so a full server shutdown is not
     * reported as a per-connection event.
     *
     * Every step runs even if an earlier one failed, so a partial failure never
     * leaks a bound port. Once called, this instance should be discarded.
     *
     * @return [Result.success] if every step succeeded, or the first failure; a lost warning count is not reported
     */
    public fun stop(): Result<Unit> {
        log.info("Stopping server: terminating {} connection(s)", coordinator.size)
        coordinator.stopNotifying()
        val connectionsTerminated = coordinator.terminateAll()
        listening = false
        val listenerJoined = runCatching { commonListenerThread?.join(LISTENER_JOIN_TIMEOUT_MILLIS) }
            .map { }
            .onFailure { cause ->
                if (cause is InterruptedException) Thread.currentThread().interrupt()
                log.warn("Interrupted while waiting for the common listener thread to stop")
            }
        log.info("Closing common socket on port {}", commonChannel.localPort)
        val socketClosed = commonChannel.closeResult()
        val warningLimitClosed = runCatching { warningLimit.close() }
            .onFailure { log.warn("Could not cleanly close the repeated-warning limit", it) }
        val livenessStopped = runCatching { livenessExecutor?.shutdownNow(); Unit }
            .onFailure { log.warn("Could not cleanly shut the liveness executor", it) }
        val keepAliveStopped = runCatching { coordinator.shutKeepAlive() }
            .onFailure { log.warn("Could not cleanly shut the keepalive scheduler", it) }
        val probeStopped = runCatching { coordinator.shutProbe() }
            .onFailure { log.warn("Could not cleanly shut the probe scheduler", it) }
        val retransmitStopped = runCatching { coordinator.shutRetransmit() }
            .onFailure { log.warn("Could not cleanly shut the retransmit scheduler", it) }
        val executorStopped = runCatching { dispatchExecutor.shutdownNow() }.map { }
            .onFailure { log.warn("Could not cleanly shut the dispatch executor", it) }
        return connectionsTerminated.flatMap { listenerJoined }.flatMap { socketClosed }
            .flatMap { warningLimitClosed }
            .flatMap { livenessStopped }.flatMap { keepAliveStopped }.flatMap { probeStopped }
            .flatMap { retransmitStopped }.flatMap { executorStopped }
    }

    /**
     * The server's constants: [COMMON_LISTEN_PORT], the receive-buffer bounds and default
     * ([MAX_UDP_PAYLOAD_BYTES], [MIN_RECEIVE_BUFFER_BYTES], [DEFAULT_RECEIVE_BUFFER_BYTES]),
     * [DISABLED_IDLE_TIMEOUT] and the window for repeated warnings
     * ([DEFAULT_REPEATED_WARNING_WINDOW_MILLIS], [DISABLED_REPEATED_WARNING_WINDOW]).
     */
    public companion object {
        /** Shared slf4j logger for all [MultiConnectionUDPServer] instances. */
        private val log = LoggerFactory.getLogger(MultiConnectionUDPServer::class.java)

        /**
         * Well-known port clients send their `Iam` handshake to, and over which
         * every client's traffic (data, broadcasts, keepalives) is multiplexed.
         */
        public const val COMMON_LISTEN_PORT: Int = 9998

        /**
         * Maximum UDP payload over IPv4 (65535 - 8 UDP - 20 IP): the largest a
         * `receiveBufferBytes` may be, and the size at which no datagram is ever
         * truncated on receive.
         */
        public const val MAX_UDP_PAYLOAD_BYTES: Int = 65507

        /**
         * Smallest permitted `receiveBufferBytes`. Comfortably holds every
         * handshake / keepalive token and a small application payload with
         * headroom; a buffer below this is almost certainly a misconfiguration.
         */
        public const val MIN_RECEIVE_BUFFER_BYTES: Int = 512

        /**
         * Default `receiveBufferBytes` - equal to [MAX_UDP_PAYLOAD_BYTES], so by
         * default no well-formed datagram is ever truncated on receive.
         */
        public const val DEFAULT_RECEIVE_BUFFER_BYTES: Int = MAX_UDP_PAYLOAD_BYTES

        /**
         * Default [idleTimeoutMillis]: `0`, i.e. idle-connection detection is off.
         * When enabling it, a value around 3x the ~20 s keepalive cadence (~60_000) is
         * a sane starting point.
         */
        public const val DISABLED_IDLE_TIMEOUT: Long = 0L

        /**
         * Default window for repeated warnings, in milliseconds (10 seconds). [MultiConnectionUDPClient] and
         * [UDPSendReceiveServer] use it too.
         */
        public const val DEFAULT_REPEATED_WARNING_WINDOW_MILLIS: Long = 10_000L

        /** The window that turns the limit off: every repeated warning is written in full. */
        public const val DISABLED_REPEATED_WARNING_WINDOW: Long = 0L

        /** How long [stop] waits for the common listener thread to notice it should stop. */
        private const val LISTENER_JOIN_TIMEOUT_MILLIS = 1000L
    }
}
