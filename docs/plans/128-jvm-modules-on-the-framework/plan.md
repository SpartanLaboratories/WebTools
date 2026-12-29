# Plan: the JVM modules on the organization's build framework

- **Covers:** [SpartanLaboratories/WebTools#128](https://github.com/SpartanLaboratories/WebTools/issues/128), "Move the
  JVM modules onto the build framework". The landing also closes
  [#104](https://github.com/SpartanLaboratories/WebTools/issues/104) ("webtools-udp: add an ABI dump and explicit-API
  mode, as webtools-http and webtools-feeds have"),
  [#122](https://github.com/SpartanLaboratories/WebTools/issues/122) ("The published POM's SCM connection uses git://,
  which GitHub no longer serves") and [#131](https://github.com/SpartanLaboratories/WebTools/issues/131)
  ("verifyJavaFloor skips versioned classes that Java 11 loads"). It covers the tools' part of
  [#108](https://github.com/SpartanLaboratories/WebTools/issues/108) ("Keep dependency and plugin versions in a version
  catalog") and the Gradle build's part of [#116](https://github.com/SpartanLaboratories/WebTools/issues/116) ("Record
  the system type and adoption state of each system"); both stay open.
- **Architecture:** no document in this folder. The work is the unit `move-webtools-jvm` of
  [SpartanLabsBuildFramework's roadmap][roadmap-units].
- **Branch:** `feat/issue-128-jvm-modules-on-the-framework`.
- **What this plans:** `webtools-udp`, `webtools-scraping` and `webtools-browser` build on the published build
  framework, and the whole build takes its tools.
- **Status:** planning only.
- **Target version:** a new version of each of the five modules, set by the landing
  ([Version control](#version-control)). No stage edits one.

## Requirements

### Goals

1. `webtools-udp`, `webtools-scraping` and `webtools-browser` build on SpartanLabsBuildFramework `1.2.0`: its JVM
   library plugin and its publishing plugin.
2. The whole build takes the framework's Kotlin (`2.2.0` to `2.5.0`), Maven publish plugin (`0.36.0` to `0.37.0`), Dokka
   (`2.3.0` to `2.3.1`) and API validator (`0.18.2`, unchanged). One build has one Kotlin plugin.
3. `webtools-http`, `webtools-feeds` and the two `*-commoncheck` modules keep WebTools' own conventions. The
   multiplatform convention states the Kotlin floor itself. Their move is
   [#129](https://github.com/SpartanLaboratories/WebTools/issues/129).
4. The three JVM modules have explicit API mode, API dumps that `check` compares (`apiCheck`), and detekt. This settles
   #104 for `webtools-udp`.
5. The POM of all five published modules has the values #122 asks for.
6. `verifyJavaFloor`'s scan in `build-logic` is corrected as #131 proposes, with its tests and KDoc.
7. The versions of the build's tools come from the framework's catalog.
8. Runtime behaviour and the public API stay as they are. No published module breaks for a consumer.
9. The Gradle build's system type and adoption state are stated, with the facts they rest on. The state boards record
   them.
10. The README, the project site, the style sheet's comment, one test comment and the CHANGELOG describe the build as it
    is.
11. The three workflows run the build on a JDK 21.
12. No stage edits a module's version. The landing gives each of the five modules a new one. What its consumer sees is
    under [Version control](#version-control), and the texts that follow a version are under
    [Documentation impact](#documentation-impact).

### Acceptance

1. `./gradlew check` passes, apart from [cases that fail on `8116494` too](#cases-that-depend-on-the-machine) for a
   reason of the machine. `./gradlew :build-logic:test :build-logic:integrationTest :build-logic:e2eTest
   :build-logic:nonfunctionalTest` passes with 53, 40, 25 and 3 cases, none skipped.
2. The published files differ from the baseline's only as listed below. Both sets are made with
   `./gradlew publishToMavenLocal`, once from a copy of `8116494` and once on the branch, with signing switched off
   ([stage `published-files`](#stage-published-files)). The two sets hold the same files.

   | Published file | The only differences |
   |---|---|
   | every POM | licence name `The Apache License, Version 2.0` to `Apache-2.0`; its url to `https://www.apache.org/licenses/LICENSE-2.0.txt`; its distribution to `repo`; SCM connection `scm:git:git://github.com/SpartanLaboratories/WebTools.git` to `scm:git:https://github.com/SpartanLaboratories/WebTools.git`; SCM url without its trailing slash |
   | `webtools-scraping`'s POM and `.module` | the exclusion of `ch.qos.logback` on `skrapeit` |
   | every `.module` | the size and hash fields of the files that change; `org.gradle.jvm.version` 11 and `kotlin-stdlib` `2.2.0` as before |
   | the six jars with classes: those of `webtools-udp`, `webtools-scraping`, `webtools-browser`, `webtools-http-jvm` and `webtools-feeds-jvm`, and `webtools-http`'s test-fixtures jar | the same entries but one: `META-INF/<module>.kotlin_module` becomes `META-INF/io.github.spartanlaboratories_<module>.kotlin_module`, with `<module>` the Gradle project's name (in the test-fixtures jar `webtools-http_testFixtures`). The classes are compiled anew by Kotlin 2.5.0, still class-file major 55 and metadata 2.2. No public or protected member is added, removed or changed, except the compiler's mangled names of `internal` members and the one new `internal` constant of `TransportWireFormat` |
   | the jars of the root publications `webtools-http` and `webtools-feeds` | none: they hold no class, only the manifest and `META-INF/kotlin-project-structure-metadata.json` |
   | `kotlin-tooling-metadata.json` of `webtools-http` and `webtools-feeds` | the plugin version `2.2.0` to `2.5.0`, and the indentation |
   | the sources jars | none for `webtools-http` and `webtools-feeds`; for the three JVM modules the source files this change edits |
   | the javadoc jars | the same entries. Dokka 2.3.1 writes a link to a constructor's parameter otherwise, and many that led nowhere now resolve (`webtools-http`, `webtools-feeds`, `webtools-udp`). In the JVM modules the "View source" links read `blob/HEAD` in place of `blob/master`, their line numbers follow the edited sources, and the links to Java's own types lead to the documentation of Java 21 in place of Java 11. In all five modules `styles/dokka-styles.css` differs in its head comment. The attribute `commenttable@<hash>` differs from run to run |

3. A consumer build outside the checkout, on Gradle 9.7.1 with Kotlin 2.2.0, compiles against all five modules and
   `webtools-http`'s test fixtures from the branch's set, the group resolved from that folder alone through
   `exclusiveContent`. Its runtime class path holds no `ch.qos.logback`.
4. The three JVM modules' dumps are as [the design](#explicit-api-mode-and-the-dumps) says, and
   `git diff 8116494 -- 'webtools-http/api' 'webtools-feeds/api'` is empty.
5. The module suites run the same number of cases as on the baseline, and none fails that passes there.
6. This command prints nothing. On `8116494` it matches only files that this plan changes or deletes:

   ```bash
   git grep -nIE 'org\.jetbrains\.kotlin\.jvm"|kotlin\.jvm\.gradle\.plugin|junit-bom:5\.11\.4|publish\.gradle\.plugin:0\.36\.0|"2\.3\.0"|"0\.8\.0"|git://github\.com|http://www\.apache\.org/licenses|The Apache License, Version 2\.0|java-version: "23"|[Bb]uilt with Kotlin 2\.2|Kotlin-2\.2-|KT-78620|Dokka versions in|no JDK 11 is involved|both library (convention )?plugins|Kotlin 2\.2\.0 writes|JvmJavaFloorIntegrationTest|JvmLevelSelectionIntegrationTest|JvmConfigurationCacheReuse|PublishedJvmVersionAttribute' -- . ':!docs/plans' ':!docs/dashboards' ':!CHANGELOG.md'
   ```

7. The `Release` workflow's rehearsal passes on this change's pull request. The change edits `release.yml` and the build
   scripts of `webtools-scraping` and `webtools-browser`, which that workflow watches. It rehearses those two modules.
   As long as their version is still `1.0.0a`, it warns that this version is on Maven Central already. It is no required
   check.

## Current state

### The baseline

The baseline is `8116494` on `master`. There:

| Suite | Cases |
|---|---|
| `build-logic`: `test`, `integrationTest`, `e2eTest`, `nonfunctionalTest` | 51, 52, 25, 4 (132) |
| `webtools-udp` | 711 (13 skipped) |
| `webtools-scraping` | 11 |
| `webtools-browser` | 5 (2 skipped) |
| `webtools-http` | 1459 |
| `webtools-feeds` | 328 (1 skipped) |

### The build today

- The tool versions stand twice: `settings.gradle.kts` lines 9 to 13 (Kotlin `2.2.0`,
  Dokka `2.3.0`) and `build-logic/build.gradle.kts` lines 13 to 17 (the same,
  Maven publish `0.36.0`, API validator `0.18.2`). JUnit `5.11.4` stands at line 24 of the latter and the foojay
  toolchain resolver `0.8.0` at line 17 of the former. `RootScriptsAgreementGatingTest` keeps the Kotlin and Dokka
  versions of the two scripts equal.
- `build-logic/src/main/kotlin/webtools.kotlin-jvm-library.gradle.kts` (82 lines) holds the Kotlin/JVM setup by hand:
  the Java floor, the test dependencies, the seven test tasks, `verifyJavaFloor`. It has no explicit API mode, no API
  dump and no static analysis. That is the cause of #104.
- `build-logic/src/main/kotlin/webtools.published-library.gradle.kts` is the publishing skeleton of all five modules.
  The cause of #122 is there: the licence at lines 32 to 34, the SCM connection at line 46 (its url at line 45).
- The cause of #131 is `JavaFloorScan.isCheckedClass` (`build-logic/src/main/kotlin/JavaFloorScan.kt:104-105`), which
  leaves out every class under `META-INF/versions/`.
- No module names a Kotlin floor. It holds today only because the compiler is `2.2.0`, the oldest release a consumer
  uses: the classes carry Kotlin metadata `2.2` and the modules ask for `kotlin-stdlib` `2.2.0`.
- `RootScriptsAgreementGatingTest` counts a module as published when its script applies `webtools.kotlin-jvm-library` or
  `webtools.kotlin-multiplatform-library`.
- The three JVM modules' main sources have 151 declarations that explicit API mode refuses: 134 with no visibility, 17
  with no stated type.
- `it.skrape:skrapeit:1.1.5` brings `ch.qos.logback:logback-classic:1.2.3` onto `webtools-scraping`'s runtime class
  path, and so to every application that uses it. Its three fetcher artifacts declare it, at runtime scope. R-1085 says
  that a library publishes no logging backend among its dependencies.
- 268 detekt findings stand in the three JVM modules under the framework's rules and the one override of
  [stage `static-analysis`](#stage-static-analysis): `webtools-udp` 71 in main and 196 in test sources,
  `webtools-scraping` 1 in main, `webtools-browser` none.

### The published modules

| Module | Version | Kind |
|---|---|---|
| `webtools-udp` | 2.1.0 | Kotlin/JVM |
| `webtools-scraping` | 1.0.0a | Kotlin/JVM |
| `webtools-browser` | 1.0.0a | Kotlin/JVM |
| `webtools-http` | 1.0.0a | Kotlin Multiplatform |
| `webtools-feeds` | 1.0.0 | Kotlin Multiplatform |

Each of these versions is tagged and released.

### Facts about the framework `1.2.0`

From its [README][fw-readme] and [CHANGELOG][fw-changelog] at the tag, unless another source is linked:

- The JVM library plugin brings explicit API mode, the API check (`apiDump` once, `apiCheck` in `check`), detekt, the
  test sets with JUnit, `kotlin-test` and Logback, the Java floor and the Kotlin floor. The publishing plugin brings the
  publication, the POM, the API reference and the checks of the published files. `verifyJavaFloor`, `verifyKotlinFloor`,
  `verifyNoLoggingBackend`, `verifyReleasableMetadata`, `verifyTestFixturesPublication`, `apiCheck`, detekt and
  `dokkaGeneratePublicationHtml` are part of `check`.
- `1.0.1`, "Fixed": `verifyJavaFloor` checks the classes under `META-INF/versions/`, except those in the folder of a
  release above the floor. `1.1.0`, "Added": `spartanBuild.kotlinFloor` and `verifyKotlinFloor`. `1.2.0`, "Added":
  `spartanBuild.testFixtures.publication`.
- "Unless the settings name a repository for plugins, Gradle looks for them on the Gradle Plugin Portal alone, and the
  framework is not there."
- "A JDK 21 compiles and tests the library, unless `javaToolchain` names another release. Gradle takes one it finds on
  the machine, and downloads one only in a build whose settings apply a toolchain resolver."
- `"2.2.0"` is the lowest Kotlin floor its Kotlin compiles for, and that Kotlin warns that the language version is
  deprecated.
- Its defaults, used here without stating them: licence `Apache-2.0`, the developer, the SCM forms, `blob/HEAD` source
  links, the style sheets of `docs/dokka/styles` and the files of `docs/brand` for the pages, `testSets.packageRoot`
  `com.spartanlabs.testing`, the JDK 21 toolchain, and `config/detekt/detekt.yml` as the library's own detekt file.
- It names no edition of Java's documentation for the API reference. Dokka then takes the one of the module's toolchain,
  so the links to Java's own types lead to Java 21's pages. Today's build names no toolchain, and Dokka's default is
  Java 11's.
- Logback stands on the tests' **runtime** class path only
  ([`TargetSeam.kt`](https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/build-base/src/main/kotlin/com/spartanlabs/build/TargetSeam.kt)).
- Its plugins are Java 17 classes ([CONTRIBUTING][fw-contributing]), so Gradle needs a JDK 17 or newer to run them.
  WebTools' stated range for Gradle, 17 to 26, stays true.
- detekt runs its default rules, then the framework's configuration, then the library's own file; a later one wins.
- The versions of its [catalog][fw-catalog] against this build's:

  | Tool | Today | Catalog `1.2.0` |
  |---|---|---|
  | Kotlin | `2.2.0` | `2.5.0` |
  | Dokka | `2.3.0` | `2.3.1` |
  | Maven publish plugin | `0.36.0` | `0.37.0` |
  | binary-compatibility validator | `0.18.2` | `0.18.2` |
  | detekt | none | `2.0.0-alpha.7` |
  | JUnit BOM | `5.11.4` in `build-logic`, none in the modules | `5.14.5` |
  | Logback (tests of the JVM modules) | `1.5.6` | `1.6.8` |
  | foojay toolchain resolver | `0.8.0` | `1.0.0`, stated in the settings, not in the catalog |

  The catalog names no multiplatform plugin.

## Assumptions

| Assumption | If it is false |
|---|---|
| Maven Central serves the framework's `1.2.0` to every machine and runner that builds WebTools | The build stops in its settings script, since the catalog comes from there |
| The shared release rehearsal accepts the new POM values and the files the framework publishes. It checks each POM's name, description, url, licence name, developer name and SCM url, and that the jar, the sources jar and the javadoc jar are there ([`library-rehearse.yml`](https://github.com/SpartanLaboratories/.github/blob/main/.github/workflows/library-rehearse.yml)) | Fix what it names. It is no required check |
| No application relies on the Logback that `skrapeit` brought through `webtools-scraping` | It declares its own backend; the CHANGELOG says so |
| Gradle finds or can download a JDK 21 wherever the JVM modules are built | Gradle names the missing toolchain. Install one, or name it in `org.gradle.java.installations.paths` |

## Non-goals

- Publishing a module. No stage edits a version either; the landing sets the new ones.
- `webtools-http`, `webtools-feeds` and the common checks on the framework, which has no multiplatform plugin yet
  (#129).
- A catalog for the libraries' dependencies (the rest of #108). No dependency of a published module changes its version.
- The system type and adoption state of the other 12 systems (the rest of #116), and the state boards themselves.
- A CI job that runs `check` ([#58](https://github.com/SpartanLaboratories/WebTools/issues/58)).
- Splitting the large classes of `webtools-udp`; detekt for the multiplatform modules and for `build-logic`.
- The organization rules that name WebTools' floor as their example; they stand in another repository.
- The follow-up `floor-scan-message` of
  [`47-java-23-bytecode/impact.md`](../55-http-client-stack/47-java-23-bytecode/impact.md), section 6: the scan's
  message for a non-numeric version stays as it is.

## Design

The one system here is the Gradle build.

- The framework gives each JVM module its compilation, its checks and tests, and its publication.
- `webtools.kotlin-jvm-library` applies the framework's two plugins and holds the values the three JVM modules share.
- The multiplatform modules keep WebTools' conventions, which now state the Kotlin floor.
- `WebToolsBuild` holds the two floors, for both kinds of module.
- One catalog, the framework's, names the tools' versions.

```mermaid
flowchart LR
    settings["both settings scripts"] -- "build-catalog 1.2.0" --> fw["framework plugins<br>build-jvm-library, build-publishing"]
    jvm["webtools-udp, -scraping, -browser"] --> jvmconv["webtools.kotlin-jvm-library"]
    jvmconv --> fw
    mpp["webtools-http, -feeds"] --> mppconv["webtools.kotlin-multiplatform-library"]
    mppconv --> pub["webtools.published-library"]
    jvmconv --> floors["WebToolsBuild<br>Java floor, Kotlin floor"]
    mppconv --> floors
    check["*-commoncheck"] --> common["webtools.kotlin-common-check"]
    root["root script"] -- "apply false" --> fw
    root --> dokka["Dokka aggregate"]
```

| What, in a JVM module | Today | After |
|---|---|---|
| JDK that compiles and tests | the one that runs Gradle | framework: a JDK 21 toolchain |
| Java floor 11, `-Xjdk-release` | convention | framework, from `WebToolsBuild.JAVA_FLOOR` |
| Kotlin floor 2.2.0 and its check | none | framework, from `WebToolsBuild.KOTLIN_FLOOR`; `verifyKotlinFloor` |
| Explicit API mode, API dump check | none | framework |
| detekt | none | framework, with `config/detekt/detekt.yml` |
| The seven test-set tasks, JUnit Platform, `kotlin.test` | convention, `WebToolsBuild` | framework |
| Logback for tests | `testImplementation`, `1.5.6` | framework: `testRuntimeOnly`; `webtools-udp` also declares it for compilation |
| Maven Central upload and signing | `webtools.published-library` | framework |
| Themed pages, "View source" links, KDoc required, warnings fail | `webtools.published-library` | framework, with the convention's footer |
| Java-floor, logging-backend and release-metadata checks | `verifyJavaFloor` of `build-logic`, no other | framework, all three |

### The framework and where its version stands

- The framework's version stands in one line of `settings.gradle.kts` and in the same line of
  `build-logic/settings.gradle.kts`: the import of its catalog as `spartan`
  (`io.github.spartanlaboratories:build-catalog:1.2.0`). `RootScriptsAgreementGatingTest` holds the two equal and each
  present once.
- `settings.gradle.kts` names `mavenCentral()` and `gradlePluginPortal()` for plugins, `mavenCentral()` for
  dependencies, and the foojay resolver `1.0.0`. The root script's `repositories` block goes. Those of
  `webtools.published-library` and `webtools.kotlin-common-check` stay with the conventions they serve.
- The root script applies the framework's two plugins with `apply false` and Dokka by catalog alias. The two `apply
  false` lines replace the two Kotlin lines, and both are needed: without them the root and the modules load the plugins
  in different class loaders, and configuration stops with the framework's message "Dokka cannot see the module's Kotlin
  plugin …".
- `build-logic/build.gradle.kts` depends on the plugins' marker artifacts, each version from the catalog. The
  multiplatform plugin's version is the catalog's `kotlin`. JUnit's BOM is the catalog's.
- `gradle.properties` stays as it is: the build needs no larger heap.

Options that do not fit:

- A `gradle/libs.versions.toml` for the tools: they are the framework's versions, and a second place for them could
  drift. #108 keeps the libraries' dependencies.
- The framework's plugins applied in each module script: the values the three modules share would stand three times.
- A new name for the JVM convention: the gate and the release process know a published module by the convention it
  applies, and the name says what it is.

### The conventions

| Convention | After |
|---|---|
| `webtools.kotlin-jvm-library` | 21 lines: the framework's two plugins and one `spartanBuild` block with the shared values (`javaFloor`, `kotlinFloor`, the repository's address, the inception year, the footer) |
| `webtools.kotlin-multiplatform-library` | as today, plus a region "kotlin floor": `coreLibrariesVersion`, `languageVersion` and `apiVersion` from `WebToolsBuild.KOTLIN_FLOOR`. It takes over the full explanation of the Java floor, which stood in the JVM convention |
| `webtools.published-library` | the skeleton of the multiplatform modules only, until #129. Its POM values equal the framework's |
| `webtools.kotlin-common-check` | one comment's version number. No Kotlin floor: these modules publish nothing, and a stdlib `2.2.0` does not link for `js` under Kotlin `2.5.0` |
| `WebToolsBuild` | gains `KOTLIN_FLOOR`; KDoc that named both library plugins names the one that still uses the member |

A module script states `spartanBuild { pom { name = …; description = … } }` in place of
`mavenPublishing { coordinates(…); pom { … } }`. The coordinates are the group, the project name and the version, the
same as today. POM names, descriptions and versions stay.

- `webtools-udp` keeps its port lock and adds `testImplementation(spartan.logback.classic)`: 17 of its test files use
  Logback's own classes, and the framework puts Logback on the runtime class path only.
- `webtools-scraping` excludes `ch.qos.logback` from `skrapeit`, so that `verifyNoLoggingBackend` passes and the module
  meets R-1085. The `slf4j-api` `2.0.13` that the module publishes does not use a backend as old as Logback `1.2.3`, so
  nothing is logged through it today either; only slf4j's warning lines about it end. An application that wants log
  output declares its own backend.

Option that does not fit: Logback kept, with `verifyNoLoggingBackend` switched off for the module. R-1085 rules a
published backend out, and every application would have to exclude it for itself.

### The floors

- **Java 11**, as before. The framework sets it in the JVM modules and the multiplatform convention in the other two,
  both from `WebToolsBuild.JAVA_FLOOR`. The JVM modules compile and test on a JDK 21, the multiplatform ones on the JDK
  that runs Gradle.
- **Kotlin 2.2.0** for all five modules, from `WebToolsBuild.KOTLIN_FLOOR`. It keeps what they promise today: the README
  says "Built with Kotlin 2.2", their classes carry Kotlin metadata 2.2, they ask for `kotlin-stdlib` `2.2.0`, and
  MyGameTools compiles against WebTools with Kotlin 2.2.0.
- `verifyKotlinFloor` guards the JVM modules. No check of that kind guards the multiplatform ones;
  `PublishedFloorsIntegrationTest` holds their convention to it.
- The compiler's warning "Language version 2.2 is deprecated …", once per compilation, stays. A later Kotlin will drop
  that language version; the floor then has to rise with the framework release that brings it.

Options that do not fit:

- `"2.3.0"`: it ends the warning, but has every consumer resolve `kotlin-stdlib` `2.3.0`, a newer release than
  MyGameTools' own compiler, and nothing here needs it.
- No floor: the classes would be of language version 2.5, which shuts out every consumer below Kotlin 2.4.

### Explicit API mode and the dumps

- Every reported declaration gets `public`, because Kotlin's default already made it public and consumers may use it.
  None becomes `internal`. The 17 with no stated type get the type they have. The change is 129 edited lines in 21
  files, none added or removed.
- No seam is opened, closed or moved to another stability tier (R-131, R-132). `ReliableSendFailure` stays
  `public abstract`: its KDoc says why.
- The dumps are written once with `./gradlew apiDump`, in an invocation of its own: in one invocation with `check`,
  `apiCheck` would read a file before it is written. They are committed.
- `webtools-udp`'s dump holds the protected and open members of `MultiConnectionUDPServer`, which MyGameTools'
  `GameServer` subclasses.
- Explicit API mode covers main source sets only.

### The Java-floor scan

A class under `META-INF/versions/N/` is left out only when `N` is above the floor. Every other class is checked, a class
in a folder that names no release included. The rule equals the framework's own, so all five modules are held to the
same one.

The scan leaves with #129 and is corrected all the same: until then it is the only check that holds the jars of
`webtools-http` and `webtools-feeds` to the Java floor.

### The published POM

Licence `Apache-2.0`, `https://www.apache.org/licenses/LICENSE-2.0.txt`, distribution `repo`; SCM connection
`scm:git:https://github.com/SpartanLaboratories/WebTools.git`; SCM url without its trailing slash. The framework writes
them for the JVM modules, `webtools.published-library` states the same for the multiplatform ones, and
`PublishingConventionIntegrationTest` expects them for both. POMs already published keep the old address: a published
POM cannot be changed.

### The build's own tests

- A test goes where the framework proves the same thing of its own plugin at `1.2.0`. Kept, it would test the
  framework a second time.
- What tests WebTools' own conventions and scripts stays. Of the 18 classes that start nested builds, 14 stay, and one
  is new.
- The new one is `PublishedFloorsIntegrationTest`. It is the only check that fails when a convention stops passing one
  of the two floor constants on.

### Static analysis

detekt runs in the three JVM modules with its default rules, the framework's configuration and a new
`config/detekt/detekt.yml`, which changes one thing: `MaxLineLength` leaves comment lines alone, since a KDoc table row
cannot wrap.

- A local finding is fixed in the code, with the same behaviour.
- A finding about the size or shape of a class or function is suppressed at its declaration with `@Suppress("<Rule>")`.
  The annotation has source retention, so no class file and no page changes.
- There is no baseline file, and no rule is loosened but the one above.

Options that do not fit:

- A baseline file: it hides findings from the reader of the code.
- Splitting the large classes here: it is a redesign of protocol code inside a build change.

### The build's system type and adoption state

In the terms of R-151, which R-1341 has the state boards record. **Type: Build. State: augmented**, in place of today's
**declined** ([the roadmap's `consequences.md`, section 3][roadmap-adoption]: WebTools "waits for units 4 and 7"). The
three JVM modules build on the framework, and WebTools adds code of its own in `build-logic` and in the root script.
Every addition has the augmentation class **planned**, because the framework has each on its
[roadmap][roadmap-units]:

| Addition | Where in WebTools | The framework's unit | Leaves with |
|---|---|---|---|
| The multiplatform library convention, with its publishing skeleton, the check of the Java floor, the Kotlin floor and the test tasks of each set | `webtools.kotlin-multiplatform-library`, `webtools.published-library`, `VerifyJavaFloor`, `JavaFloorScan` and the rest of `build-logic/src/main` | 12 `multiplatform-library-plugin` (framework #15) | #129 |
| The compile check of shared code | `webtools.kotlin-common-check` | 12 | #129 |
| The aggregated API reference, the root's `apply false` lines and the copy of the theme | the root script, `docs/dokka/styles`, `docs/brand` | 19 `library-root` (framework #17, #18) and 17 `organization-theme` (framework #22) | 20 `roots-adopt` |

## File-by-file changes

**Failure paths.** The new function `marker` is total: the catalog's accessor fails the configuration when an alias is
missing. `JavaFloorScan.versionedRelease` and `isCheckedClass` are total; `classFiles` keeps its `Result`.
`HandshakeWireFormat.registeredProtocolVersion` stays total, `null` for a reply that names no canonical version.
`ReliableReorderBuffer.deliverAndDrain` and the wire codecs keep their contracts. The changed harness functions of
`build-logic`'s tests throw `IllegalArgumentException` for a blank argument, a programmer error. A missing toolchain,
catalog or plugin fails the build with Gradle's own message.

**Logging.** No log event is added, changed or removed. The wrapped log lines keep their text, level and arguments. The
framework logs what it registers at INFO.

| id | name | brief | kind | steps |
|---|---|---|---|---|
| `java-floor-scan` | The Java-floor scan | The Java-floor check also holds the versioned classes that Java 11 loads | work | |
| `framework-build` | The build on the framework | The three JVM modules build on the organization's framework, and the whole build takes its tools | work | `settings: the framework's catalog and the build's settings`; `conventions: the conventions and constants`; `modules: the root's and the modules' scripts`; `public-api: visibility, types and the API dumps`; `build-tests: the build's own tests`; `workflows: the JDK of the workflows` |
| `static-analysis` | Static analysis | The three JVM modules pass static analysis with no change of behaviour | work | `configuration: the override file`; `udp-main: the UDP module's sources`; `udp-tests: the UDP module's tests`; `scraping: the scraping module` |
| `texts` | The README, the site and the changelog | The README, the project site and the changelog describe the new build | work | |
| `published-files` | The published files | The published files differ from before only where intended, and an older compiler reads them | check | `publications: both sets published locally`; `comparison: the files against the baseline's`; `consumer: a consumer on Kotlin 2.2.0` |

The branch builds at the end of each stage. All stages land in one pull request. A comment whose code stays is kept,
also where a block below does not show it.

### Stage `java-floor-scan`

It changes `build-logic` alone, on today's build.

**Tests at its end:** `./gradlew :build-logic:test` (53 cases) and `./gradlew verifyJavaFloor`.

#### `build-logic/src/main/kotlin/JavaFloorScan.kt`

After `MULTI_RELEASE_PREFIX` (line 41):

```kotlin
    // A Java release as the JAR specification writes one in a folder's name: no sign and no leading zero.
    //language=RegExp
    private val RELEASE_FOLDER: Regex = Regex("[1-9][0-9]*")
```

In the KDoc of `classFiles`, the two sentences on what counts (lines 51 and 52) become:

```kotlin
     * An entry counts when its name ends in `.class`, unless it stands in the folder of a release above
     * the floor under `META-INF/versions/`: only a runtime of that release or newer loads it. A class in
     * the folder of a release at or below the floor counts, and so does one in a folder there that names no
     * release, whether or not the jar is marked `Multi-Release`.
```

`isCheckedClass` (lines 104 and 105) is replaced by:

```kotlin
    // Java release = class-file major - 44, the inverse of WebToolsBuild.classFileMajor.
    private fun isCheckedClass(entryName: String, maxMajor: Int): Boolean {
        val release = versionedRelease(entryName)
        return entryName.endsWith(".class") && (release == null || release <= maxMajor - 44)
    }

    // The Java release of the folder under META-INF/versions/ that holds the entry; null for an entry outside
    // META-INF/versions/, straight under it, or in a folder there whose name is no release or too large for an Int.
    private fun versionedRelease(entryName: String): Int? =
        entryName.takeIf { it.startsWith(MULTI_RELEASE_PREFIX) }
            ?.removePrefix(MULTI_RELEASE_PREFIX)
            ?.substringBefore('/', missingDelimiterValue = "")
            ?.takeIf(RELEASE_FOLDER::matches)
            ?.toIntOrNull()
```

`scanJar` and `scanDirectory` pass `maxMajor` to `isCheckedClass`. The comment "Java release = class-file major - 44" in
`violation` moves to `isCheckedClass`, as shown.

#### `build-logic/src/main/kotlin/VerifyJavaFloor.kt`

In the class KDoc, the first item of the list loses ", ignoring `META-INF/versions/` entries" (lines 20 and 21), and a
paragraph follows the list:

```kotlin
 * - a class in one of [jars] has a class-file major version above the floor's (55 for Java 11);
```

```kotlin
 * Classes under `META-INF/versions/` are held to the floor too, except those in the folder of a release
 * above it, which only a runtime of that release or newer loads.
```

The KDoc of `jars` (line 38):

```kotlin
    /**
     * The jars the module builds; every `.class` entry is checked, except those under `META-INF/versions/` in the
     * folder of a release above the floor.
     */
```

The sentence that says which convention wires the task changes in the next stage.

#### `build-logic/src/test/kotlin/…/component/webtools/buildlogic/JavaFloorScanComponentTest.kt`

The case `entries under META-INF versions are not checked` is replaced by the three of the
[test plan](#test-plan).

### Stage `framework-build`

**Tests at its end:**

1. `./gradlew :build-logic:test :build-logic:integrationTest :build-logic:e2eTest :build-logic:nonfunctionalTest` (53,
   40, 25 and 3 cases).
2. `./gradlew apiDump`, in an invocation of its own, and the three new dumps committed.
3. `./gradlew check -x detekt -x detektMain -x detektTest`.

#### `settings.gradle.kts`

The whole file. The opening line and the closing brace of its three blocks stay at column 0, because `build-logic`'s
tests read the blocks as text. The `include(…)` line is unchanged.

```kotlin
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
```

#### `build-logic/settings.gradle.kts`

In `dependencyResolutionManagement`, after the `repositories` block:

```kotlin
    // The build framework's version, equal to the root settings' line; RootScriptsAgreementGatingTest checks it.
    versionCatalogs { create("spartan") { from("io.github.spartanlaboratories:build-catalog:1.2.0") } }
```

#### `build-logic/build.gradle.kts`

Before `dependencies`, and the block's first entries:

```kotlin
// The marker artifact of a plugin of the catalog, as a dependency.
fun marker(plugin: Provider<PluginDependency>): Provider<String> =
    plugin.map { "${it.pluginId}:${it.pluginId}.gradle.plugin:${it.version}" }

dependencies {
    // Plugin marker artifacts, so the convention plugins can apply these by id with no version. Every version is the
    // build framework's: its catalog names all but the multiplatform plugin, whose version is Kotlin's. The JVM library
    // plugin brings the Kotlin/JVM plugin.
    implementation(marker(spartan.plugins.build.jvm.library))
    implementation(marker(spartan.plugins.build.publishing))
    implementation(spartan.versions.kotlin.map { "org.jetbrains.kotlin.multiplatform:org.jetbrains.kotlin.multiplatform.gradle.plugin:$it" })
    implementation(marker(spartan.plugins.dokka))
    implementation(marker(spartan.plugins.vanniktech.maven.publish))
    implementation(marker(spartan.plugins.binary.compatibility.validator))
```

The test dependencies: the BOM becomes `testImplementation(platform(spartan.junit.bom))`, and in the comment above, "No
version catalog: literal coordinates." becomes "JUnit's version is the build framework's too." The other lines and the
BouncyCastle dependency stay.

Two comments and one input list further down:

```kotlin
// The checks copy the module's files into their generated builds and read the repository's root
// settings.gradle.kts and build.gradle.kts for their pluginManagement, plugins, dependencyResolutionManagement, dokka
// and allprojects blocks, so all of them are inputs of the task. A directory is declared as a fileTree (inputs.dir
// fails the task when the directory is missing).
```

```kotlin
// The Level 1 gate compares the root scripts with this build's settings, the modules' build files and the two
// workflows, so the files it reads are inputs of the tasks that run it. It finds them through the same property as
// the end-to-end checks.
```

In `readsRootScripts`, the input `"build.gradle.kts"` becomes `"settings.gradle.kts"`.

#### `build-logic/src/main/kotlin/webtools.kotlin-jvm-library.gradle.kts`

The whole file:

```kotlin
// Convention plugin: a published Kotlin/JVM library module on the organization's build framework
// (SpartanLabsBuildFramework). The framework's JVM library plugin compiles the module in explicit API mode, checks its
// API dump, runs detekt and registers the test tasks; its publishing plugin renders the API reference, publishes to
// Maven Central and checks the published files. Here stand the values the JVM modules share; the framework's defaults
// hold for the rest. A module adds its dependencies (api(slf4j-api) included), its POM name and description in
// spartanBuild { pom { } }, its own version where it has one and any configuration that belongs to it alone (for
// example webtools-udp's UDP-port lock), and commits its API dump (api/<Gradle project name>.api). Its coordinates are
// its group, its project name and its version.

plugins {
    id("io.github.spartanlaboratories.build.jvm-library")
    id("io.github.spartanlaboratories.build.publishing")
}

spartanBuild {
    javaFloor = WebToolsBuild.JAVA_FLOOR
    kotlinFloor = WebToolsBuild.KOTLIN_FLOOR
    repository { url = "https://github.com/SpartanLaboratories/WebTools" }
    pom { inceptionYear = "2026" }
    apiDocs { footer = "&copy; 2026 Spartan Laboratories" }
}
```

#### `build-logic/src/main/kotlin/webtools.kotlin-multiplatform-library.gradle.kts`

- Add `import org.jetbrains.kotlin.gradle.dsl.KotlinVersion` after the `JvmTarget` import.
- The head comment (lines 7 to 16); the two lines on Kotlin Gradle plugin 2.2.0 and KT-78620 go:

```kotlin
// Convention plugin: a published Kotlin Multiplatform library with a single jvm() target. Applies the
// multiplatform plugin, webtools.published-library and binary-compatibility-validator; compiles for
// consumers from the Kotlin floor on (WebToolsBuild.KOTLIN_FLOOR); compiles the jvm target to the Java
// floor (WebToolsBuild.JAVA_FLOOR), declares that floor as the TargetJvmVersion attribute and guards it
// with verifyJavaFloor in check; adds the shared test dependencies, JUnit
// Platform, the seven level test tasks over the jvm test compilation and a lifecycle `test` task. Each
// module adds explicitApi(), its own dependencies, its coordinates, its POM name and description, and
// commits its ABI dump (api/<Gradle project name>.api).
// Declares no second JVM-based target: a second one moves the ABI dump to api/<target>/.
```

- A new region before "jvm target":

```kotlin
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
```

- The comment that opens the region "jvm target" (lines 26 to 28):

```kotlin
// Every published class is Java 11 bytecode (class-file major 55) built against the Java 11 API, on
// whatever JDK runs the build. jvmTarget lowers the class-file version only: a JDK 21 call such as
// MutableList.removeFirst() still compiles, to a method Java 11 to 20 lacks, so -Xjdk-release limits
// the API too. The flag fails without jvmTarget set to the same value, because the Kotlin Gradle
// plugin always passes its own -jvm-target. A multiplatform jvm() target has no JavaCompile task, so
// there are no Java compatibility settings to match. -Xjdk-release is an experimental flag that
// Kotlin does not promise on every JDK distribution; verifyJavaFloor is the backstop.
```

#### `build-logic/src/main/kotlin/webtools.published-library.gradle.kts`

- The head comment's first five lines:

```kotlin
// Convention plugin: the Maven Central publishing skeleton of the Kotlin Multiplatform modules, applied
// by webtools.kotlin-multiplatform-library. Per-module coordinates(...) and pom { name / description }
// stay in each module.
// Applies vanniktech, declares mavenCentral(), publishes to Central and signs every publication. Its POM
// values are the ones the build framework writes for the Kotlin/JVM modules.
// This plugin applies Dokka and themes it; the library plugin sets the platform with its Dokka javadoc jar.
```

- In the POM:

```kotlin
                name.set("Apache-2.0")
                url.set("https://www.apache.org/licenses/LICENSE-2.0.txt")
                distribution.set("repo")
```

```kotlin
            url.set("https://github.com/SpartanLaboratories/WebTools")
            connection.set("scm:git:https://github.com/SpartanLaboratories/WebTools.git")
```

#### `build-logic/src/main/kotlin/webtools.kotlin-common-check.gradle.kts`

Line 36: "it is still a warning in 2.4.21" becomes "it is still a warning in 2.5.0".

#### `build-logic/src/main/kotlin/WebToolsBuild.kt`

After `JAVA_FLOOR`:

```kotlin
    /**
     * The Kotlin release every published WebTools artifact promises to those who compile against it: its classes carry
     * the metadata of that language version and it asks for that release of `kotlin-stdlib`. Both library convention
     * plugins read this one constant.
     */
    const val KOTLIN_FLOOR: String = "2.2.0"
```

KDoc that follows:

```kotlin
    /**
     * The task name `verifyJavaFloor`, registered by the multiplatform library plugin and wired into `check`. The build
     * framework gives the Kotlin/JVM modules a task of the same name.
     */
```

- `DOKKA_PUBLICATION_TASK`, the second and third lines of its KDoc: "javadoc jar. The multiplatform library plugin
  passes it to `JavadocJar.Dokka(...)`; the root project, the CI job and the Pages workflow run the same task."
- `registerLevelTasks`, `@param classesDirs`: "the compiled test classes to scan, for example the `output.classesDirs`
  of a `jvm()` target's test compilation."
- `registerVerifyJavaFloor`, `@param jars`: the example becomes
  `project.files(project.tasks.named<Jar>("jvmJar").flatMap { it.archiveFile })`.
- `registerVerifyJavaFloor`, `@param runtimeClasspath`: "the module's resolved runtime classpath, for example the
  `runtimeDependencyFiles` of a `jvm()` target's main compilation."

In `VerifyJavaFloor.kt`, the last paragraph of the class KDoc reads "… and the multiplatform library plugin wires it
into `check`." in place of "… and both library plugins wire it into `check`."

#### `build.gradle.kts`

The head comment (lines 1 to 11):

```kotlin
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
```

The `plugins` block:

```kotlin
plugins {
    // The build framework's two plugins stand here, applied to nothing, so that the root and the modules share ONE
    // plugin classloader with them and with the Kotlin, Dokka and detekt plugins they bring (Gradle issues 25616 and
    // 35117). Without them every build stops at configuration: Dokka, applied here, would sit in the root classloader
    // and could not see a module's Kotlin plugin, which would sit in the module's own.
    alias(spartan.plugins.build.jvm.library) apply false
    alias(spartan.plugins.build.publishing) apply false
    alias(spartan.plugins.dokka)
}
```

`repositories { mavenCentral() }` and its two comment lines go. The rest stays.

#### The three module scripts

In each, `mavenPublishing { … }` becomes `spartanBuild { pom { … } }`, with the same name and description:

```kotlin
// webtools-udp/build.gradle.kts
spartanBuild {
    pom {
        name = "WebTools UDP"
        description = "A multi-client UDP connection layer with a NAT-traversal handshake."
    }
}
```

```kotlin
// webtools-scraping/build.gradle.kts
spartanBuild {
    pom {
        name = "WebTools Scraping"
        description = "Connector - open and read a URL line by line, plus one-shot get/skrape/image-download helpers."
    }
}
```

```kotlin
// webtools-browser/build.gradle.kts
spartanBuild {
    pom {
        name = "WebTools Browser"
        description = "WebViewer - headless-browser screenshots via Selenium."
    }
}
```

`webtools-udp/build.gradle.kts`, the head comment's last three lines and one dependency:

```kotlin
// Runtime dependencies: slf4j-api only, declared below as an api dependency; compilation, checks, test
// tasks and publication come from the build framework, through the webtools.kotlin-jvm-library
// convention plugin in build-logic.
```

```kotlin
    // The tests read log events through Logback's own classes, which the build framework puts on their runtime
    // classpath only.
    testImplementation(spartan.logback.classic)
```

`webtools-scraping/build.gradle.kts`, the `skrapeit` line:

```kotlin
    // skrapeit's fetchers bring Logback, which the application chooses, not this library.
    implementation("it.skrape:skrapeit:1.1.5") { exclude(group = "ch.qos.logback") }
```

#### Visibility and types of the public API

`public` is added to each declaration explicit API mode reports, on the line it stands on.

| Module | File (below `src/main/kotlin/com/spartanlabs/webtools/<module>/`) | Edited lines |
|---|---|---|
| browser | `WebViewer.kt` | 5 |
| scraping | `Connector.kt` | 12 |
| udp | `Admission.kt` | 3 |
| udp | `Connection.kt` | 17 |
| udp | `DatagramType.kt` | 3 |
| udp | `DeliveryMode.kt` | 1 |
| udp | `DisconnectReason.kt` | 1 |
| udp | `General.kt` | 1 |
| udp | `HandshakeRefusedException.kt` | 1 |
| udp | `HandshakeWireFormat.kt` | 11 |
| udp | `IncompatibleProtocolException.kt` | 3 |
| udp | `LinkQuality.kt` | 1 |
| udp | `MultiConnectionUDPClient.kt` | 17 |
| udp | `MultiConnectionUDPServer.kt` | 19 |
| udp | `ReliableMessageTooLargeException.kt` | 1 |
| udp | `ReliableSendFailure.kt` | 1 |
| udp | `ReliableWindowFullException.kt` | 1 |
| udp | `TransportWireFormat.kt` | 13 |
| udp | `UDPConnection.kt` | 1 |
| udp | `UDPSendReceiveServer.kt` | 8 |
| udp | `UdpChannel.kt` | 9 |

The 17 declarations that also get their type:

| Type | Declarations |
|---|---|
| `String` | `HandshakeWireFormat.HANDSHAKE_VERB`, `REGISTERED_REPLY`, `REFUSED_REPLY` |
| `Int` | `MultiConnectionUDPServer.COMMON_LISTEN_PORT`, `MAX_UDP_PAYLOAD_BYTES`, `MIN_RECEIVE_BUFFER_BYTES`, `DEFAULT_RECEIVE_BUFFER_BYTES`; `TransportWireFormat.FRAMED_PROTOCOL_VERSION`; `UdpChannel.DEFAULT_MAX_RELIABLE_MESSAGE_BYTES`, `MAX_RELIABLE_MESSAGE_BYTES` |
| `Long` | `MultiConnectionUDPServer.DISABLED_IDLE_TIMEOUT`, `DEFAULT_REPEATED_WARNING_WINDOW_MILLIS`, `DISABLED_REPEATED_WARNING_WINDOW`; `TransportWireFormat.DEFAULT_KEEPALIVE_INTERVAL_MILLIS`, `DEFAULT_PROBE_INTERVAL_MILLIS`, `MIN_PROBE_INTERVAL_MILLIS` |
| `Connector` | `Connector.iterator()`, as `public operator fun iterator(): Connector = this` |

New files, written by `apiDump`: `webtools-udp/api/webtools-udp.api` (291 lines),
`webtools-scraping/api/webtools-scraping.api` (18) and `webtools-browser/api/webtools-browser.api` (13).

#### `build-logic`'s tests

All paths are below `build-logic/src/test/kotlin/com/spartanlabs/testing/`. The cases are in the
[test plan](#test-plan).

- **Deleted:** `integration/…/JvmJavaFloorIntegrationTest.kt`, `JvmLevelSelectionIntegrationTest.kt`,
  `PublishedJvmVersionAttributeIntegrationTest.kt` and
  `nonfunctional/…/JvmConfigurationCacheReuseNonFunctionalTest.kt`.
- **New:** `integration/webtools/buildlogic/PublishedFloorsIntegrationTest.kt`.
- **The harness**, `support/webtools/buildlogic/SampleProject.kt`:
  - A constant in the script templates, applied in a `plugins { }` block of the generated settings scripts of the single
    projects, the composite and the two fixtures consumers, since their Kotlin/JVM project now compiles on a JDK 21:

    ```kotlin
    // The settings line with which a generated build finds or downloads the JDK 21 its Kotlin/JVM project compiles and
    // tests on.
    private const val TOOLCHAIN_RESOLVER: String = "id(\"org.gradle.toolchains.foojay-resolver-convention\") version \"1.0.0\""
    ```

  - The composite's settings also name `mavenCentral()` and `gradlePluginPortal()` in `pluginManagement { repositories
    { } }`, after `includeBuild("build-logic")`, and `mavenCentral()` in `dependencyResolutionManagement`.
  - `GREETER`: `public class Greeter` with `public fun greet`.
  - The composite's JVM module script has, in place of `mavenPublishing { coordinates(…); pom { … } }`:

    ```kotlin
    spartanBuild {
        pom {
            name = "Sample JVM library"
            description = "A TestKit end-to-end sample."
        }
    }
    ```

  - `DOKKA_AGGREGATION_GENERATED_DEPENDENCIES` loses its `repositories { mavenCentral() }` line.
  - New signatures; each argument is `require`d non-blank, and each generated settings script is the given blocks in
    order, each `trimEnd`ed, then `rootProject.name` and `include`, joined by a blank line:

    ```kotlin
    fun dokkaAggregationComposite(
        rootProjectName: String,
        rootPluginManagement: String,
        rootSettingsPlugins: String,
        rootDependencyResolution: String,
        rootPlugins: String,
        rootDokka: String,
    ): SampleProject

    fun fixturesWiringRoot(rootPluginManagement: String, rootDependencyResolution: String, rootBuildScript: String): SampleProject
    ```

  - `kotlinJvm` writes no test file. `JVM_COMPONENT_TEST_CLASS`, `JVM_INTEGRATION_TEST_CLASS` and their two sources go.
  - KDoc follows: `UNLEVELED_TEST_CLASS` names the multiplatform sample alone; `kotlinJvm` says "It holds no test: the
    build framework's own tests cover the test tasks it registers."; `includedBuildComposite` names
    `spartanBuild { pom }` for the JVM module; the two fixtures consumers say that their settings apply the toolchain
    resolver.

#### Workflows

`java-version: "23"` becomes `"21"` in `.github/workflows/ci.yml:33`, `pages.yml:36` and `release.yml:51`: the runner
has the JDK 21 that the JVM modules compile on, and downloads none. No job is added and no workflow changes its shape.

`ci.yml`, the comment at lines 31 and 32:

```yaml
          # The JDK that runs Gradle, which accepts 17 to 26 (the README's Java floor section). It also compiles and
          # tests the Kotlin/JVM modules, found on the machine instead of downloaded. It does not set the published
          # bytecode: every module compiles to WebToolsBuild.JAVA_FLOOR (11).
```

### Stage `static-analysis`

**Tests at its end:** `./gradlew check`. It runs `apiCheck`, so it shows that no dump changes; no `*.api` file differs
from the previous stage's.

Line numbers in this stage are those of `8116494`. The previous stage adds and removes no line in these files. A finding
that a wrap or an edit creates is treated by the same two rules.

#### `config/detekt/detekt.yml` (new)

```yaml
# Only the overrides live here: detekt's default rules and the build framework's own configuration hold for the rest.
# MaxLineLength leaves comment lines alone: a KDoc table row cannot wrap.
style:
  MaxLineLength:
    excludeCommentStatements: true
```

It is for the KDoc table rows at `DatagramType.kt:25`, `HandshakeWireFormat.kt:35-36` and `TransportWireFormat.kt:17`.

#### Main sources: suppressed at the declaration

Files are below `webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/`, unless the path says otherwise. Each
declaration gets one `@Suppress`, after its KDoc; none of them has one today.

| Declaration | Annotation |
|---|---|
| `webtools-scraping`, `Connector.kt:42`, class `Connector` | `@Suppress("TooManyFunctions")` |
| `Connection.kt:25`, interface `Connection` | `@Suppress("TooManyFunctions")` |
| `HandshakeCoordinator.kt:91`, class `HandshakeCoordinator` | `@Suppress("TooManyFunctions", "LongParameterList")` |
| `MultiConnectionUDPClient.kt:184`, class `MultiConnectionUDPClient` | `@Suppress("TooManyFunctions", "LongParameterList")` |
| `UDPConnection.kt:28`, class `UDPConnection` | `@Suppress("TooManyFunctions")` |
| `ReliableChannelEngine.kt:37`, class `ReliableChannelEngine` | `@Suppress("LongParameterList")` |
| `HandshakeCoordinator.kt:179`, `classify`, and `MultiConnectionUDPClient.kt:590`, `receiveLoop` (each is the one switch over the datagram types) | `@Suppress("CyclomaticComplexMethod", "LongMethod")` |
| Guard clauses: `HandshakeCoordinator.kt:374` `admitAndRegister`, `:429` `deliverData`, `:612` `sendReliable`; `MultiConnectionUDPClient.kt:568` `sendReliable`; `RepeatedWarningLimit.kt:90` `holdBack` | `@Suppress("ReturnCount")` |
| `ReliableSendFailure.kt:15`, class `ReliableSendFailure`, abstract by design | `@Suppress("AbstractClassCanBeConcreteClass")` |

#### Main sources: fixed

| Rule | Places | Treatment |
|---|---|---|
| `ReturnCount`, `AvoidReferentialEquality` | `HandshakeWireFormat.kt:110`, `:114` | the body below |
| `LoopWithTooManyJumpStatements` | `ReliableReorderBuffer.kt:90` | the loop below |
| `MagicNumber` | `HandshakeCoordinator.kt:237, 250, 442`; `MultiConnectionUDPClient.kt:658, 679, 698`; `ReliableWireFormat.kt:85, 86, 103, 118, 119, 144, 162, 163, 167, 171, 178`; `TransportWireFormat.kt:103, 118` | below |
| `UnusedVariable` `outcome` | `HandshakeCoordinator.kt:623`, `MultiConnectionUDPClient.kt:575` | `return when (engine.sendReliable(bytes)) {` |
| `NoNameShadowing` | `HandshakeCoordinator.kt:556`, `MultiConnectionUDPClient.kt:845` | `LinkQualityTracker().also { created -> reg.linkQuality = created }`; `LinkQualityTracker().also { created -> linkQualityTracker = created }` |
| `UnusedPrivateProperty` | `ReliableChannelEngine.kt:41` | `rtoFloorMillis: Long = 200L,` with no `private val` |
| `UseOrEmpty` | `ReliableChannelEngine.kt:121` | `(outcome as? ReliableReorderBuffer.ReceiveOutcome.Delivered)?.messages.orEmpty()` |
| `MaxLineLength` | `HandshakeCoordinator.kt:195, 213, 216, 225, 236, 242, 297, 455, 459, 508, 678, 691`; `MultiConnectionUDPClient.kt:646, 657, 678, 683, 802`; `ReliableMessageTooLargeException.kt:16`; `RepeatedWarningLimit.kt:103` | below |

`registeredProtocolVersion` returns the same for every input:

```kotlin
    public fun registeredProtocolVersion(reply: String): Int? = when {
        reply == REGISTERED_REPLY -> 1
        !reply.startsWith("$REGISTERED_REPLY ") -> null
        else -> {
            val token = reply.removePrefix("$REGISTERED_REPLY ")
            // Reject a non-canonical spelling (leading zero, sign): toString() is canonical.
            token.toIntOrNull()?.takeIf { it.toString() == token }
        }
    }
```

`deliverAndDrain` states the loop's end in its condition:

```kotlin
        var next = ring[cursor % windowSize]
        while (next != null && next.seq == cursor) {
            delivered += next.payload
            ring[cursor % windowSize] = null
            cursor = SerialSequence.add(cursor, 1)
            deliveredCount++
            next = ring[cursor % windowSize]
        }
```

**The first framed tag.** `TransportWireFormat` gains, after `DEFAULT_UNRELIABLE_CHANNEL`:

```kotlin
    /**
     * The lowest byte 0 of a framed datagram, `0x80`: every [DatagramType] tag, live or reserved, is at or above it,
     * and every handshake line starts below it.
     */
    internal const val FIRST_FRAMED_TAG: Int = 0x80
```

It is `internal`, so the API dump does not change. `HandshakeCoordinator.kt:250` and `MultiConnectionUDPClient.kt:698`
compare `byte0 >= TransportWireFormat.FIRST_FRAMED_TAG`.

**The channel byte in a log line** (`HandshakeCoordinator.kt:237, 442`, `MultiConnectionUDPClient.kt:658, 679`):
`Integer.toHexString(channel.toUByte().toInt())`.

**`ReliableWireFormat.kt`.** New constants after `RELIABLE_ACK_BYTES`:

```kotlin
    // Field offsets, in bytes, after the tag at byte 0: of the data frame, then of the ack frame.
    private const val DATA_SEQ_OFFSET = 1 + CHANNEL_BYTES
    private const val DATA_ACK_OFFSET = DATA_SEQ_OFFSET + SEQ_BYTES
    private const val DATA_BITFIELD_OFFSET = DATA_ACK_OFFSET + ACK_BYTES
    private const val ACK_FRAME_ACK_OFFSET = 1 + CHANNEL_BYTES
    private const val ACK_FRAME_BITFIELD_OFFSET = ACK_FRAME_ACK_OFFSET + ACK_BYTES
```

Their uses:

```kotlin
        // reliableDataDatagram
        writeUShort(out, DATA_SEQ_OFFSET, seq)
        writeUShort(out, DATA_ACK_OFFSET, ack)
        writeUInt(out, DATA_BITFIELD_OFFSET, ackBitfield)

        // reliableAckDatagram
        writeUShort(out, ACK_FRAME_ACK_OFFSET, ack)
        writeUInt(out, ACK_FRAME_BITFIELD_OFFSET, ackBitfield)

        // reliableDataHeaderOf
            seq = readUShort(datagram, DATA_SEQ_OFFSET),
            ack = readUShort(datagram, DATA_ACK_OFFSET),
            ackBitfield = readUInt(datagram, DATA_BITFIELD_OFFSET),

        // reliableAckHeaderOf
            ack = readUShort(datagram, ACK_FRAME_ACK_OFFSET),
            ackBitfield = readUInt(datagram, ACK_FRAME_BITFIELD_OFFSET),
```

The big-endian primitives (`toByte()` keeps the low 8 bits, as the mask did):

```kotlin
    private fun writeUShort(out: ByteArray, offset: Int, value: Int) {
        out[offset] = (value ushr Byte.SIZE_BITS).toByte()
        out[offset + 1] = value.toByte()
    }

    private fun readUShort(bytes: ByteArray, offset: Int): Int =
        (bytes[offset].toUByte().toInt() shl Byte.SIZE_BITS) or bytes[offset + 1].toUByte().toInt()

    private fun writeUInt(out: ByteArray, offset: Int, value: Int) {
        for (i in 0 until ACK_BITFIELD_BYTES) {
            out[offset + i] = (value ushr (Byte.SIZE_BITS * (ACK_BITFIELD_BYTES - 1 - i))).toByte()
        }
    }

    private fun readUInt(bytes: ByteArray, offset: Int): Int {
        var value = 0
        for (i in 0 until ACK_BITFIELD_BYTES) {
            value = (value shl Byte.SIZE_BITS) or bytes[offset + i].toUByte().toInt()
        }
        return value
    }
```

**`TransportWireFormat.kt`**, the two loop bodies at lines 103 and 118:

```kotlin
            out[1 + i] = (seq ushr (Byte.SIZE_BITS * (PROBE_SEQ_BYTES - 1 - i))).toByte()
```

```kotlin
            seq = (seq shl Byte.SIZE_BITS) or datagram[1 + i].toUByte().toLong()
```

**The long lines.** A log template split with `+` is the same constant.

| Lines | Wrapped as |
|---|---|
| `HandshakeCoordinator.kt:195` | `warningLimit.warn(` / `log, DatagramWarning.MALFORMED_PROBE, "…", origin,` / `)`, on three lines |
| `HandshakeCoordinator.kt:213, 297`, `MultiConnectionUDPClient.kt:646` | `log` and the warning kind on the first argument line; the template and what follows on the next |
| `HandshakeCoordinator.kt:236`, `MultiConnectionUDPClient.kt:657, 678` | the template as `"… datagram on unsupported channel 0x{} from {}; " +` and `"sender may be a newer 2.x, dropping",` |
| `HandshakeCoordinator.kt:216` | `deliverData(` / `origin, TransportWireFormat.unreliableChannelOf(bytes), payload,` / `String(payload, Charsets.UTF_8).trim(),` / `)` |
| `HandshakeCoordinator.kt:225` | the `log.debug(…)` on its own line inside `.also { }` |
| `HandshakeCoordinator.kt:242`, `MultiConnectionUDPClient.kt:683` | the comment `// never throws (Stage 2 contract)` on its own line above |
| `HandshakeCoordinator.kt:455, 459` | `dispatch {` / `runCatching { … }.onFailure { … }` / `}` |
| `HandshakeCoordinator.kt:508` | `runCatching { handler(payload) }` with `.onFailure { … }` on the next line |
| `HandshakeCoordinator.kt:678, 691` | `@Suppress("DEPRECATION")` alone on its line, its comment on the line below |
| `MultiConnectionUDPClient.kt:802` | the one parameter of `startKeepAlive` on its own line |
| `ReliableMessageTooLargeException.kt:16` | one constructor property per line |
| `RepeatedWarningLimit.kt:103` | the `log.debug(…)` on its own line inside `.onFailure { }` |

#### Test sources of `webtools-udp`

Files are below `webtools-udp/src/test/kotlin/com/spartanlabs/testing/`; in the tables, `webtools/udp/` and `.kt` are
left out of each path. No test is added or removed, and none changes what it proves.

**Suppressed at the declaration:**

| Declaration | Annotation |
|---|---|
| `component/HandshakeCoordinatorTest:38` (`LargeClass`) | the class's annotation becomes `@Suppress("DEPRECATION", "LargeClass")`, its comment kept |
| `support/FakeClientChannel:15`, `support/FakeConnection:13` (`LongParameterList`) | `@Suppress("LongParameterList")` on the class |

**Fixed:**

| Rule | Places | Treatment |
|---|---|---|
| `IgnoredReturnValue` | `component/RegistrationsTest:49, 59, 66, 67` | assert the handler that was set: `assertSame(handler, entry.onMessage)`, `assertSame(bytesHandler, entry.onBytes)`, `assertSame(textHandler, entry.onMessage)`, `assertSame(bytesHandler, entry.onBytes)`; the `assertNotNull` import goes |
| `IgnoredReturnValue` | `support/FakeClientChannel:67, 72, 77, 78` | `map -= peer` in place of `map.remove(peer)` |
| `EmptyFunctionBlock` | `nonfunctional/MultiConnectionUDPServerAdmissionNonFunctionalTest:64, 215, 238`; `…ServerLivenessNonFunctionalTest:51, 78, 99, 120`; `ReliableChannelNonFunctionalTest:83` | `override fun onClientConnect(connection: Connection) = Unit` |
| `EmptyElseBlock` | `nonfunctional/ReliableEngineNonFunctionalTest:54, 62` | the `sendRaw` lambda on several lines, the `if` with braces, `Result.success(Unit)` last |
| `UseCheckOrError` | `component/RepeatedWarningLimitTest:322`; `integration/MultiConnectionUDPClientTest:196`; `nonfunctional/MultiConnectionUDPClientNonFunctionalTest:164, 225` | `error("<the same message>")` |
| `TooGenericExceptionThrown` | `support/FakePeriodicSchedule:75` | `error("shutdown() failed")`; the KDoc at line 21 says `[IllegalStateException]`. Its one user, `component/MultiConnectionUDPClientReliableTest:343`, asserts no type |
| `VariableNaming` | `component/HandshakeCoordinatorTest:808-810` | the three private values go; import `com.spartanlabs.webtools.udp.DisconnectReason.SUPERSEDED`, `.TERMINATED` and `.TIMEOUT`, so their uses stay as written |
| `UnusedPrivateProperty` | `e2e/MultiConnectionUDPServerE2ETest:30`, `integration/MultiConnectionUDPServerTest:39` (`log`); `component/ReliableChannelEngineAckPendingTest:20` (`ms`) | the property goes, and with `log` the `LoggerFactory` import |
| `UnusedPrivateProperty` | `e2e/MultiConnectionUDPProbeE2ETest:150` (`serverAddress`, `serverPort`), `integration/MultiConnectionUDPClientProbeTest:46` (`peer`) | they stay properties: the loop change below uses each in a function |
| `UnusedImport` | `component/MultiConnectionUDPClientFramingTest:18`, `integration/MultiConnectionUDPClientProbeTest:11`, `integration/MultiConnectionUDPServerLivenessTest:18`, `nonfunctional/MultiConnectionUDPServerAdmissionNonFunctionalTest:14`, `nonfunctional/MultiConnectionUDPServerKeepAliveNonFunctionalTest:12` | the import goes |
| `VarCouldBeVal` | `component/HandshakeCoordinatorTest:56`, `component/ReliableChannelEngineAckPendingTest:18` | `val` |
| `UnnecessaryNotNullOperator` | `component/MultiConnectionUDPClientProbeTest:142, 143, 174`; `component/MultiConnectionUDPClientReliableTest:87` | the `!!` on the variable goes (`probeSequenceOf(first)!!` keeps the outer one) |
| `UnnecessaryNotNullOperator` | `component/HandshakeCoordinatorTest:565` | after `accept`, `val connection = realConnection!!`, then `connection.terminate()` and `connection.actuate(…)` |
| `UnnecessaryNotNullOperator` | `nonfunctional/MultiConnectionUDPClientNonFunctionalTest:95` | in the thread: `val source = peer.receiveOrigin()`, `origin = source`, `peer.sendTo(source, …)` |
| `LoopWithTooManyJumpStatements` | `deterministic/SerialSequenceTest:69`, `e2e/MultiConnectionUDPChannelGuardE2ETest:87`, `e2e/MultiConnectionUDPProbeE2ETest:159`, `integration/MultiConnectionUDPClientProbeTest:52` | below |
| `LongMethod` | `e2e/MultiConnectionUDPClientServerE2ETest:43` | below |
| `MaxLineLength` | 143 lines | the list and the table below |

`SerialSequenceTest`, the loop's head:

```kotlin
        // The antipodal case, a delta of 32768, is documented separately below.
        val pairs = samples.flatMap { a -> samples.map { b -> a to b } }
            .filter { (a, b) -> a != b && SerialSequence.wrap(a - b) != 32_768 }
        for ((a, b) in pairs) {
```

`MultiConnectionUDPChannelGuardE2ETest`, the end of the ack loop, with no `continue`:

```kotlin
                // Check the tag first: reliableAckHeaderOf decodes any 8-byte datagram.
                if (bytes.getOrNull(0) == DatagramType.RELIABLE_ACK.tag) {
                    ReliableWireFormat.reliableAckHeaderOf(bytes)?.let { lastAck = it.ack }
                }
```

`Relay` (`MultiConnectionUDPProbeE2ETest`) receives in one function and forwards in another. The body of the old loop
after the receive becomes `private fun forward(packet: DatagramPacket)`, its `continue` a `return`:

```kotlin
        private val thread = Thread {
            socket.soTimeout = 100
            // A receive that fails for any reason but the timeout ends the loop.
            runCatching { while (running) receiveNext()?.let(::forward) }
        }.apply { isDaemon = true }

        // The next datagram, or null when none arrived before the socket's timeout.
        private fun receiveNext(): DatagramPacket? {
            val packet = DatagramPacket(ByteArray(65_507), 65_507)
            return try {
                socket.receive(packet)
                packet
            } catch (_: SocketTimeoutException) {
                null
            }
        }
```

`Echoer` (`MultiConnectionUDPClientProbeTest`) has the same shape: `receiveNext` on `peer` with a 256-byte packet,
`runCatching { while (running.get()) receiveNext()?.let(::answer) }`, `apply { isDaemon = true; start() }` as before,
and `private fun answer(packet: DatagramPacket)` with the rest of the old body, both `continue` statements a `return`.

`MultiConnectionUDPClientServerE2ETest`: lines 76 to 108, the burst part with its comment, move as they are into
`private fun assertBurstArrivesInOrder(server: TestServer)`, called at the same place.

**Long lines of code**, wrapped to 120 columns (each file with its lines):

`component/FramingComponentTest` 152, 163; `component/HandshakeCoordinatorReliableTest` 63, 142, 183;
`component/HandshakeCoordinatorTest` 624, 661, 849, 857;
`component/MultiConnectionUDPClientOriginScreenTest` 182, 225, 313;
`component/MultiConnectionUDPClientReliableTest` 97, 160, 187, 224, 232, 252, 265, 271, 332;
`component/ReliableChannelEngineRepeatedWarningTest` 34; `component/ReliableChannelEngineTest` 43;
`component/RepeatedWarningLimitTest` 195; `deterministic/ReliableWireFormatTest` 42, 60, 61, 108;
`deterministic/RttTest` 84, 89, 103, 104; `deterministic/WarningKindTest` 40;
`e2e/MultiConnectionUDPChannelGuardE2ETest` 54, 79, 100; `e2e/MultiConnectionUDPLivenessE2ETest` 110;
`e2e/MultiConnectionUDPProbeE2ETest` 103, 104;
`e2e/MultiConnectionUDPReliableBroadcastE2ETest` 81, 105, 106, 107, 108, 120, 121, 149, 150;
`e2e/MultiConnectionUDPReliableE2ETest` 58, 59, 82, 84, 126; `gating/HandshakeCoordinatorGatingTest` 42;
`gating/MultiConnectionUDPClientConstructorGatingTest` 39, 50, 54; `gating/ProbeValidationGatingTest` 50, 67;
`gating/ReliableWireFormatGatingTest` 18; `gating/UDPSendReceiveServerConstructorGatingTest` 27;
`integration/ChannelByteGuardIntegrationTest` 59, 61, 65, 109; `integration/CommonChannelTest` 142;
`integration/MultiConnectionUDPClientTest` 44, 165, 185, 341;
`integration/MultiConnectionUDPReliableBroadcastTest` 84, 87;
`integration/MultiConnectionUDPReliableChannelTest` 58, 79; `integration/MultiConnectionUDPReliableLivenessTest` 59, 88;
`integration/MultiConnectionUDPServerReceiveBufferTest` 52;
`integration/MultiConnectionUDPServerRepeatedWarningTest` 103; `integration/ProbeCadenceIntegrationTest` 26;
`integration/UDPSendReceiveServerTest` 155; `nonfunctional/FramingNonFunctionalTest` 154;
`nonfunctional/MultiConnectionUDPClientNonFunctionalTest` 225, 323, 364, 366, 371, 372, 378, 400;
`nonfunctional/MultiConnectionUDPClientProbeNonFunctionalTest` 86, 105, 121;
`nonfunctional/MultiConnectionUDPServerProbeNonFunctionalTest` 63, 178;
`nonfunctional/ReliableChannelNonFunctionalTest` 161, 181, 199, 213, 235, 244, 251;
`nonfunctional/ReliableEngineNonFunctionalTest` 54, 62; `uat/MultiConnectionUDPServerUatTest` 191, 239.

**Long test names**, each replaced by a shorter one with the same meaning:

| File and line | New name |
|---|---|
| `component/ConnectionChannelDefaultTest:39` | `channel UNRELIABLE actuate delivers the trimmed UTF-8 string, exactly like Connection actuate` |
| `component/HandshakeCoordinatorReliableTest:117` | `an inbound channel-0x01 0xA0 or 0xA1 with no engine yet is dropped with a WARN and arms no schedule` |
| `component/HandshakeCoordinatorReliableTest:187` | `a truncated 0xA0 on a non-zero channel is dropped by the channel guard, not the malformed check` |
| `component/HandshakeCoordinatorReliableTest:203` | `a truncated 0xA0 with no channel byte or channel 0x00 still reaches the engine's malformed check` |
| `component/HandshakeCoordinatorReliableTest:320` | `one peer's full window does not stop broadcastReliable reaching the other peer` |
| `component/HandshakeCoordinatorRepeatedWarningTest:117` | `handshake defects are counted apart, no line carries name or credential, every refusal is sent` |
| `component/HandshakeCoordinatorTest:1136` | `an inbound 0x81 PROBE_PING from a registered origin gets one 0x82 PROBE_PONG and no dispatch` |
| `component/MultiConnectionUDPClientFramingTest:139` | `a channel-0x01 0x90 is dropped with a WARN, and only the following channel-0x00 frame is delivered` |
| `component/MultiConnectionUDPClientOriginScreenTest:101` | `an off-origin 0x80 keepalive is dropped at DEBUG naming both origins, the server's passes the screen` |
| `component/MultiConnectionUDPClientOriginScreenTest:213` | `an off-origin unframed datagram is dropped at DEBUG with no WARN, the server's still draws it` |
| `component/MultiConnectionUDPClientOriginScreenTest:236` | `an off-origin reserved tag is dropped at the screen with no unhandled line, the server's draws one` |
| `component/MultiConnectionUDPClientProbeTest:97` | `startProbe below the 250ms floor fails with no schedule call, at the floor it succeeds via scheduleTick` |
| `component/MultiConnectionUDPClientReliableTest:210` | `a channel-0x01 0xA0 from the server is dropped with a WARN and mints no engine, a channel-0x00 one does` |
| `component/MultiConnectionUDPClientReliableTest:322` | `a truncated non-zero-channel 0xA0 from the server is dropped with a WARN and arms no schedule` |
| `component/MultiConnectionUDPClientRepeatedWarningTest:67` | `each drop sent twice gives one WARN and one DEBUG line, and stop writes a count of 1 per kind` |
| `component/RepeatedWarningLimitTest:58` | `a repeat in the window is written at DEBUG and schedules the count for its end` |
| `component/RepeatedWarningLimitTest:141` | `a repeat after the window's end with its count unwritten is held back and joins it` |
| `component/RepeatedWarningLimitTest:187` | `a failed schedule still holds the warning back, and the next repeat schedules again` |
| `component/RepeatedWarningLimitTest:209` | `a repeat past the window, after a failed first schedule, schedules the count at once` |
| `component/RepeatedWarningLimitTest:249` | `close writes each open count, shuts the schedule, and later warnings are in full` |
| `component/RepeatedWarningLimitTest:269` | `a log target that throws on a count loses no other, and close returns normally` |
| `e2e/MultiConnectionUDPFramingE2ETest:45` | `interleaved data survives a concurrent keepalive-probe stream byte-exact, in order, with no leakage` |
| `gating/ClientOriginScreenGatingTest:78` | `every tag from a foreign socket is dropped, only the server's following datagram is acted on` |
| `gating/IdleTimeoutValidationGatingTest:34` | `the constructors are exactly the four int-long-int-long JvmOverloads arities and the synthetic one` |
| `gating/MultiConnectionUDPClientConstructorGatingTest:17` | `the constructors are the four JvmOverloads arities, the window one, the seam one and the synthetic` |
| `gating/ReliableChannelExceptionsGatingTest:48` | `ReliableSendFailure is not sealed - a third-party subtype survives a Result failure round trip` |
| `gating/UDPSendReceiveServerConstructorGatingTest:16` | `the constructors are exactly the two JvmOverloads arities, the window one and the synthetic one` |
| `integration/MultiConnectionUDPClientTest:279` | `send bytes frames the exact payload as an 0x90 datagram, outer spaces and an embedded zero kept` |
| `integration/MultiConnectionUDPReliableBroadcastTest:44` | `startReliable binds every connection and a reliable send from each real client reaches the handler` |
| `nonfunctional/HandshakeNonFunctionalTest:70` | `a malformed Iam with CR-LF and a credential-like token draws one bounded reply and is not logged` |
| `nonfunctional/MultiConnectionUDPClientNonFunctionalTest:277` | `a 10000-frame flood of non-zero-channel 0x90 is dropped with one WARN, only channel 0x00 delivers` |
| `nonfunctional/MultiConnectionUDPClientNonFunctionalTest:328` | `10000 non-zero-channel reliable frames mint no engine nor disturb one, seq 0 and 1 still deliver` |
| `nonfunctional/MultiConnectionUDPServerAdmissionNonFunctionalTest:162` | `a malformed burst with a registered socket draws a refusal each, and the peer stays registered` |
| `nonfunctional/ReliableChannelNonFunctionalTest:124` | `100k random bytes to accept as 0xA0 0xA1 never throw and deliver nothing with no handler` |
| `nonfunctional/ReliableChannelNonFunctionalTest:138` | `10000 non-zero-channel reliable frames mint no engine nor disturb one, seq 0 still delivers` |
| `nonfunctional/ReliableChannelNonFunctionalTest:205` | `every truncation of a channel-0x01 0xA0 or 0xA1 fed to accept never throws on the drop path` |
| `nonfunctional/ReliableChannelNonFunctionalTest:219` | `100 garbage datagrams never wedge a real receiveLoop - a following reliable frame still arrives` |
| `nonfunctional/ReliableEngineNonFunctionalTest:29` | `reliable-data overhead is 10 bytes and ack-only 8 - negligible against the ~1200-byte advisory` |

Older plan documents cite some of the old names. They are landed documents and stay as they are.

### Stage `texts`

**Tests at its end:** `./gradlew dokkaGeneratePublicationHtml`, and the search of [acceptance](#acceptance) 6 prints
nothing.

#### `README.md`

Line 39:

```markdown
Requires JDK 11 or newer, and Kotlin 2.2.0 or newer for a Kotlin build. Built with Kotlin 2.5.
```

In the command block (lines 754 to 772), after the `verifyJavaFloor` line:

```sh
./gradlew apiCheck                 # the public API of every published module against <module>/api/<module>.api (part of check)
./gradlew apiDump                  # write those dumps again after an intended change of the public API; commit them
./gradlew detektMain detektTest    # static analysis of the three Kotlin/JVM modules (part of check)
```

Lines 776 and 777: the sentence "The Dokka versions in … must agree." goes.

"### Java floor" (lines 794 to 805; the heading stays, it is linked):

```markdown
### Java floor

Every JVM module compiles to Java 11 bytecode against the Java 11 API, which is what the install
section's `Requires JDK 11 or newer` rests on. Gradle itself needs a JDK 17 to 26, the range Gradle
9.7.1 runs on. The three Kotlin/JVM modules compile and test on a JDK 21, which Gradle finds on the
machine or downloads; the multiplatform modules compile and test on the JDK that runs Gradle. Both
kinds take the floor from one constant, `WebToolsBuild.JAVA_FLOOR`, so the published bytecode does
not depend on either JDK.
`verifyJavaFloor`, part of `check`, fails the build when a built jar holds a class above Java 11
bytecode, when a library variant of the generated Gradle Module Metadata declares another
`org.gradle.jvm.version`, or when a runtime dependency holds such a class; a class under
`META-INF/versions/` counts too, unless it stands in the folder of a release above Java 11. On success
it writes a one-line summary to `<module>/build/reports/java-floor/verifyJavaFloor.txt`. Running
`./gradlew verifyJavaFloor` checks every library module without running any module's tests.

### Kotlin floor

Every published module can be compiled against with Kotlin 2.2.0 or newer. It is built with Kotlin
2.5 at language and API version 2.2 and asks for `kotlin-stdlib` 2.2.0, from one constant,
`WebToolsBuild.KOTLIN_FLOOR`. In the Kotlin/JVM modules `verifyKotlinFloor`, part of `check`, fails
when a class, the standard library or an `api` dependency needs a newer Kotlin compiler. The compiler
warns once per compilation that language version 2.2 is deprecated.
```

"### Shared build logic": three rows of the table (lines 815 to 817), in place:

```markdown
| `webtools.published-library` | the Maven Central publishing skeleton of the multiplatform modules: signing, the shared POM metadata and Dokka (theme, source links, `failOnWarning`, `reportUndocumented`) |
| `webtools.kotlin-jvm-library` | a Kotlin/JVM library on the build framework: explicit API mode, the API dump check (commit `api/<module>.api`), detekt, both floors with their checks, the test tasks of each set, the API reference, the publication and the checks of what it publishes |
| `webtools.kotlin-multiplatform-library` | a Kotlin Multiplatform library with a `jvm()` target (used by `webtools-http` and `webtools-feeds`): the Java floor, the `TargetJvmVersion` attribute and `verifyJavaFloor`, the Kotlin floor, javadoc jar from Dokka; applies binary-compatibility-validator — commit `api/<module>.api` — and `webtools.published-library` |
```

The paragraph at lines 820 to 823 becomes these two:

```markdown
The JVM modules are built by
[SpartanLabsBuildFramework](https://github.com/SpartanLaboratories/SpartanLabsBuildFramework), whose
catalog also names the versions of Kotlin, Dokka, the Maven publish plugin and the API validator that
the multiplatform modules build with. Its version stands in `settings.gradle.kts` and
`build-logic/settings.gradle.kts`, which must agree (`:build-logic:gatingTest` checks it).
`config/detekt/detekt.yml` holds only this repository's own overrides.

Change shared build behaviour there, not in a module's build file: a module's `build.gradle.kts`
adds its dependencies, its POM name and description (a multiplatform module its coordinates too), and
any configuration that belongs to it alone (for example `webtools-udp`'s version and its UDP-port
lock, or `webtools-http`'s test-fixtures variant).
```

#### `website/index.html`

- Line 70, the badge; its width follows the longer label:

  ```html
  <li><a href="https://kotlinlang.org" rel="noopener"><img src="https://img.shields.io/badge/Kotlin-2.2%2B-103050?logo=kotlin&amp;logoColor=white" alt="Kotlin 2.2+" loading="lazy" width="95" height="20"></a></li>
  ```

- Lines 214 and 215, the Version cells of `webtools-scraping` and `webtools-browser`: `1.0.0` becomes `1.0.0a`, the
  version that Maven Central serves.
- Line 227: "Published to Maven Central. Requires JDK 11 or newer, and Kotlin 2.2.0 or newer for a Kotlin build; built
  with Kotlin 2.5."
- Line 376: the paragraph keeps its sentences and adds "Gradle finds or downloads the JDK 21 that compiles and tests the
  Kotlin/JVM modules."
- In the code block (lines 395 to 400), after `verifyJavaFloor`:

  ```text
  ./gradlew apiCheck                       # the public API against its committed dumps
  ```

#### `docs/dokka/styles/dokka-styles.css`

Lines 4 and 5 of the head comment; no rule of the sheet changes:

```css
 * Loaded by the root build.gradle.kts, by webtools.published-library and, for the Kotlin/JVM modules, by the build
 * framework (the .css files of docs/dokka/styles are its default), via
 * `pluginsConfiguration.html.customStyleSheets`, which Dokka links AFTER its own style.css /
```

#### `webtools-http/src/jvmTest/kotlin/com/spartanlabs/testing/component/webtools/http/GuardedDnsComponentTest.kt`

Line 117: "Kotlin 2.2.0 writes a bridge" becomes "the Kotlin compiler writes a bridge", the comment rewrapped to 120
columns.

#### `CHANGELOG.md`

Under `## [Unreleased]`, the existing logo entry stays:

```markdown
### Changed

- The Spartan Laboratories logo is the redrawn one, on the project site and in the API reference.
- `webtools-udp`, `webtools-scraping`, `webtools-browser`, `webtools-http` and `webtools-feeds`: built with Kotlin 2.5.
  A consumer still needs Kotlin 2.2.0 or newer and Java 11 or newer.
- `webtools-scraping`: it no longer brings Logback (`skrapeit` brought `logback-classic` and `logback-core` 1.2.3). An
  application that wants log output declares its own backend.

### Fixed

- `webtools-udp`, `webtools-scraping`, `webtools-browser`, `webtools-http` and `webtools-feeds`: the POM's SCM
  connection is `https` in place of `git://`, which GitHub no longer serves, and the licence is written as `Apache-2.0`
  (Issue #122).
```

The landing files these entries under the sections of the versions it sets
([Documentation impact](#documentation-impact)).

### Stage `published-files`

It changes no file. It shows [acceptance](#acceptance) 2 and 3 and records each difference it finds. Run it from the
repository's root on a JDK 21, with `WORK` naming an empty folder outside the checkout.

**`publications`**

```bash
mkdir "$WORK/base"
git archive 8116494 | tar -x -C "$WORK/base"
printf '%s\n' 'allprojects { tasks.withType<org.gradle.plugins.signing.Sign>().configureEach { enabled = false } }' \
    > "$WORK/unsigned.init.gradle.kts"
(cd "$WORK/base" && sh ./gradlew publishToMavenLocal --init-script "$WORK/unsigned.init.gradle.kts" -Dmaven.repo.local="$WORK/before")
sh ./gradlew publishToMavenLocal --init-script "$WORK/unsigned.init.gradle.kts" -Dmaven.repo.local="$WORK/after"
```

**`comparison`**

```bash
# The same files on both sides.
diff <(cd "$WORK/before" && find . -type f | sort) <(cd "$WORK/after" && find . -type f | sort)

# POMs, module metadata and tooling metadata, as text. maven-metadata-local.xml is no published file.
(cd "$WORK/before" && find . -name '*.pom' -o -name '*.module' -o -name '*-kotlin-tooling-metadata.json') |
    while read -r f; do echo "== $f"; diff "$WORK/before/$f" "$WORK/after/$f"; done

# Each jar, entry by entry.
for side in before after; do
    (cd "$WORK/$side" && find . -name '*.jar') |
        while read -r j; do mkdir -p "$WORK/x/$side/$j" && unzip -qo "$WORK/$side/$j" -d "$WORK/x/$side/$j"; done
done
diff -rq "$WORK/x/before" "$WORK/x/after"

# Class-file major 55 and Kotlin metadata 2.2 in every class of the branch.
find "$WORK/x/after" -name '*.class' -print0 | xargs -0 javap -v | grep -hE 'major version|mv=\[' | sort | uniq -c

# Public and protected members. What may differ: mangled names of internal members, FIRST_FRAMED_TAG, the compiler's
# own access$ functions, and the constructors of RepeatedWarningLimit.Window and VirtualClock.VirtualWallClock, two
# classes no consumer reaches: javap now prints them with the outer instance, and `javap -s` shows equal descriptors.
for side in before after; do
    (cd "$WORK/x/$side" && find . -name '*.class' | sort | xargs javap -protected) > "$WORK/members-$side.txt"
done
diff "$WORK/members-before.txt" "$WORK/members-after.txt"
```

Read each differing entry and match it to a row of [acceptance](#acceptance) 2.

**`consumer`**

Under `$WORK/consumer`, `settings.gradle.kts` names the local folder for the group `io.github.spartanlaboratories`
alone, so that nothing of it comes from Maven Central, and Maven Central for the rest. `<WORK>` is the folder's full
path:

```kotlin
dependencyResolutionManagement {
    repositories {
        exclusiveContent {
            forRepository { maven { url = uri("<WORK>/after") } }
            filter { includeGroup("io.github.spartanlaboratories") }
        }
        mavenCentral()
    }
}
rootProject.name = "consumer"
```

`build.gradle.kts`:

```kotlin
plugins {
    kotlin("jvm") version "2.2.0"
}

dependencies {
    implementation("io.github.spartanlaboratories:webtools-udp:2.1.0")
    implementation("io.github.spartanlaboratories:webtools-scraping:1.0.0a")
    implementation("io.github.spartanlaboratories:webtools-browser:1.0.0a")
    implementation("io.github.spartanlaboratories:webtools-http:1.0.0a")
    implementation("io.github.spartanlaboratories:webtools-feeds:1.0.0")
    testImplementation(testFixtures("io.github.spartanlaboratories:webtools-http:1.0.0a"))
}
```

`src/main/kotlin/Main.kt`:

```kotlin
import com.spartanlabs.webtools.browser.WebViewer
import com.spartanlabs.webtools.feeds.Feed
import com.spartanlabs.webtools.http.Url
import com.spartanlabs.webtools.scraping.Connector
import com.spartanlabs.webtools.udp.DeliveryMode

fun main() {
    println(listOf(DeliveryMode::class, Connector::class, WebViewer::class, Url::class, Feed::class))
}
```

`src/test/kotlin/Fixtures.kt`:

```kotlin
import com.spartanlabs.webtools.http.testing.VirtualClock

fun fixtures() = VirtualClock::class
```

```bash
sh ./gradlew -p "$WORK/consumer" compileTestKotlin
sh ./gradlew -p "$WORK/consumer" dependencies --configuration runtimeClasspath | grep ch.qos.logback   # prints nothing
```

## Documentation impact

| Level (R-11) | What moves in this change |
|---|---|
| 1, API contracts | the KDoc of `JavaFloorScan.classFiles`, `VerifyJavaFloor`, `WebToolsBuild`, `TransportWireFormat.FIRST_FRAMED_TAG` and `FakePeriodicSchedule` |
| 1, comments in build scripts, workflows and tests | each comment and test KDoc listed by file above |
| 2, the API reference | follows from the sources: in the JVM modules the "View source" links read `blob/HEAD`, and the links to Java's own types lead to Java 21's pages |
| 3 | `README.md` needs its update (R-135: the Kotlin floor, the build commands, the JDK, the shared build logic); `website/index.html`; `CHANGELOG.md`; this plan and the issue's `consequences.md` |
| 4 | the state boards, among them the Gradle build's tool versions, system type and adoption state: updated with the landing, no file change of this plan |

**What follows the versions.** The landing sets the five new versions ([Version control](#version-control)), and these
texts follow them:

- **`CHANGELOG.md`, in the landing.** The entries of stage `texts` move from `[Unreleased]` into one section per module,
  `## [<artifactId> <version>] - <date>`, in the order `webtools-browser`, `webtools-feeds`, `webtools-http`,
  `webtools-scraping`, `webtools-udp`. Each section repeats the entries that touch its module and names that module
  alone. The entry on Logback stands under `webtools-scraping` only. The logo's entry stays under `[Unreleased]`.
- **The install lines, with each module's release.** They name the version that Maven Central serves. A module's lines
  therefore move in the landing when its release follows at once, and otherwise once the new version is published:
  - `README.md`: the dependency block (lines 28 to 35), and the sentence on how Gradle sorts `1.0.0a` (lines 40 and 41);
  - `website/index.html`: the Version cells of the Modules table (lines 211 to 215) and the three snippets under
    "Install" (lines 240 to 278).

## Test plan

No suite is left out. Every module is compiled anew by another compiler, the JVM ones also on another JDK, so the
published classes are not identical and nothing but its suite shows that a module is unaffected:
`:webtools-udp:test`, `:webtools-scraping:test`, `:webtools-browser:test`, `:webtools-http:jvmTest`,
`:webtools-feeds:jvmTest`, and both compile checks for JavaScript. `./gradlew check` runs them all. No test of a module
is added: no behaviour changes, and the dumps hold the API.

`build-logic`'s paths are `build-logic/src/test/kotlin/com/spartanlabs/testing/<set>/webtools/buildlogic/`.

### Cases that depend on the machine

These fail on some machines, on `8116494` as on the branch. Where one fails, a run of the same task in a copy of
`8116494` shows whether the change has a part in it, and `--continue` lets the rest of `check` run.

| Cases | Where they fail |
|---|---|
| up to 5 of `:webtools-udp:nonfunctionalTest`: `per-client message order is preserved under a burst` in `HandshakeNonFunctionalTest`; in `MultiConnectionUDPClientNonFunctionalTest` the two `per-session` burst cases, the flood of 10,000 frames on other channels and the 10,000 reliable frames on them | on a machine whose loopback drops datagrams that a test sends faster than they are read. Each case expects every one to arrive |
| 19 of `:webtools-feeds:jvmTest`: 18 of `RomeFeedParserHardeningTest`, and `a child that finishes exits 0 and its result lines are read` in `HostileParseJvmNonFunctionalTest` | where `JAVA_TOOL_OPTIONS` or `_JAVA_OPTIONS` is set. The JVM that the case starts then prints a line of its own, which the case reads as a result. With both unset they pass |

### New cases

| Set | Class | Case | Asserts |
|---|---|---|---|
| component | `JavaFloorScanComponentTest` | a versioned class is held to the floor unless its folder's release is above it | a jar with `a/A.class` at major 55 and major 61 classes in the folders `9`, `11`, `12`, `17` and `2147483647`: 3 classes checked, violations for `9` and `11` only, each in the message form of the other cases |
| component | `JavaFloorScanComponentTest` | a versioned class at the floor in the floor's folder has no violation | `META-INF/versions/11/a/A.class` at major 55 gives `Result.success(FloorScan(1, emptyList()))` |
| component | `JavaFloorScanComponentTest` | a class in a folder that names no release is held to the floor | major 61 classes at `A.class`, `abc/a/A.class`, `017/a/A.class`, `+17/a/A.class` and `99999999999/a/A.class` below `META-INF/versions/`: 5 checked, 5 violations |
| integration | `PublishedFloorsIntegrationTest` | the Kotlin JVM module metadata carries both floors on the API and runtime variants | `apiElements` and `runtimeElements` of `build/publications/maven/module.json`: JVM version 11, `kotlin-stdlib` requires `2.2.0` |
| integration | `PublishedFloorsIntegrationTest` | the multiplatform jvm module metadata carries both floors on both jvm variants | `jvmApiElements-published` and `jvmRuntimeElements-published` of the `jvm` publication: the same two |
| integration | `PublishedFloorsIntegrationTest` | the multiplatform root module metadata carries the Java floor on both jvm variants and the Kotlin floor on the common one | the `kotlinMultiplatform` publication: JVM version 11 on the two `jvm` variants; `kotlin-stdlib` `2.2.0` on `metadataApiElements` |
| integration | `PublishedFloorsIntegrationTest` | the classes of both samples carry the Kotlin floor's metadata version | `sample.Greeter`, loaded from `sample-1.0.0.jar` and `sample-jvm-1.0.0.jar` with a `URLClassLoader` whose parent is the test's loader: the first two numbers of `@Metadata.metadataVersion` are `[2, 2]` |

`PublishedFloorsIntegrationTest` has `@TestInstance(PER_CLASS)`. Its `@BeforeAll` writes `SampleProject.kotlinJvm` and
`SampleProject.multiplatformJvm` into two workspaces and runs `jar generateMetadataFileForMavenPublication` in the first
and `jvmJar generateMetadataFileForJvmPublication generateMetadataFileForKotlinMultiplatformPublication` in the second.
The expected values 11, `"2.2.0"` and `[2, 2]` are written out in the test, an oracle independent of `WebToolsBuild`. It
reads the files through the harness's `ModuleMetadata`, unwrapping each `Result` with `getOrThrow()` or comparing it
whole.

### Deleted cases

| Class | Cases | What proves the same now |
|---|---|---|
| `JvmJavaFloorIntegrationTest` | 5 | the framework's [`CompilationIntegrationTest`][t-compilation] (major, published variants, newer Java API refused) and [`JavaFloorCheckIntegrationTest`][t-floor] (the check passes, and fails naming the class); [`ChecksRegistrationComponentTest`][t-registration] (on `check`). `IncludedBuildEndToEndTest` still runs `verifyJavaFloor` in a JVM module |
| `JvmLevelSelectionIntegrationTest` | 7 | [`TargetSeamComponentTest`][t-seam] (the seven tasks, their group, none on `check`) and [`TestSetSelectionIntegrationTest`][t-selection] (what each runs; `test` runs all). `IncludedBuildEndToEndTest` still runs a set's task |
| `JvmConfigurationCacheReuseNonFunctionalTest` | 1 | [`ConfigurationCacheReuseIntegrationTest`][t-cache] and [`ConfigurationCacheAndIsolatedProjectsNonFunctionalTest`][t-isolated] |
| `PublishedJvmVersionAttributeIntegrationTest` | 2 | `PublishedFloorsIntegrationTest`, which holds both assertions |
| `PublishingConventionIntegrationTest` | 2 (the Central repository and signing; the sources and javadoc jars, both of the JVM sample) | [`PublicationIntegrationTest`][t-publication], [`SigningIntegrationTest`][t-signing], [`ChecksRegistrationComponentTest`][t-registration] and [`ApiDocsIntegrationTest`][t-apidocs] |

### Changed tests

| Set | Class | What changes, and why |
|---|---|---|
| gating | `RootScriptsAgreementGatingTest` | the case on the two scripts' plugin versions becomes `both settings scripts import the same build-catalog version, each once`: after line comments are dropped, `build-catalog` occurs once in each of the two settings scripts, each in `from("io.github.spartanlaboratories:build-catalog:<version>")`, and the versions are equal. It reads `build-logic/settings.gradle.kts` in place of `build-logic/build.gradle.kts`. The class KDoc says so, and that the catalog's pattern is not anchored at a line's start |
| gating | `BuildLogicPluginsGatingTest` | the jar prefixes gain `build-jvm-library-` and `build-publishing-`; KDoc |
| component | `RegisterLevelTasksComponentTest` | KDoc: "what the multiplatform library plugin relies on" |
| integration | `PublishingConventionIntegrationTest` | 6 cases to 4; the shared POM's licence, SCM url and connection are the new values, for both samples; the JVM sample's `tasks --all` run goes; KDoc |
| integration | `DokkaConventionIntegrationTest` | the four failure cases run on the multiplatform sample, since the framework takes the theme as it finds it; the source link is asserted as `blob/HEAD/src/main/kotlin/…` for the JVM sample and `blob/master/sample/src/commonMain/kotlin/…` for the multiplatform one; the inserted functions are `public`; KDoc |
| integration | `CommonCheckPluginIntegrationTest` | the expected text is Kotlin 2.5.0's `has no 'actual' declaration` |
| integration | `MultiplatformJavaFloorIntegrationTest` | KDoc names `PublishedFloorsIntegrationTest` |
| e2e | `DokkaAggregationEndToEndTest` | passes the settings script's `plugins` and `dependencyResolutionManagement` blocks to the harness too; the broken function is `public`; KDoc |
| e2e | `FixturesCheckWiringEndToEndTest` | passes the `dependencyResolutionManagement` block too; KDoc |
| e2e | `IncludedBuildEndToEndTest` | KDoc: `spartanBuild {}` for the JVM module, `mavenPublishing {}` for the multiplatform one |

Counts after: `test` 53, `integrationTest` 40, `e2eTest` 25, `nonfunctionalTest` 3.

### What cannot be tested automatically

- An upload to Maven Central, and the run of the workflows on GitHub's runners.
- The look of the API reference and the project site.
- The comparison of the published files and the consumer's compile are made once, in stage `published-files`; no test
  repeats them.

## Risks and edge cases

| Risk | What holds |
|---|---|
| The two catalog lines drift apart | `RootScriptsAgreementGatingTest` fails |
| One of the root's two `apply false` lines is lost | Configuration stops with the framework's message |
| A long-lived Gradle daemon runs out of Metaspace after many recompiles of `build-logic` | Stop it. A whole `clean build` in one fresh daemon fits Gradle's default heap |
| A later Kotlin drops language version 2.2 | The floor then rises with the framework release that brings that Kotlin, a change consumers see |
| A seam in a published API is marked `@SupportedExtension` | No seam carries it today. The framework's README says that a library with `markers-core` in its API sets no Kotlin floor below 2.3.0, so the first such mark raises the floor or waits |
| A theme file goes missing | A JVM module's own pages no longer fail, since the framework takes the files as it finds them. The root's and the multiplatform modules' pages still fail |
| A file is added to `docs/dokka/styles` or `docs/brand` | It lands on the pages of every JVM module |
| `release.yml` changes, and GitHub lets no workflow tag a commit older than a change to that file | Every released version already has its tag |
| The nested builds need the network, and a JDK 21 found or downloaded | As today for the network; the generated builds apply the toolchain resolver |
| The static-analysis stage edits protocol code | `webtools-udp`'s 711 cases, the dump and the unchanged wire-format constants hold the behaviour. The edits are listed one by one, and none changes a condition's meaning |
| A consumer compiled against the published 2.1.0 or 1.0.0a runs against the new jars | It runs unchanged: only the compiler's mangled names of `internal` members differ, which no consumer can name |
| The compiler moves for `webtools-http` and `webtools-feeds` too | Their suites (1459 and 328 cases), their dumps and both compile checks for JavaScript hold them |

## Version control

- Topic branch `feat/issue-128-jvm-modules-on-the-framework`.
- Everything lands in one pull request into `master`, which closes #128, #104, #122 and #131. Its parts and their
  conventional types:
  - `build:` the Java-floor scan and the move onto the framework, with the build's tests;
  - `fix:` the POM values (#122) and the Logback that `webtools-scraping` no longer brings;
  - `refactor:` and `test:` the static-analysis cleanups of main and test sources;
  - `ci:` the workflows;
  - `docs:` the texts.
- No stage edits a version. The landing sets the five new ones, in a `build:` commit of its own.
- The working tree is clean at the baseline; there is nothing to keep out.
- Each commit carries the attribution trailers the organization's rule asks for.

What a consumer of each module sees (R-150). The published files of all five change, and every current version is tagged
and released, so each module takes a new version.

| Module | What its consumer sees |
|---|---|
| `webtools-udp` | the corrected POM; classes built by Kotlin 2.5 with the same API, floors and dependencies |
| `webtools-scraping` | the same, and it no longer brings Logback |
| `webtools-browser` | the corrected POM; classes built by Kotlin 2.5 with the same API, floors and dependencies |
| `webtools-http` | the same as `webtools-browser` |
| `webtools-feeds` | the same as `webtools-browser` |

## Interfaces with sibling units

- **#129** finds: both floor constants, `WebToolsBuild.JAVA_FLOOR` and `KOTLIN_FLOOR`; the framework's shared values in
  `webtools.kotlin-jvm-library`, which it can lift for all five modules; the framework's version in the two settings
  scripts; `SampleProject` with `TOOLCHAIN_RESOLVER`; `config/detekt/detekt.yml`. It takes away
  `webtools.kotlin-multiplatform-library`, `webtools.published-library`, `webtools.kotlin-common-check` and the code
  only they use, the scan of #131 included.
- **#108** (the rest): the settings already import a catalog named `spartan`; a catalog of WebTools' own can stand
  beside it for the libraries' dependencies.
- **#58:** the workflows run on a JDK 21, the foojay resolver is `1.0.0`, and `./gradlew check` holds everything a build
  job would run.
- **#116:** the Gradle build's type and state, as under
  [the build's system type and adoption state](#the-builds-system-type-and-adoption-state).
- **The framework's units** 12, 17, 19 and 20, as in that section's table; and `published-test-harness`
  ([roadmap, section 10.3](https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/main/docs/plans/65-roadmap-after-1-0-0/architecture.md#103-what-waits-and-for-what)),
  whose condition is that KotlinBottools and WebTools both keep tests that start nested builds. WebTools keeps 15
  classes:
  - `integration`: `ApiValidation`, `CommonCheckPlugin`, `DokkaConvention`, `LevelSelection`, `LifecycleTestTask`,
    `MultiplatformJavaFloor`, `PublishedFloors`, `PublishingConvention` (each `…IntegrationTest`);
  - `e2e`: `DokkaAggregation`, `FixturesCheckWiring`, `FixturesPublication`, `IncludedBuild` (each `…EndToEndTest`);
  - `nonfunctional`: `CommonCheckConfigurationCacheReuse`, `ConfigurationCacheReuse`, `DokkaConfigurationCacheReuse`
    (each `…NonFunctionalTest`).

## Sequencing and follow-ups

The stages run in the table's order; each passes its tests without a later one.

| Left by | Follow-up | This change |
|---|---|---|
| [#55](../55-http-client-stack/consequences.md) (`consequences.md:123, 140, 162`), [its Java 11 unit](../55-http-client-stack/47-java-23-bytecode/impact.md) (sections 5 and 6) and [#99](../99-dokka-api-docs/consequences.md) (section 5) | the foojay resolver's bump, handed to #58 | made here. `jdk11-test-launcher` becomes possible; #58 stays open for the rest |
| [The `build-logic` unit](../55-http-client-stack/61-build-logic/impact.md) (`impact.md:67-69`) | "The KGP move that Gradle 10 forces (KT-78620)" | made here; the deprecation it warned of is gone |
| [#55](../55-http-client-stack/consequences.md) (`consequences.md:73-74`) | Kotlin 2.2.0 on Gradle 9.7.1 outside its documented range | `2.2.0` is no longer the compiler |
| [#99](../99-dokka-api-docs/consequences.md) (section 2) | versions in two places that must agree | one version, the framework's, in two settings scripts, held by the same gate class |
| [#55](../55-http-client-stack/consequences.md) (`consequences.md:129`) | a consumer's three release conditions (Java 21 or lower bytecode, metadata that Kotlin 2.2 reads, no `-SNAPSHOT`) | still held by both floors |
| this change | splitting the large classes of `webtools-udp` whose size findings are suppressed | left |
| this change | the rise of the Kotlin floor when a framework release brings a Kotlin without language version 2.2 | left |
| this change | the install lines of the README and the project site, for each module whose release does not follow the landing at once ([Documentation impact](#documentation-impact)) | left |
| this change | the JVM modules' API reference links to Java 21's documentation until the framework takes the edition from the Java floor | left |

## Considerations

None.

[roadmap-units]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/main/docs/plans/65-roadmap-after-1-0-0/architecture.md#101-the-units-in-order
[roadmap-adoption]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/main/docs/plans/65-roadmap-after-1-0-0/consequences.md#3-adoption
[fw-readme]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/README.md
[fw-changelog]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/CHANGELOG.md
[fw-contributing]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/CONTRIBUTING.md
[fw-catalog]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/gradle/libs.versions.toml
[t-compilation]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/build-jvm-library/src/test/kotlin/com/spartanlabs/testing/integration/build/jvm/CompilationIntegrationTest.kt
[t-floor]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/build-publishing/src/test/kotlin/com/spartanlabs/testing/integration/build/publishing/JavaFloorCheckIntegrationTest.kt
[t-registration]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/build-publishing/src/test/kotlin/com/spartanlabs/testing/component/build/publishing/ChecksRegistrationComponentTest.kt
[t-seam]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/build-base/src/test/kotlin/com/spartanlabs/testing/component/build/TargetSeamComponentTest.kt
[t-selection]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/build-base/src/test/kotlin/com/spartanlabs/testing/integration/build/TestSetSelectionIntegrationTest.kt
[t-cache]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/build-publishing/src/test/kotlin/com/spartanlabs/testing/integration/build/publishing/ConfigurationCacheReuseIntegrationTest.kt
[t-isolated]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/acceptance-tests/src/test/kotlin/com/spartanlabs/testing/nonfunctional/build/acceptance/ConfigurationCacheAndIsolatedProjectsNonFunctionalTest.kt
[t-publication]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/build-publishing/src/test/kotlin/com/spartanlabs/testing/integration/build/publishing/PublicationIntegrationTest.kt
[t-signing]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/build-publishing/src/test/kotlin/com/spartanlabs/testing/integration/build/publishing/SigningIntegrationTest.kt
[t-apidocs]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/1.2.0/build-publishing/src/test/kotlin/com/spartanlabs/testing/integration/build/publishing/ApiDocsIntegrationTest.kt
