package com.spartanlabs.testing.gating.webtools.udp

import com.spartanlabs.webtools.udp.UDPSendReceiveServer
import org.junit.jupiter.api.Tag
import java.lang.reflect.Modifier
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

// Gating - the constructors a compiled caller of UDPSendReceiveServer can link against. Plain
// java.lang.Class reflection, as in the server's and the client's constructor locks.
@Tag("gating")
class UDPSendReceiveServerConstructorGatingTest {

    @Test
    fun `the constructor set is exactly the two earlier JvmOverloads arities, the one with the window, and the synthetic one for defaults`() {
        val (synthetic, declared) = UDPSendReceiveServer::class.java.declaredConstructors.partition { it.isSynthetic }

        assertEquals(
            setOf(
                listOf("InetAddress", "int", "int"),
                listOf("InetAddress", "int", "int", "int"),
                listOf("InetAddress", "int", "int", "int", "long"),
            ),
            declared.map { ctor -> ctor.parameterTypes.map { it.simpleName } }.toSet(),
        )
        declared.forEach { ctor -> assertTrue(Modifier.isPublic(ctor.modifiers), "a caller must be able to call $ctor") }

        // What a caller compiled against an earlier release calls when it leaves a parameter out.
        val syntheticSignatures = synthetic.filter { Modifier.isPublic(it.modifiers) }
            .map { ctor -> ctor.parameterTypes.map { it.simpleName } }
        assertTrue(
            listOf("InetAddress", "int", "int", "int", "int", "DefaultConstructorMarker") in syntheticSignatures,
            "the earlier synthetic constructor for defaulted arguments is missing; had $syntheticSignatures",
        )
    }
}
