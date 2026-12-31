import com.vanniktech.maven.publish.JavadocJar
import com.vanniktech.maven.publish.KotlinMultiplatform
import com.vanniktech.maven.publish.SourcesJar
import org.gradle.api.attributes.java.TargetJvmVersion
import org.jetbrains.kotlin.gradle.dsl.JvmTarget
import org.jetbrains.kotlin.gradle.dsl.KotlinVersion

// Convention plugin: a published Kotlin Multiplatform library with a single jvm() target. Applies the
// multiplatform plugin, webtools.published-library and binary-compatibility-validator; compiles for
// consumers from the Kotlin floor on (WebToolsBuild.KOTLIN_FLOOR); compiles the jvm target to the Java
// floor (WebToolsBuild.JAVA_FLOOR), declares that floor as the TargetJvmVersion attribute and guards it
// with verifyJavaFloor in check; adds the shared test dependencies, JUnit
// Platform, the seven level test tasks over the jvm test compilation and a lifecycle `test` task. Each
// module adds explicitApi(), its own dependencies, its coordinates, its POM name and description, and
// commits its ABI dump (api/<Gradle project name>.api).
// Declares no second JVM-based target: a second one moves the ABI dump to api/<target>/.

plugins {
    id("org.jetbrains.kotlin.multiplatform")
    id("webtools.published-library")
    id("com.vanniktech.maven.publish")   // listed again so this script's own mavenPublishing {} accessor is generated; re-applying is idempotent
    id("org.jetbrains.kotlinx.binary-compatibility-validator")
}

//region kotlin floor
// A consumer compiles against the module with Kotlin KOTLIN_FLOOR or newer: the language version is the one
// written into the classes' Kotlin metadata, and coreLibrariesVersion is the standard library the module
// asks for. The compiler calls a language version this old deprecated, one warning per compilation.
kotlin {
    coreLibrariesVersion = WebToolsBuild.KOTLIN_FLOOR
    compilerOptions {
        val line = KotlinVersion.fromVersion(WebToolsBuild.KOTLIN_FLOOR.substringBeforeLast('.'))
        languageVersion.set(line)
        apiVersion.set(line)
    }
}
//endregion

//region jvm target
// Every published class is Java 11 bytecode (class-file major 55) built against the Java 11 API, on
// whatever JDK runs the build. jvmTarget lowers the class-file version only: a JDK 21 call such as
// MutableList.removeFirst() still compiles, to a method Java 11 to 20 lacks, so -Xjdk-release limits
// the API too. The flag fails without jvmTarget set to the same value, because the Kotlin Gradle
// plugin always passes its own -jvm-target. A multiplatform jvm() target has no JavaCompile task, so
// there are no Java compatibility settings to match. -Xjdk-release is an experimental flag that
// Kotlin does not promise on every JDK distribution; verifyJavaFloor is the backstop.
kotlin {
    jvm {
        compilerOptions {
            jvmTarget.set(JvmTarget.fromTarget(WebToolsBuild.JAVA_FLOOR.toString()))
            freeCompilerArgs.add("-Xjdk-release=${WebToolsBuild.JAVA_FLOOR}")
        }
        // A multiplatform jvm() target writes no org.gradle.jvm.version unless the attribute is set on
        // the target. KGP also copies the target's attributes onto every jvm compilation's classpath
        // configurations, so the floor is also the JVM version those classpaths request.
        attributes {
            attribute(TargetJvmVersion.TARGET_JVM_VERSION_ATTRIBUTE, WebToolsBuild.JAVA_FLOOR)
        }
        val testCompilation = compilations.getByName("test")
        WebToolsBuild.registerLevelTasks(
            project,
            testCompilation.output.classesDirs,
            // runtimeDependencyFiles is nullable in the KGP API. It holds the compilation's runtime
            // classpath configuration, and associateWith adds to that configuration rather than
            // replacing it, so a compilation associated with `test` later still reaches the level
            // tasks. A module script must not assign runtimeDependencyFiles itself.
            project.files(listOfNotNull(testCompilation.runtimeDependencyFiles, testCompilation.output.allOutputs)),
        )
    }
}
//endregion

//region test dependencies
kotlin {
    sourceSets {
        getByName("commonTest").dependencies {
            implementation(kotlin("test"))
        }
        getByName("jvmTest").dependencies {
            implementation(kotlin("test-junit5"))
            implementation("ch.qos.logback:logback-classic:1.5.6")
        }
    }
}
//endregion

//region test tasks
tasks.withType<Test>().configureEach {
    useJUnitPlatform()
}

// A multiplatform module has no `test` task, so `./gradlew test` would silently skip it.
tasks.register("test") {
    group = "verification"
    description = "Runs the JVM test suite (alias for jvmTest) so ./gradlew test covers this module."
    dependsOn("jvmTest")
}
//endregion

//region publishing
mavenPublishing {
    // The javadoc jar is the module's Dokka output, never an empty placeholder; the jvm and the root
    // publication both take the same dokkaGeneratePublicationHtml output.
    configure(KotlinMultiplatform(javadocJar = JavadocJar.Dokka(WebToolsBuild.DOKKA_PUBLICATION_TASK), sourcesJar = SourcesJar.Sources()))
}
//endregion

//region java floor
// verifyJavaFloor reads the jvm jar, the generated Gradle Module Metadata and the jvm runtime
// classpath. A module that adds another published jar (the test-fixtures jar) adds it to the task's
// `jars`.
val verifyJavaFloor = WebToolsBuild.registerVerifyJavaFloor(
    project,
    files(tasks.named<Jar>("jvmJar").flatMap { it.archiveFile }),
    // runtimeDependencyFiles is nullable in the KGP API. The main jvm compilation always has it, and the
    // guard must never run blind on an empty runtime classpath, so a missing one fails the build here.
    checkNotNull(kotlin.jvm().compilations.getByName("main").runtimeDependencyFiles) {
        "the jvm main compilation has no runtime classpath for verifyJavaFloor to scan"
    },
)

tasks.named("check") {
    dependsOn(verifyJavaFloor)
}
//endregion
