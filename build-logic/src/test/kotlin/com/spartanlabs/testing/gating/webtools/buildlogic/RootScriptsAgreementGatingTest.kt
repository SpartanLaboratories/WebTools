package com.spartanlabs.testing.gating.webtools.buildlogic

import WebToolsBuild
import com.spartanlabs.testing.support.webtools.buildlogic.BuildLogicSource
import org.junit.jupiter.api.Assertions.assertEquals
import org.junit.jupiter.api.Assertions.assertNotNull
import org.junit.jupiter.api.Assertions.assertTrue
import org.junit.jupiter.api.Test
import java.nio.file.Files
import java.nio.file.Path

/**
 * Level 1 - build-logic's pre-commit gate on what the repository's root scripts and this build must agree on: the
 * version of the build framework both settings scripts import, the modules the root aggregates, the root's
 * `failOnWarning`, and the Dokka task the two workflows run. A difference between the two settings scripts' versions
 * shows nowhere else, because the build stays green with them apart. It reads text files only and starts no nested build.
 * A commented-out line does not count: `//` line comments are dropped before matching (block comments are not handled,
 * and these scripts have none). The patterns for the root script, for `include` and for the modules' plugins are anchored
 * at the start of their line or statement; the one for the catalog is not, because its import stands inside a block on
 * one line, so the gate also counts that each settings script names the catalog once. The workflows are held to the
 * task's name and not to their job list, which issue #58 extends. The directories come from
 * [BuildLogicSource.SOURCE_PROPERTY], set by `:build-logic:gatingTest` and `:build-logic:test`.
 */
class RootScriptsAgreementGatingTest {

    private val buildLogicDir: Path = Path.of(
        checkNotNull(System.getProperty(BuildLogicSource.SOURCE_PROPERTY)) {
            "System property ${BuildLogicSource.SOURCE_PROPERTY} is not set; run through :build-logic:gatingTest or :build-logic:test"
        },
    )
    private val rootDir: Path = buildLogicDir.resolve("..").normalize()
    private val settings: String = uncommented(Files.readString(rootDir.resolve("settings.gradle.kts")))
    private val rootScript: String = uncommented(Files.readString(rootDir.resolve("build.gradle.kts")))
    private val buildLogicSettings: String = uncommented(Files.readString(buildLogicDir.resolve("settings.gradle.kts")))

    // Drops each `//` line comment. The pattern steps over quoted strings whole, so a `//` inside one (a URL) stays; a string
    // that spans lines is not handled, and these scripts have none.
    private fun uncommented(text: String): String =
        // `*+` only saves backtracking on a line with no comment: the alternatives are mutually exclusive, so giving back an
        // iteration could never find a match.
        //language=RegExp
        Regex("""(?m)^((?:[^"/\r\n]|"(?:[^"\\\r\n]|\\.)*"|/(?!/))*+)//.*$""").replace(text) { it.groupValues[1] }

    // The version of each import of the build framework's catalog in a settings script.
    private fun catalogVersions(script: String): List<String> =
        //language=RegExp
        Regex("""from\("io\.github\.spartanlaboratories:build-catalog:([^":]+)"\)""").findAll(script).map { it.groupValues[1] }.toList()

    private fun includedModules(): List<String> =
        // Two stages: each include(...) statement, at the start of a line or after a `;`, then each quoted argument, with or
        // without its leading `:`.
        //language=RegExp
        Regex("""(?m)(?:^|;)\s*include\(([^)]*)\)""").findAll(settings)
            .flatMap { statement -> Regex("""":?([\w-]+)"""").findAll(statement.groupValues[1]).map { it.groupValues[1] } }
            .toList()

    // A module publishes when it applies one of the two library convention plugins.
    private fun publishes(module: String): Boolean =
        //language=RegExp
        Regex("""(?m)^\s*id\("webtools\.kotlin-(jvm|multiplatform)-library"\)""")
            .containsMatchIn(uncommented(Files.readString(rootDir.resolve(module).resolve("build.gradle.kts"))))

    @Test
    fun `both settings scripts import the same build-catalog version, each once`() {
        val versions = mapOf("settings.gradle.kts" to settings, "build-logic/settings.gradle.kts" to buildLogicSettings).mapValues { (name, script) ->
            assertEquals(1, Regex("build-catalog").findAll(script).count(), "$name does not name build-catalog once")
            assertNotNull(catalogVersions(script).singleOrNull(), "$name does not import the build framework's catalog")
        }
        assertEquals(1, versions.values.toSet().size, "the settings scripts import different versions: $versions")
    }

    @Test
    fun `the root aggregates exactly the modules that publish`() {
        //language=RegExp
        val aggregated = Regex("""(?m)^\s*dokka\(project\(":([\w-]+)"\)\)""").findAll(rootScript).map { it.groupValues[1] }.toSortedSet()
        assertEquals(includedModules().filter(::publishes).toSortedSet(), aggregated)
    }

    @Test
    fun `the root build sets failOnWarning`() {
        assertTrue(
            //language=RegExp
            Regex("""(?m)^(?!\s*//).*failOnWarning\.set\(true\)""").containsMatchIn(rootScript),
            "the root build.gradle.kts does not set failOnWarning",
        )
    }

    @Test
    fun `both workflows run the Dokka publication task`() {
        // `(?:- )?`: a workflow step writes `- run:` on its own line, or `run:` under a `- name:` line.
        //language=RegExp
        val runsTask = Regex("""(?m)^\s*(?:- )?run: \./gradlew\b.*\b${Regex.escape(WebToolsBuild.DOKKA_PUBLICATION_TASK)}\b""")
        listOf("ci.yml", "pages.yml").forEach { workflow ->
            val text = Files.readString(rootDir.resolve(".github/workflows").resolve(workflow))
            assertTrue(runsTask.containsMatchIn(text), "$workflow does not run ${WebToolsBuild.DOKKA_PUBLICATION_TASK}")
        }
    }
}
