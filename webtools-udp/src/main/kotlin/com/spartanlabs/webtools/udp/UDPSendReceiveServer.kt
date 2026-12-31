package com.spartanlabs.webtools.udp

import org.slf4j.LoggerFactory
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetAddress
import java.net.SocketException

/**
 * A simple bidirectional UDP socket pair: one socket for sending to a fixed
 * target address/port, and a separate socket bound to a local port for
 * asynchronously receiving incoming datagrams on a background thread.
 *
 * Every fallible operation returns a [Result]; the only exception is [close],
 * which must return `Unit` to satisfy [AutoCloseable] and therefore logs its
 * failures instead. Use [shutDown] when you want the outcome as a value.
 *
 * ### Maximum payload
 * A received datagram is decoded whole up to **65507 bytes** (the maximum UDP
 * payload over IPv4, and the default [receiveBufferBytes]), and the text is then
 * trimmed of leading and trailing whitespace. A datagram larger
 * than the configured buffer is delivered **truncated, not rejected** (a warning is
 * logged; see "Repeated warnings"). For real-network use keep frames under the path MTU (**~1200 bytes**)
 * to avoid IP fragmentation and the loss it brings.
 *
 * ### Repeated warnings
 * The warning for a truncated datagram is written in full at WARN once. Further ones inside the
 * window (`repeatedWarningWindowMillis`, 10 seconds by default) are written at DEBUG and counted, and
 * one WARN gives the count when the window ends, or from [stopListening]. After a window in which
 * nothing was held back, the next one is written in full again. A daemon thread `udpsrs-warnings`
 * exists only while such a count is open. A window of `0` writes every warning in full; a negative
 * one throws [IllegalArgumentException] before a port is bound.
 *
 * ### No [DeliveryMode] / [UdpChannel] surface, by design
 * This type deliberately has no reliable-ordered channel, and never will. It is a
 * standalone **two-socket** primitive (`sendSocket` plus a separately-bound
 * `listenSocket`) with no handshake and no registration - there is no
 * [Connection] here, and therefore no registered peer to key a
 * [ReliableChannelEngine] or a retransmit schedule to. A reliable channel needs
 * both; giving this type one would mean standing up a second, parallel
 * reliability stack for a primitive nobody builds a session on. See
 * `docs/webtools-udp-architecture.md` for the full reasoning.
 *
 * @param targetAddress the address messages sent via [send] are delivered to
 * @param sendPort the port on [targetAddress] that messages sent via [send] are delivered to
 * @param listenPort the local port this server binds to receive incoming datagrams
 * @param receiveBufferBytes size of the datagram receive buffer, 512..65507; defaults to 65507
 * @param repeatedWarningWindowMillis the window for repeated warnings in milliseconds; a constructor
 * without it uses [MultiConnectionUDPServer.DEFAULT_REPEATED_WARNING_WINDOW_MILLIS], `0` turns the limit off
 */
