package com.spartanlabs.testing.gating.webtools.buildlogic

import JavaFloorScan
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.io.TempDir
import java.io.File
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

/**
 * Gating - build-logic's pre-commit gate on which versioned classes [JavaFloorScan] holds to the Java floor: the
 * ones in the folder of a release at the floor, and not the ones in the folder of a release above it. It scans one jar
 * that it writes itself and starts no nested build. A "class" here is the eight-byte class-file header, the only part
 * the scan reads.
 */
class JavaFloorScanGatingTest {

    @TempDir
    lateinit var dir: File

    private val java11 = 55
    private val java17Header: ByteArray =
        byteArrayOf(0xCA.toByte(), 0xFE.toByte(), 0xBA.toByte(), 0xBE.toByte(), 0, 0, 0, 61)

    private fun jar(name: String, vararg entries: Pair<String, ByteArray>): File =
        File(dir, name).also { file ->
            ZipOutputStream(file.outputStream()).use { zip ->
                entries.forEach { (entryName, bytes) ->
                    zip.putNextEntry(ZipEntry(entryName))
                    zip.write(bytes)
                    zip.closeEntry()
                }
            }
        }

    @Test
    fun `a class above the floor is reported in the floor's versioned folder and ignored in a later release's`() {
        val multiRelease = jar(
            "multi.jar",
            "META-INF/versions/11/a/A.class" to java17Header,
            "META-INF/versions/17/a/A.class" to java17Header,
        )

        val scan = JavaFloorScan.classFiles(multiRelease, java11).getOrThrow()

        assertEquals(1, scan.checked)
        assertEquals(
            listOf("multi.jar!META-INF/versions/11/a/A.class: class-file major 61 (Java 17), above 55 (Java 11)"),
            scan.violations,
        )
    }
}
