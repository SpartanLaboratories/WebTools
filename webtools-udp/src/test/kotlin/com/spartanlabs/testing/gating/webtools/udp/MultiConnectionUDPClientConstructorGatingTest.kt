package com.spartanlabs.testing.gating.webtools.udp

import com.spartanlabs.webtools.udp.MultiConnectionUDPClient
import org.junit.jupiter.api.Tag
import java.lang.reflect.Modifier
import kotlin.test.Test
import kotlin.test.assertTrue

// Level 1 - mirrors IdleTimeoutValidationGatingTest's server constructor-arity lock, for the
// client. Plain java.lang.Class reflection only (no kotlin-reflect, §12 A1): a later "tidy-up"
// that changes MultiConnectionUDPClient's public or internal-seam constructor arity cannot pass
// silently.
@Tag("gating")
class MultiConnectionUDPClientConstructorGatingTest {

    @Test
    fun `the constructors are the four JvmOverloads arities, the window one, the seam one and the synthetic`() {
        val signatures = MultiConnectionUDPClient::class.java.declaredConstructors
            // Kotlin emits a synthetic (..., int, DefaultConstructorMarker) bridge ctor for
            // defaults - skip it, same as the server's lock.
            .filterNot { ctor -> ctor.parameterTypes.any { it.name.endsWith("DefaultConstructorMarker") } }
            .map { ctor -> ctor.parameterTypes.map { it.name } }
            .toSet()

        assertTrue(
            listOf("java.net.InetAddress") in signatures,
            "(InetAddress) constructor missing; had $signatures",
        )
        assertTrue(
            listOf("java.net.InetAddress", "int") in signatures,
            "(InetAddress, int) constructor missing; had $signatures",
        )
        assertTrue(
            listOf("java.net.InetAddress", "int", "int") in signatures,
            "(InetAddress, int, int) constructor missing; had $signatures",
        )
        assertTrue(
            listOf("java.net.InetAddress", "int", "int", "int") in signatures,
            "(InetAddress, int, int, int) constructor missing (reliableMaxMessageBytes, Issue #14 Stage 3); had " +
                "$signatures",
        )
        assertTrue(
            listOf(
                "java.net.InetAddress", "int", "int",
                "com.spartanlabs.webtools.udp.PeriodicSchedule",
                "com.spartanlabs.webtools.udp.PeriodicSchedule",
                "com.spartanlabs.webtools.udp.PeriodicSchedule",
                "int",
                "com.spartanlabs.webtools.udp.RepeatedWarningLimit",
            ) in signatures,
            "the internal seam constructor (three PeriodicSchedule params, a RepeatedWarningLimit) is missing; had " +
                "$signatures",
        )
        assertTrue(
            listOf("java.net.InetAddress", "int", "int", "int", "long") in signatures,
            "(InetAddress, int, int, int, long) constructor missing (repeatedWarningWindowMillis, Issue #41); had " +
                "$signatures",
        )
        assertTrue(signatures.size == 6, "unexpected extra constructors: $signatures")

        MultiConnectionUDPClient::class.java.declaredConstructors
            // The internal seam constructor is not a supported form.
            .filterNot { ctor -> ctor.isSynthetic || ctor.parameterTypes.any { it.simpleName == "PeriodicSchedule" } }
            .forEach { ctor -> assertTrue(Modifier.isPublic(ctor.modifiers), "a caller must be able to call $ctor") }

        // What a caller compiled against an earlier release calls when it leaves a parameter out.
        val synthetic = MultiConnectionUDPClient::class.java.declaredConstructors
            .filter { it.isSynthetic && Modifier.isPublic(it.modifiers) }
            .map { ctor -> ctor.parameterTypes.map { it.simpleName } }
        assertTrue(
            listOf("InetAddress", "int", "int", "int", "int", "DefaultConstructorMarker") in synthetic,
            "the earlier synthetic constructor for defaulted arguments is missing; had $synthetic",
        )
    }
}