public class UDPSendReceiveServer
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
constructor(
    private val targetAddress: InetAddress,
    private val sendPort: Int,
    private val listenPort: Int,
    private val receiveBufferBytes: Int = MultiConnectionUDPServer.DEFAULT_RECEIVE_BUFFER_BYTES,
    repeatedWarningWindowMillis: Long,
) : AutoCloseable {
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
    @JvmOverloads
    public constructor(
        targetAddress: InetAddress,
        sendPort: Int,
        listenPort: Int,
        receiveBufferBytes: Int = MultiConnectionUDPServer.DEFAULT_RECEIVE_BUFFER_BYTES,
    ) : this(
        targetAddress, sendPort, listenPort, receiveBufferBytes,
        MultiConnectionUDPServer.DEFAULT_REPEATED_WARNING_WINDOW_MILLIS,
    )

    init {
        require(
            receiveBufferBytes in
                MultiConnectionUDPServer.MIN_RECEIVE_BUFFER_BYTES..MultiConnectionUDPServer.MAX_UDP_PAYLOAD_BYTES,
        ) {
            "receiveBufferBytes must be ${MultiConnectionUDPServer.MIN_RECEIVE_BUFFER_BYTES}.." +
                "${MultiConnectionUDPServer.MAX_UDP_PAYLOAD_BYTES}, was $receiveBufferBytes"
        }
    }

    /** Built before the sockets, so that a negative window is rejected before a port is bound. */
    private val warningLimit = RepeatedWarningLimit(repeatedWarningWindowMillis, OneShotScheduler("udpsrs-warnings"))

    /** Socket used exclusively for outgoing datagrams. */
    private val sendSocket = DatagramSocket()

    /** Socket bound to [listenPort], used exclusively for incoming datagrams. */
    private val listenSocket = DatagramSocket(listenPort)

    /** Guard flag for the receive loop running on [listenerThread]. */
    @Volatile
    private var listening = false

    /** Background thread that services [listenSocket] once [startListening] is called. */
    private var listenerThread: Thread? = null

    /**
     * Sends raw bytes to [targetAddress]:[sendPort].
     * @param byteArray the payload to send
     * @return [Result.success] if the datagram was handed to the socket, or
     * [Result.failure] holding what prevented it: a [java.io.IOException], or an
     * [IllegalArgumentException] if [sendPort] is out of range
     */
    public fun send(byteArray: ByteArray): Result<Unit> {
        log.trace("Sending {} byte(s) to {}:{}", byteArray.size, targetAddress, sendPort)
        return runCatching { sendSocket.send(DatagramPacket(byteArray, byteArray.size, targetAddress, sendPort)) }
            .onFailure { cause ->
                log.error("Failed to send {} byte(s) to {}:{}", byteArray.size, targetAddress, sendPort, cause)
            }
    }

    /**
     * Encodes [message] as UTF-8 and sends it to [targetAddress]:[sendPort].
     * @param message the text to send
     * @return the outcome of the underlying [send] call
     */
    public fun send(message: String): Result<Unit> = send(message.toByteArray(Charsets.UTF_8))

    /**
     * Starts a background thread that blocks on [listenSocket]'s receive, decoding
     * each incoming datagram as a UTF-8 string and passing it, trimmed of leading and
     * trailing whitespace, to [onMessage] along with the sender's address.
     *
     * @param onMessage invoked on the listener thread for every datagram received
     * @return [Result.success] once the listener thread is running, or
     * [Result.failure] if the thread could not be started
     */
    public fun startListening(onMessage: (message: String, senderAddress: InetAddress) -> Unit): Result<Unit> {
        log.info("Starting to listen on port {}", listenPort)
        listening = true
        return runCatching {
            listenerThread = Thread { receiveLoop(onMessage) }.apply {
                isDaemon = true
                start()
            }
        }.onFailure { cause ->
            listening = false
            log.error("Could not start a listener thread for port {}", listenPort, cause)
        }
    }

    /**
     * Body of the listener thread: receives datagrams until [listening] is cleared
     * or [listenSocket] is closed.
     * @param onMessage invoked with the decoded text and sender of each datagram
     */
    private fun receiveLoop(onMessage: (message: String, senderAddress: InetAddress) -> Unit) {
        val buffer = ByteArray(receiveBufferBytes)
        while (listening) {
            val handled = runCatching {
                // Create the datagram packet that is going to contain the received message
                val packet = DatagramPacket(buffer, buffer.size)
                // Read the message and store it in the datagram packet we just created
                listenSocket.receive(packet)
                // Dead at the default 65507 buffer; fires only when a smaller buffer is configured.
                if (packet.length == buffer.size && buffer.size < MultiConnectionUDPServer.MAX_UDP_PAYLOAD_BYTES) {
                    warningLimit.warn(
                        log, DatagramWarning.POSSIBLY_TRUNCATED,
                        "Datagram from {} filled the {}-byte receive buffer and may have been truncated",
                        packet.socketAddress, buffer.size,
                    )
                }
                // Convert the packet into a String
                val message = String(packet.data, 0, packet.length, Charsets.UTF_8).trim()
                log.debug("Received message from {}: {}", packet.address, message)
                // Take action based on the received message
                onMessage(message, packet.address)
            }
            handled.onFailure { cause ->
                if (cause is SocketException) {
                    log.debug("Listen socket on port {} was closed, stopping listener", listenPort)
                    listening = false // socket was closed - stop listening
                } else {
                    log.warn("Failed to handle incoming datagram: {}", cause.message, cause)
                }
            }
        }
    }

    /**
     * Signals the background listener loop to stop, closes [listenSocket], interrupting any in-progress
     * blocking `receive()` call, writes any open count of repeated warnings and ends the `udpsrs-warnings`
     * thread that writes them (once a count it is already writing is out). From then on each warning is
     * written in full.
     * @return [Result.success] if the listen socket was released, or the failure that prevented it; a lost
     * warning count is not reported
     */
    public fun stopListening(): Result<Unit> {
        log.info("Stopping listener on port {}", listenPort)
        listening = false
        val socketClosed = runCatching { listenSocket.close() }
            .onFailure { cause -> log.error("Could not close the listen socket on port {}", listenPort, cause) }
        val warningLimitClosed = runCatching { warningLimit.close() }
            .onFailure { log.warn("Could not cleanly close the repeated-warning limit", it) }
        return socketClosed.flatMap { warningLimitClosed }
    }

    /**
     * Stops listening (which writes any open count of repeated warnings and ends the thread that
     * writes them, see [stopListening]), closes both the send and listen sockets, and waits (up to
     * [LISTENER_JOIN_TIMEOUT_MILLIS]) for the listener thread to terminate.
     *
     * Both sockets are released even if one of the steps fails, so a partial
     * failure never leaks a bound port.
     *
     * @return [Result.success] if every step succeeded, or the first failure; a lost warning count is not reported
     */
    public fun shutDown(): Result<Unit> {
        log.debug("Closing UDPSendReceiveServer for port {}", listenPort)
        val listenerStopped = stopListening()
        val sendSocketClosed = runCatching { sendSocket.close() }
            .onFailure { cause -> log.error("Could not close the send socket for port {}", sendPort, cause) }
        val listenerJoined = runCatching { listenerThread?.join(LISTENER_JOIN_TIMEOUT_MILLIS) }
            .map { }
            .onFailure { cause ->
                if (cause is InterruptedException) Thread.currentThread().interrupt()
                log.warn("Interrupted while waiting for the listener thread on port {} to stop", listenPort)
            }
        return listenerStopped.flatMap { sendSocketClosed }.flatMap { listenerJoined }
    }

    /**
     * [AutoCloseable] entry point, so this server can be used with `use { }`.
     * Delegates to [shutDown] and discards the outcome - the interface fixes the
     * return type as `Unit`, so failures are only logged. Call [shutDown] directly
     * if you need to react to them.
     */
    override fun close() {
        shutDown()
    }

    /** Holds the logger and the private constant the instances share; it exposes no public member. */
    public companion object {
        /** Shared slf4j logger for all [UDPSendReceiveServer] instances. */
        private val log = LoggerFactory.getLogger(UDPSendReceiveServer::class.java)

        /** How long [shutDown] waits for the listener thread to notice it should stop. */
        private const val LISTENER_JOIN_TIMEOUT_MILLIS = 1000L
    }
}
