package com.spartanlabs.testing.integration.webtools.buildlogic

import com.spartanlabs.testing.support.webtools.buildlogic.ModuleMetadata
import com.spartanlabs.testing.support.webtools.buildlogic.NestedBuild
import com.spartanlabs.testing.support.webtools.buildlogic.ProjectWorkspace
import com.spartanlabs.testing.support.webtools.buildlogic.SampleProject
import org.junit.jupiter.api.AfterAll
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.BeforeAll
import org.junit.jupiter.api.Test
import org.junit.jupiter.api.TestInstance
import java.net.URLClassLoader
import java.nio.file.Path

/**
 * Level 3 - TestKit check of the two floors each library convention plugin gives what it publishes: Java 11 as the
 * `org.gradle.jvm.version` of the API and runtime variants, and Kotlin 2.2.0 as the release of `kotlin-stdlib` they ask
 * for and the language version in the classes' Kotlin metadata.
 *
 * A multiplatform `jvm()` target writes no JVM version unless it is set on the target. Its root metadata file refers to
 * the `jvm` one for the two JVM variants, which carry the attribute there and no dependency, so the Kotlin floor of that
 * file is read on the common code's variant. Only the metadata files and the jars are generated; nothing is published or
 * signed.
 */
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class PublishedFloorsIntegrationTest {

    // The two floors, written out: an independent oracle for WebToolsBuild.JAVA_FLOOR and WebToolsBuild.KOTLIN_FLOOR.
    // The first is not the feature version of the JVM that runs the tests and the nested daemon.
    private val expectedJvmVersion: Int = 11
    private val expectedStdlib: String = "2.2.0"
    private val expectedMetadataVersion: List<Int> = listOf(2, 2)

    private val jvmVariants: List<String> = listOf("apiElements", "runtimeElements")
    private val multiplatformJvmVariants: List<String> = listOf("jvmApiElements-published", "jvmRuntimeElements-published")

    private lateinit var jvmWorkspace: ProjectWorkspace
    private lateinit var multiplatformWorkspace: ProjectWorkspace

    @BeforeAll
    fun generateMetadata() {
        jvmWorkspace = ProjectWorkspace.create("floorj").getOrThrow()
        jvmWorkspace.write(SampleProject.kotlinJvm("sample")).getOrThrow()
        NestedBuild(jvmWorkspace).build("jar", "generateMetadataFileForMavenPublication")

        multiplatformWorkspace = ProjectWorkspace.create("floorm").getOrThrow()
        multiplatformWorkspace.write(SampleProject.multiplatformJvm("sample")).getOrThrow()
        NestedBuild(multiplatformWorkspace).build(
            "jvmJar",
            "generateMetadataFileForJvmPublication",
            "generateMetadataFileForKotlinMultiplatformPublication",
        )
    }

    @AfterAll
    fun closeWorkspaces() {
        jvmWorkspace.close()
        multiplatformWorkspace.close()
    }

    private fun metadata(workspace: ProjectWorkspace, publication: String): ModuleMetadata =
        ModuleMetadata.parse(workspace.resolve("build/publications/$publication/module.json")).getOrThrow()

    private fun assertJvmVersion(metadata: ModuleMetadata, variants: List<String>) =
        variants.forEach { assertEquals(Result.success(expectedJvmVersion), metadata.jvmVersion(it), it) }

    private fun assertStdlib(metadata: ModuleMetadata, variants: List<String>) =
        variants.forEach { name ->
            val stdlib = metadata.variant(name).getOrThrow().dependencies.filter { it.module == "kotlin-stdlib" }
            assertEquals(listOf(expectedStdlib), stdlib.map { it.requires }, name)
        }

    // The major and minor of the Kotlin metadata version of sample.Greeter, the one class both samples publish.
    private fun metadataVersion(jar: Path): List<Int> =
        URLClassLoader(arrayOf(jar.toUri().toURL()), javaClass.classLoader).use { loader ->
            loader.loadClass("sample.Greeter").getAnnotation(Metadata::class.java).metadataVersion.take(2)
        }

    @Test
    fun `the Kotlin JVM module metadata carries both floors on the API and runtime variants`() {
        val metadata = metadata(jvmWorkspace, "maven")
        assertJvmVersion(metadata, jvmVariants)
        assertStdlib(metadata, jvmVariants)
    }

    @Test
    fun `the multiplatform jvm module metadata carries both floors on both jvm variants`() {
        val metadata = metadata(multiplatformWorkspace, "jvm")
        assertJvmVersion(metadata, multiplatformJvmVariants)
        assertStdlib(metadata, multiplatformJvmVariants)
    }

    @Test
    fun `the multiplatform root module metadata carries the Java floor on both jvm variants and the Kotlin floor on the common one`() {
        val metadata = metadata(multiplatformWorkspace, "kotlinMultiplatform")
        assertJvmVersion(metadata, multiplatformJvmVariants)
        assertStdlib(metadata, listOf("metadataApiElements"))
    }

    @Test
    fun `the classes of both samples carry the Kotlin floor's metadata version`() {
        assertEquals(expectedMetadataVersion, metadataVersion(jvmWorkspace.resolve("build/libs/sample-1.0.0.jar")))
        assertEquals(expectedMetadataVersion, metadataVersion(multiplatformWorkspace.resolve("build/libs/sample-jvm-1.0.0.jar")))
    }
}
