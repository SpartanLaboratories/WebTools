// Standalone build that holds the shared Gradle configuration for every WebTools module as
// precompiled convention plugins. Included by the root settings through
// pluginManagement { includeBuild("build-logic") }.

dependencyResolutionManagement {
    repositories {
        mavenCentral()
        gradlePluginPortal()
    }
    // The build framework's version, equal to the root settings' line; RootScriptsAgreementGatingTest checks it.
    versionCatalogs { create("spartan") { from("io.github.spartanlaboratories:build-catalog:1.2.0") } }
}

rootProject.name = "build-logic"
