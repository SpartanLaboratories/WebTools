// ModuleSource.rootBlock reads the pluginManagement, plugins and dependencyResolutionManagement blocks into the
// generated builds of the build-logic checks, so the opening line and the closing brace of each stay at column 0.
pluginManagement {
    includeBuild("build-logic")
    // The build framework's plugins are on Maven Central, the toolchain resolver on the Gradle Plugin Portal.
    repositories {
        mavenCentral()
        gradlePluginPortal()
    }
}

plugins {
    // Downloads the JDK 21 that compiles and tests the JVM modules when the machine has none.
    id("org.gradle.toolchains.foojay-resolver-convention") version "1.0.0"
}

dependencyResolutionManagement {
    repositories { mavenCentral() }
    // The build framework's version: here and in build-logic/settings.gradle.kts, kept equal by
    // RootScriptsAgreementGatingTest. Its catalog names the versions of Kotlin, Dokka, detekt, the Maven publish
    // plugin, the binary-compatibility validator, JUnit and the JVM modules' test Logback.
    versionCatalogs { create("spartan") { from("io.github.spartanlaboratories:build-catalog:1.2.0") } }
}

rootProject.name = "WebTools"

include(":webtools-udp", ":webtools-scraping", ":webtools-browser", ":webtools-http", ":webtools-http-commoncheck", ":webtools-feeds", ":webtools-feeds-commoncheck")
