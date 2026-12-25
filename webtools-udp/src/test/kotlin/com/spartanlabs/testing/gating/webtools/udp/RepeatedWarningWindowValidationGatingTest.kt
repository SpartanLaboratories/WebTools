package com.spartanlabs.testing.gating.webtools.udp

import com.spartanlabs.webtools.udp.Connection
import com.spartanlabs.webtools.udp.MultiConnectionUDPClient
import com.spartanlabs.webtools.udp.MultiConnectionUDPServer
import com.spartanlabs.webtools.udp.UDPSendReceiveServer
import org.junit.jupiter.api.Tag
import java.net.InetAddress
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith

// Gating - the repeatedWarningWindowMillis constructor guard on all three classes that take it. For the
// server's common port and the send-receive server's listen port, both fixed, a second rejected value
// also shows that the first one left the port unbound: it would fail with a BindException otherwise. The
// client's port and the send-receive server's send socket are ephemeral, so nothing here says whether
// they were bound. The server's accepted values bind the common port, so a live server covers them in
// the integration set.
@Tag("gating")
class RepeatedWarningWindowValidationGatingTest {

    private val loopback: InetAddress = InetAddress.getLoopbackAddress()

    private class WindowedServer(windowMillis: Long) :
        MultiConnectionUDPServer(repeatedWarningWindowMillis = windowMillis) {
        override fun onClientConnect(connection: Connection) = Unit
    }

    private val rejected = listOf(-1L, Long.MIN_VALUE)

    @Test
    fun `MultiConnectionUDPServer rejects a negative window before binding the common port`() {
        rejected.forEach { window ->
            assertFailsWith<IllegalArgumentException>("window $window must be rejected") { WindowedServer(window) }
        }
    }

    @Test
    fun `MultiConnectionUDPClient rejects a negative window`() {
        rejected.forEach { window ->
            assertFailsWith<IllegalArgumentException>("window $window must be rejected") {
                MultiConnectionUDPClient(loopback, repeatedWarningWindowMillis = window)
            }
        }
    }

    @Test
    fun `UDPSendReceiveServer rejects a negative window before binding its listen port`() {
        rejected.forEach { window ->
            assertFailsWith<IllegalArgumentException>("window $window must be rejected") {
                UDPSendReceiveServer(loopback, 41421, 41422, repeatedWarningWindowMillis = window)
            }
        }
    }

    @Test
    fun `the client and send-receive server accept 0 and the largest value`() {
        listOf(0L, Long.MAX_VALUE).forEach { window ->
            MultiConnectionUDPClient(loopback, repeatedWarningWindowMillis = window).stop()
            UDPSendReceiveServer(loopback, 41423, 41424, repeatedWarningWindowMillis = window).close()
        }
    }

    @Test
    fun `the default window is 10 seconds and the disabled one is 0`() {
        assertEquals(10_000L, MultiConnectionUDPServer.DEFAULT_REPEATED_WARNING_WINDOW_MILLIS)
        assertEquals(0L, MultiConnectionUDPServer.DISABLED_REPEATED_WARNING_WINDOW)
    }
}
