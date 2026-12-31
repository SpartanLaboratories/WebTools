// WebTools is published as independent, single-concern artifacts (webtools-udp, webtools-scraping,
// webtools-browser, webtools-http, webtools-feeds). What they share lives in the convention plugins of the included
// build-logic build: webtools.kotlin-jvm-library puts a Kotlin/JVM module on the organization's build framework, which
// gives it compilation, checks, test tasks, API reference and Maven Central publication;
// webtools.kotlin-multiplatform-library holds the same for a Kotlin Multiplatform module (its setup, the test task of
// each set in the README's "Build & test" section and, through webtools.published-library, the publishing skeleton);
// webtools.kotlin-common-check serves the unpublished check-only js modules.
// Each module's own build.gradle.kts applies one of them and adds its dependencies, its POM name and description (a
// multiplatform module its coordinates too) and any configuration that belongs to it alone (for example webtools-udp's
// version and UDP-port lock); only the group and the default version every module shares are set here. The root also
// aggregates the API reference of the five published modules into one Dokka publication (build/dokka/html); everything
// else stays in a module build file or a convention plugin.

// ModuleSource.rootBlock reads this block into the generated builds of the build-logic checks, so its opening line
// and closing brace stay at column 0.
plugins {
    // The build framework's two plugins stand here, applied to nothing, so that the root and the modules share ONE
    // plugin classloader with them and with the Kotlin, Dokka and detekt plugins they bring (Gradle issues 25616 and
    // 35117). Without them every build stops at configuration: Dokka, applied here, would sit in the root classloader
    // and could not see a module's Kotlin plugin, which would sit in the module's own.
    alias(spartan.plugins.build.jvm.library) apply false
    alias(spartan.plugins.build.publishing) apply false
    alias(spartan.plugins.dokka)
}

// RootScriptsAgreementGatingTest checks that this list names exactly the modules that apply a library convention plugin.
dependencies {
    dokka(project(":webtools-udp"))
    dokka(project(":webtools-scraping"))
    dokka(project(":webtools-browser"))
    dokka(project(":webtools-http"))
    dokka(project(":webtools-feeds"))
}

// ModuleSource.rootBlock reads this block into the Dokka aggregation check, so its opening line and closing brace stay
// at column 0; RootScriptsAgreementGatingTest checks that this script sets failOnWarning.
dokka {
    moduleName.set("WebTools")
    moduleVersion.set("")   // the five modules version independently, so the aggregate names no version of its own
    dokkaPublications.configureEach { failOnWarning.set(true) }
    pluginsConfiguration.html {
        customStyleSheets.from(file("docs/dokka/styles/dokka-styles.css"))
        customAssets.from(file("docs/brand/spartan-laboratories-logo.png"))
        footerMessage.set("&copy; 2026 Spartan Laboratories")
    }
}

// ModuleSource.rootBlock reads this block into the generated builds of the build-logic checks, so its opening line
// and closing brace stay at column 0.
allprojects {
    group = "io.github.spartanlaboratories"
    version = "1.0.0"
}
