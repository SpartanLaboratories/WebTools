package com.spartanlabs.testing.support.webtools.udp

import com.spartanlabs.webtools.udp.Connection
import com.spartanlabs.webtools.udp.LinkQuality
import java.net.InetAddress
import java.net.InetSocketAddress

/**
 * A socket-free [Connection] test fixture: it records the calls made to it and
 * returns configurable [Result]s, so handshake and registration logic can be
 * exercised with no real I/O. Shared across the component and non-functional levels.
 */
@Suppress("LongParameterList")
internal class FakeConnection(
    override val name: String,
    override val peer: InetSocketAddress =
        InetSocketAddress(InetAddress.getLoopbackAddress(), 0),
    private val actuateResult: Result<Unit> = Result.success(Unit),
    private val terminateResult: Result<Unit> = Result.success(Unit),
    private val pushResult: Result<Unit> = Result.success(Unit),
    private val keepAliveResult: Result<Unit> = Result.success(Unit),
    private val startKeepAliveResult: Result<Unit> = Result.success(Unit),
    private val stopKeepAliveResult: Result<Unit> = Result.success(Unit),
    private val startProbeResult: Result<Unit> = Result.success(Unit),
    private val stopProbeResult: Result<Unit> = Result.success(Unit),
    var linkQuality: LinkQuality? = null,
) : Connection {

    var actuateCalls = 0
        private set

    var terminateCalls = 0
        private set

    var keepAliveCalls = 0
        private set

    var startKeepAliveCalls = 0
        private set

    var stopKeepAliveCalls = 0
        private set

    var startProbeCalls = 0
        private set

    var stopProbeCalls = 0
        private set

    /** The interval passed to the last [startKeepAlive]`(Long)` call, or `null`. */
    var lastStartKeepAliveInterval: Long? = null
        private set

    /** The interval passed to the last [startProbe]`(Long)` call, or `null`. */
    var lastStartProbeInterval: Long? = null
        private set

    /** The last handler passed to [actuate], or `null` if never actuated. */
    var lastOnMessage: ((String) -> Unit)? = null
        private set

    /** The last handler passed to [actuateBytes], or `null` if never actuated with bytes. */
    var lastOnBytes: ((ByteArray) -> Unit)? = null
        private set

    val pushed = mutableListOf<String>()

    /** Every payload passed to [push]`(ByteArray)`, in call order. */
    val pushedBytes = mutableListOf<ByteArray>()

    // FakeConnection deliberately keeps these overrides non-deprecated (it is a test fixture,
    // not public API a consumer migrates off of) - each override the interface's now-deprecated
    // member, so it warns "overrides a deprecated member but is not marked as deprecated itself"
    // (OVERRIDE_DEPRECATION) unless suppressed.
    @Suppress("OVERRIDE_DEPRECATION")
    override fun actuate(onMessage: (message: String) -> Unit): Result<Unit> {
        actuateCalls++
        lastOnMessage = onMessage
        return actuateResult
    }

    @Suppress("OVERRIDE_DEPRECATION")
    override fun actuateBytes(onMessage: (bytes: ByteArray) -> Unit): Result<Unit> {
        actuateCalls++
        lastOnBytes = onMessage
        return actuateResult
    }

    override fun terminate(): Result<Unit> {
        terminateCalls++
        return terminateResult
    }

    @Suppress("OVERRIDE_DEPRECATION")
    override fun push(message: String): Result<Unit> {
        pushed += message
        return pushResult
    }

    @Suppress("OVERRIDE_DEPRECATION")
    override fun push(bytes: ByteArray): Result<Unit> {
        pushedBytes += bytes
        return pushResult
    }

    override fun keepAlive(): Result<Unit> {
        keepAliveCalls++
        return keepAliveResult
    }

    override fun startKeepAlive(intervalMillis: Long): Result<Unit> {
        startKeepAliveCalls++
        lastStartKeepAliveInterval = intervalMillis
        return startKeepAliveResult
    }

    override fun stopKeepAlive(): Result<Unit> {
        stopKeepAliveCalls++
        return stopKeepAliveResult
    }

    override fun startProbe(intervalMillis: Long): Result<Unit> {
        startProbeCalls++
        lastStartProbeInterval = intervalMillis
        return startProbeResult
    }

    override fun stopProbe(): Result<Unit> {
        stopProbeCalls++
        return stopProbeResult
    }

    override fun linkQuality(): LinkQuality? = linkQuality
}
