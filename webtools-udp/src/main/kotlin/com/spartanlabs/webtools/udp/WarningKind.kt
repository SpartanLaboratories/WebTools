package com.spartanlabs.webtools.udp

/**
 * Names one kind of warning for [RepeatedWarningLimit], which counts each kind by itself.
 *
 * Sealed, and implemented by enums only, so the kinds are a fixed list: nothing in a datagram or in
 * its source address can add one, and the limit's memory cannot grow with what a sender does.
 */
internal sealed interface WarningKind {
    /**
     * Fixed words that name the warning in its count line, taken from the full warning's own text.
     * Never contains input.
     */
    val phrase: String
}

/**
 * The kinds of warning the receive paths write. A malformed handshake is not among them: each
 * [HandshakeDefect] is a kind of its own.
 */
internal enum class DatagramWarning(override val phrase: String) : WarningKind {
    /** A `0x81` that is not exactly 9 bytes. */
    MALFORMED_PROBE("Malformed 0x81 probe"),

    /** A `0x90` too short to carry its channel byte. */
    MALFORMED_UNRELIABLE("Malformed 0x90 datagram"),

    /** A `0x90` whose channel byte is not `0x00`. */
    UNSUPPORTED_UNRELIABLE_CHANNEL("Unreliable datagram on unsupported channel"),

    /** An `0xA0` or `0xA1` whose channel byte is not `0x00`. */
    UNSUPPORTED_RELIABLE_CHANNEL("Reliable datagram on unsupported channel"),

    /** A reserved tag, at the server. The client drops one at DEBUG. */
    RESERVED_TAG("Unhandled datagram type"),

    /** An unframed datagram that is not an `Iam`, at the server. */
    UNFRAMED("Unframed datagram"),

    /** An unframed datagram from the server, at the client. */
    UNFRAMED_FROM_SERVER("Unframed/unknown datagram"),

    /** An `0xA0` too short for its header. */
    MALFORMED_RELIABLE_DATA("Malformed 0xA0 reliable-data datagram"),

    /** An `0xA1` that is not exactly 8 bytes. */
    MALFORMED_RELIABLE_ACK("Malformed 0xA1 reliable-ack datagram"),

    /** Anything else handed to the reliable engine, which its callers never do. */
    UNRECOGNIZED_BY_ENGINE("Unrecognized or malformed datagram fed to the reliable engine"),

    /** A datagram that filled a lowered receive buffer. It is still delivered. */
    POSSIBLY_TRUNCATED("Datagram may have been truncated"),

    /** A handshake for which the application's `admit` threw. */
    ADMIT_THREW("admit(...) threw"),

    /** Any failure while the server handled a datagram, a throwing `admit` included. */
    HANDLING_FAILED("Failed to handle incoming datagram"),
}
