package com.spartanlabs.testing.deterministic.webtools.udp

import com.spartanlabs.webtools.udp.DatagramWarning
import com.spartanlabs.webtools.udp.HandshakeDefect
import com.spartanlabs.webtools.udp.WarningKind
import org.junit.jupiter.api.Tag
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse

// Deterministic - the phrase of every kind of warning the limit counts.
@Tag("deterministic")
class WarningKindTest {

    private val kinds: List<WarningKind> = DatagramWarning.entries + HandshakeDefect.entries

    @Test
    fun `every kind has a phrase of its own`() {
        assertEquals(kinds.size, kinds.map { it.phrase }.toSet().size, "phrases: ${kinds.map { it.phrase }}")
    }

    @Test
    fun `no phrase contains a message placeholder`() {
        kinds.forEach { kind -> assertFalse("{}" in kind.phrase, "$kind: ${kind.phrase}") }
    }

    @Test
    fun `every datagram warning has its documented phrase`() {
        assertEquals(
            mapOf(
                DatagramWarning.MALFORMED_PROBE to "Malformed 0x81 probe",
                DatagramWarning.MALFORMED_UNRELIABLE to "Malformed 0x90 datagram",
                DatagramWarning.UNSUPPORTED_UNRELIABLE_CHANNEL to "Unreliable datagram on unsupported channel",
                DatagramWarning.UNSUPPORTED_RELIABLE_CHANNEL to "Reliable datagram on unsupported channel",
                DatagramWarning.RESERVED_TAG to "Unhandled datagram type",
                DatagramWarning.UNFRAMED to "Unframed datagram",
                DatagramWarning.UNFRAMED_FROM_SERVER to "Unframed/unknown datagram",
                DatagramWarning.MALFORMED_RELIABLE_DATA to "Malformed 0xA0 reliable-data datagram",
                DatagramWarning.MALFORMED_RELIABLE_ACK to "Malformed 0xA1 reliable-ack datagram",
                DatagramWarning.UNRECOGNIZED_BY_ENGINE to
                    "Unrecognized or malformed datagram fed to the reliable engine",
                DatagramWarning.POSSIBLY_TRUNCATED to "Datagram may have been truncated",
                DatagramWarning.ADMIT_THREW to "admit(...) threw",
                DatagramWarning.HANDLING_FAILED to "Failed to handle incoming datagram",
            ),
            DatagramWarning.entries.associateWith { it.phrase },
        )
    }

    @Test
    fun `a handshake defect's phrase is the refusal's fixed words and its label`() {
        HandshakeDefect.entries.forEach { defect ->
            assertEquals("Refusing malformed handshake (${defect.label})", defect.phrase)
        }
    }
}
