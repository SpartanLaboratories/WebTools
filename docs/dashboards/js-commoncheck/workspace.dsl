// js-commoncheck — the check-only js modules, a part of the Gradle build: C4 model as code (Structurizr DSL). Source of truth for the structure shown on docs/dashboards/js-commoncheck/index.html.
// As-is at WebTools master 98b7749 (2026-11-22): the webtools.kotlin-common-check convention plugin in build-logic and the two modules that apply it, webtools-http-commoncheck and webtools-feeds-commoncheck, each with its own js actuals. They publish nothing. Code is authoritative on any conflict.
workspace "WebTools" "Kotlin internet I/O helpers, published as independent single-concern artifacts and built by one Gradle build." {

    !identifiers hierarchical

    model {
        maintainer = person "Maintainer" "Runs ./gradlew build or check, which compile both check modules, or one check module's build on its own."
        central = softwareSystem "Maven Central" "Serves kotlinx-coroutines-core 1.10.2 to the js compiles, from the mavenCentral() the plugin declares." "External"

        webtools = softwareSystem "WebTools" "Gradle multi-module build publishing io.github.spartanlaboratories artifacts to Maven Central." {
            http  = container "webtools-http" "The HTTP stack's multiplatform module: one jvm() target. Its commonMain is the source the http check module compiles again for js." "Kotlin Multiplatform library · jvm()"
            feeds = container "webtools-feeds" "The feeds multiplatform module: one jvm() target. Its commonMain is the source the feeds check module compiles again for js." "Kotlin Multiplatform library · jvm()"
            gradleBuild = container "Gradle build" "The rest of the build: settings.gradle.kts includes both check modules, and the included build-logic build compiles the plugin they apply." "Gradle 9.7.1 · Kotlin 2.2.0" "Internal"

            jsCheck = container "check-only js modules" "Compile each multiplatform module's commonMain for js with no environment, so a JVM API in common code, or an expect declaration with no js actual, is a compile error; nothing is published, signed or tested." "Kotlin/JS klib · compile only · unpublished" "Internal" {
                // ---- what a check module's build file applies ----
                plugin = component "webtools.kotlin-common-check" "Applies the Kotlin multiplatform plugin, declares mavenCentral(), adds js() with no nodejs() or browser(), and makes check depend on compileKotlinJs. No publishing, no signing, no ABI dump, no Java floor, no js test task." "precompiled script plugin · build-logic" "Public"
                // ---- the two modules ----
                httpModule = component "webtools-http-commoncheck" "Adds ../webtools-http/src/commonMain/kotlin as a source directory of its commonMain, kotlinx-coroutines-core 1.10.2 as implementation, and the opt-in of ExperimentalForInheritanceWebToolsApi on commonMain and jsMain." "unpublished module · build.gradle.kts" "Internal"
                feedsModule = component "webtools-feeds-commoncheck" "Adds ../webtools-feeds/src/commonMain/kotlin as a source directory of its commonMain, project(:webtools-http-commoncheck) and kotlinx-coroutines-core 1.10.2 as implementation, and the same opt-in on commonMain and jsMain." "unpublished module · build.gradle.kts" "Internal"
                httpActuals = component "http js actuals" "JsActuals.kt in webtools-http-commoncheck's jsMain: logger returns a private no-op Log, epochMillisNow reads Date.now()." "Kotlin/JS · jsMain" "Internal"
                feedsActuals = component "feeds js actuals" "JsActuals.kt in webtools-feeds-commoncheck's jsMain: logger returns a private no-op Log, defaultFeedParser a private parser that fails every input with NotAFeed(UnknownFormat)." "Kotlin/JS · jsMain" "Internal"
            }
        }

        // ---- as built ----
        maintainer -> webtools.jsCheck.httpModule "Runs ./gradlew build, check, or :webtools-http-commoncheck:build"
        maintainer -> webtools.jsCheck.feedsModule "Runs ./gradlew build, check, or :webtools-feeds-commoncheck:build"
        webtools.gradleBuild -> webtools.jsCheck.httpModule "Includes it: settings.gradle.kts"
        webtools.gradleBuild -> webtools.jsCheck.feedsModule "Includes it: settings.gradle.kts"
        webtools.gradleBuild -> webtools.jsCheck.plugin "Compiles it: build-logic, included through pluginManagement"
        webtools.jsCheck.plugin -> webtools.jsCheck.httpModule "Configures: applied by id in its plugins block"
        webtools.jsCheck.plugin -> webtools.jsCheck.feedsModule "Configures: applied by id in its plugins block"
        webtools.jsCheck.httpModule -> webtools.http "Compiles its commonMain for js, through a relative srcDir"
        webtools.jsCheck.feedsModule -> webtools.feeds "Compiles its commonMain for js, through a relative srcDir"
        webtools.jsCheck.feedsModule -> webtools.jsCheck.httpModule "Takes its js output for the http types: implementation(project(...))"
        webtools.jsCheck.httpModule -> webtools.jsCheck.httpActuals "Compiles them with the shared code, from its jsMain"
        webtools.jsCheck.feedsModule -> webtools.jsCheck.feedsActuals "Compiles them with the shared code, from its jsMain"
        webtools.jsCheck.httpActuals -> webtools.http "Gives a js actual for each of its two expect funs, logger and epochMillisNow"
        webtools.jsCheck.feedsActuals -> webtools.feeds "Gives a js actual for each of its two expect funs, logger and defaultFeedParser"
        webtools.jsCheck.httpModule -> central "Resolves kotlinx-coroutines-core 1.10.2"
        webtools.jsCheck.feedsModule -> central "Resolves kotlinx-coroutines-core 1.10.2"
    }

    views {
        systemContext webtools "Context" "WebTools, its maintainer and the repository the js compiles resolve from." {
            include *
            autoLayout lr
        }
        container webtools "Containers" "The check-only js modules, the two multiplatform modules they compile and the rest of the Gradle build." {
            include *
            autoLayout lr
        }
        component webtools.jsCheck "Components" "The check-only js modules as built at master 98b7749." {
            include *
            autoLayout tb
        }
        dynamic webtools.jsCheck "CheckRun" "./gradlew :webtools-feeds-commoncheck:check, as built." {
            maintainer -> webtools.jsCheck.feedsModule "./gradlew :webtools-feeds-commoncheck:check"
            webtools.gradleBuild -> webtools.jsCheck.plugin "build-logic compiles the plugin, on first use"
            webtools.jsCheck.plugin -> webtools.jsCheck.feedsModule "multiplatform, mavenCentral(), js(); check depends on compileKotlinJs"
            webtools.jsCheck.feedsModule -> webtools.jsCheck.httpModule "needs its js output for the http types"
            webtools.jsCheck.httpModule -> webtools.http "compiles ../webtools-http/src/commonMain/kotlin for js"
            webtools.jsCheck.feedsModule -> webtools.feeds "compiles ../webtools-feeds/src/commonMain/kotlin for js"
            webtools.jsCheck.feedsModule -> webtools.jsCheck.feedsActuals "with its jsMain's actuals"
            autoLayout lr
        }
        styles {
            element "Person"          { shape person  background #08427b color #ffffff }
            element "Software System" { background #1168bd color #ffffff }
            element "External"        { background #999999 color #ffffff }
            element "Container"       { background #438dd5 color #ffffff }
            element "Component"       { background #85bbf0 color #000000 }
            element "Internal"        { background #c6dcf5 color #000000 }
            element "Standalone"      { background #eeeeee color #000000 border dotted }
            element "Planned"         { background #ffffff color #666666 border dashed opacity 60 }
        }
    }
}
