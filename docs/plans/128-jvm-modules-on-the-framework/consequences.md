# The JVM modules on the organization's build framework: consequences

## Header / Association

- **Covers:** [SpartanLaboratories/WebTools#128](https://github.com/SpartanLaboratories/WebTools/issues/128), "Move the
  JVM modules onto the build framework". The landing also closes
  [#104](https://github.com/SpartanLaboratories/WebTools/issues/104), the API dump and explicit API mode of
  `webtools-udp`, [#122](https://github.com/SpartanLaboratories/WebTools/issues/122), the POM's `git://` address, and
  [#131](https://github.com/SpartanLaboratories/WebTools/issues/131), the classes the Java-floor check left out.
- **What this document is:** what the change does to its surroundings and what it leaves behind:
  - the published artifacts;
  - the blast radius in this repository, on GitHub and in the documents;
  - adoption;
  - the sibling units and the neighbouring issues;
  - the known gaps, and the plan's assumptions;
  - the follow-ups.
- **Related:**
  - [`plan.md`](plan.md): the change, file by file;
  - the framework's roadmap, in which this is the unit `move-webtools-jvm`: [its units][units] and
    [its consequences][roadmap];
  - [the like move of KotlinBottools][kb89].

---

## 1. Published artifacts

The published files of all five modules change. Their APIs, their behaviour and their floors do not.

| Artifact | Version today | What its consumer sees |
|---|---|---|
| `webtools-udp` | 2.1.0 | the corrected POM; classes built by Kotlin 2.5 |
| `webtools-scraping` | 1.0.0a | the same, and no Logback: `logback-classic` and `logback-core` 1.2.3 came with it through `skrapeit` |
| `webtools-browser` | 1.0.0a | the corrected POM; classes built by Kotlin 2.5 |
| `webtools-http`, `webtools-http-jvm` and the test fixtures | 1.0.0a | the corrected POM; classes built by Kotlin 2.5 |
| `webtools-feeds`, `webtools-feeds-jvm` | 1.0.0 | the corrected POM; classes built by Kotlin 2.5 |

- **Each of the five takes a new version** with the landing ([plan, Version control](plan.md#version-control)). The
  changelog and the install lines follow it ([plan, Documentation impact](plan.md#documentation-impact)).
- **Every difference in the published files** is in [the plan's acceptance](plan.md#acceptance).
- **The floors stay:** Java 11, and Kotlin 2.2.0 for whoever compiles against a module. The Kotlin floor is now stated
  in the build, and `verifyKotlinFloor` checks it in the JVM modules.
- **No log line is lost with Logback.** The `slf4j-api` the module asks for uses no backend that old
  ([plan, The conventions](plan.md#the-conventions)). An application that wants log output declares its own backend, as
  before.
- **Versions already on Maven Central keep their files:** the `git://` address, and the Logback of `webtools-scraping`.
- **Not published:** `build-logic`, `webtools-http-commoncheck` and `webtools-feeds-commoncheck`.

---

## 2. Blast radius

### 2.1 This repository

- **The scripts:** both settings scripts, the root script, `build-logic`'s script and those of the three JVM modules.
- **`build-logic`:** the JVM convention shrinks to the values the three modules share, and the tests of what the
  framework proves go ([plan, The build's own tests](plan.md#the-builds-own-tests)).
- **The JVM modules' sources:** every public declaration states its visibility and its type, and each finding of static
  analysis is fixed, or suppressed where it stands. Three API dumps and `config/detekt/detekt.yml` are new.
- **The multiplatform modules:** no source changes but one test comment. They compile with Kotlin 2.5 at language
  version 2.2, and the compiler warns of that version once per compilation.
- **What behaves otherwise in a JVM module's build:**
  - A change of the public API fails `check` until `apiDump` has written the dump again.
  - A public declaration without its visibility, or without its type, does not compile.
  - A finding of detekt, or a dependency that brings a logging backend, fails `check`.
  - It compiles and tests on a JDK 21, whatever JDK runs Gradle.
  - Its tests find Logback at run time only. A module whose tests compile against it declares it, as `webtools-udp`
    does.
  - Its pages take every style sheet of `docs/dokka/styles` and every file of `docs/brand`. A missing one fails the
    pages of the root and of the multiplatform modules, and no longer those of a JVM module.
- **The tools' versions come with the framework's.** Moving to another release of it changes two lines, and what that
  release brings, a new finding of detekt or another Kotlin included, shows in the same change.
- **Documentation:** [plan, Documentation impact](plan.md#documentation-impact).

### 2.2 GitHub

- **The workflows run on a JDK 21** in place of 23. No job is added, and none changes its name.
- **The pull request's `Release` run** rehearses `webtools-scraping` and `webtools-browser` through the organization's
  shared workflow, for the first time with files that the framework wrote. It is no required check.
- **`release.yml` changes,** so no workflow can tag a commit from before the landing. Every released version has its
  tag.
- **The project site.** The deployment on the merge to `master` renders the reference with Dokka 2.3.1. The JVM modules'
  "View source" links name the default branch as `HEAD`.
- **The landing closes** #128, #104, #122 and #131.

### 2.3 Documents and boards

- **Earlier plan documents keep their text.** Where they name the old versions, conventions or checks, they describe the
  build of their time.
- **The state boards** are brought up to date with the landing: the build's tools, and the Gradle build's
  [type and adoption state](plan.md#the-builds-system-type-and-adoption-state).
- **The framework's roadmap** keeps these questions open until this move, and the change answers them:

  | Question there | Answer |
  |---|---|
  | Does WebTools keep tests that start nested builds? [`published-test-harness`][waits] waits to know | Yes, [15 classes](plan.md#interfaces-with-sibling-units). KotlinBottools has 12, so that unit's condition is met |
  | In what state is WebTools' build? [Its table][adoption] says declined | Augmented, and each addition is [planned](plan.md#the-builds-system-type-and-adoption-state) |
  | Does this move need a change to the framework ([A7][roadmap-assumptions])? | None. One gap of the framework stays ([section 6](#6-follow-ups)) |

- **R-134's worked example,** in SpartanLaboratories/.github, describes the Java floor as WebTools' own build made it.
  It changes with this move ([the roadmap, section 7.10][rules]).

---

## 3. Adoption

- **In scope, with this change:** the three JVM modules and the root script take the framework's plugins, and the whole
  build takes its catalog.
- **What stays WebTools' own, and until when,** is in
  [the plan's table](plan.md#the-builds-system-type-and-adoption-state).
- **`build-logic` applies no plugin of the framework to itself.** It is published nowhere and registers its own test
  sets.
- **detekt** reads the three JVM modules only.
- **Later adopters:** a new Kotlin/JVM module applies `webtools.kotlin-jvm-library`, states its POM name and
  description, and commits its API dump. It is on the framework from its first day.

---

## 4. Sibling units and neighbouring issues

What later units find here is in [the plan](plan.md#interfaces-with-sibling-units).

**Units of the framework's roadmap** ([in their order][units]):

- **[#129](https://github.com/SpartanLaboratories/WebTools/issues/129),** the multiplatform modules, is WebTools' second
  move. It waits for the framework's multiplatform plugin
  ([SpartanLabsBuildFramework#15](https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/issues/15)). Until
  then this build has two sets of conventions.
- **MyGameTools' move**
  ([MyGameTools#162](https://github.com/SpartanLabsGaming/MyGameTools/issues/162)) follows this one.
- **`published-test-harness`** has its condition met ([section 2.3](#23-documents-and-boards)).
- **`roots-adopt`,** the last unit, takes over the root's API reference and the theme.

**Neighbouring issues of this repository:**

| Issue | What this change means for it |
|---|---|
| [#108](https://github.com/SpartanLaboratories/WebTools/issues/108), versions in a catalog | The tools' versions are settled. The libraries' dependencies stay |
| [#116](https://github.com/SpartanLaboratories/WebTools/issues/116), each system's type and adoption state | The Gradle build's are stated. The other 12 systems stay |
| [#58](https://github.com/SpartanLaboratories/WebTools/issues/58), the repository's practices | The toolchain resolver is at `1.0.0`, and the workflows run on the JDK the JVM modules build on. The job that builds and tests, and the rest, stay |
| [#107](https://github.com/SpartanLaboratories/WebTools/issues/107), the split of the multiplatform libraries | Untouched. It attaches to #129 |
| [#81](https://github.com/SpartanLaboratories/WebTools/issues/81), `webtools-localhook` | As a Kotlin/JVM module it starts on the framework |
| [#50](https://github.com/SpartanLaboratories/WebTools/issues/50), a multiplatform `webtools-udp` | Such a module leaves the JVM convention again, for the one #129 brings |
| [#111](https://github.com/SpartanLaboratories/WebTools/issues/111), log capture in `webtools-udp`'s tests | Untouched. The tests' dependency on Logback is now a line of the module's own script |
| [#87](https://github.com/SpartanLaboratories/WebTools/issues/87), a timing test of `webtools-http` | Untouched. It can still fail a `check` on a loaded machine |
| #48, #49, #52, #53, #54, #56, #57, #110 and #130, all of `webtools-udp` | Untouched. A fix there now meets explicit API mode, the API dump and detekt |
| #80, #91, #93, #101, #105, #106, #109, #113, #124, #126 and #138 | Untouched |

**Consumers:**

- MyGameTools compiles against `WebTools` 2.0.0c, the single artifact from before the modules, with Kotlin 2.2.0
  ([the roadmap, section 2.4][who]). With that compiler it can take any of the five modules, after this change as
  before.
- KotlinBottools' adapter for WebTools
  ([KotlinBottools#9](https://github.com/SpartanLaboratories/KotlinBottools/issues/9)) is not written yet.
- No repository of the organization or of SpartanLabsGaming names `webtools-scraping` or `webtools-browser` in a build.

---

## 5. Known gaps

- **What the framework proves is not tested here again** ([plan, Deleted cases](plan.md#deleted-cases)). A fault of the
  framework that shows only in a build of this one's shape would show in the build itself, with no test to name it.
- **The published files are compared once.** No test repeats [the comparison](plan.md#acceptance) or the compile of a
  consumer on Kotlin 2.2.0.
- **No check holds the multiplatform modules' published files to the Kotlin floor.** `PublishedFloorsIntegrationTest`
  holds their convention to it.
- **No library has been released through the framework's publishing plugin.** The rehearsal checks unsigned files. Maven
  Central's own validation meets them first at the release of one of the three JVM modules.
- **The JVM modules' API reference links Java's own types to Java 21's documentation,** while the modules run on Java
  11 and newer. A reader on Java 11 can meet a member their Java does not have. The multiplatform modules' links lead
  to Java 11's.
- **`skrapeit` still brings a `logback.xml`.** `skrapeit-browser-fetcher` 1.1.5 has one at the root of its jar. An
  application that logs with Logback and has no configuration of its own takes that one, as before.
- **Some test cases depend on the machine that runs them** ([plan](plan.md#cases-that-depend-on-the-machine)), so
  `check` can fail on a machine where nothing is wrong with the code.
- **Nothing tells this repository of a new release of the framework.** The two lines that name its version move by hand.
- **No job runs `check`** on a push or a pull request (#58).

**The plan's assumptions** ([plan](plan.md#assumptions)):

| Assumption | What holds |
|---|---|
| Maven Central serves the framework's `1.2.0` to every machine and runner | The pull request's `CI` run is the first to show it on GitHub's runners |
| The shared rehearsal accepts the new POM values and files | The pull request's `Release` run is the first to show it |
| No application relies on the Logback that `skrapeit` brought | None of the organization's does. Who else uses `webtools-scraping` is not known |
| Gradle finds or can download a JDK 21 | The three workflows set one up. Elsewhere the resolver that the settings apply downloads it |

---

## 6. Follow-ups

**Of earlier units.** [The plan](plan.md#sequencing-and-follow-ups) lists each with its document:

- **Closed:** the toolchain resolver's bump, the Kotlin plugin's move that Gradle 10 forces (KT-78620), and the tools'
  versions in two scripts.
- **Possible now:** `jdk11-test-launcher`, the tests on a Java 11 runtime (with #58).
- **Still open:** `floor-scan-message`, the scan's wording for a version that is no number. The scan leaves with #129.

**Left by this change:**

- **In this repository:**
  - the install lines of the README and the project site, for each module whose release does not follow the landing at
    once ([plan, Documentation impact](plan.md#documentation-impact));
  - splitting the large classes of `webtools-udp` whose size findings are suppressed;
  - the rise of the Kotlin floor, when a framework release brings a Kotlin without language version 2.2, or when the
    first seam of a published module is marked `@SupportedExtension` ([plan, Risks](plan.md#risks-and-edge-cases));
  - the test cases that depend on the machine ([section 5](#5-known-gaps)).
- **In SpartanLabsBuildFramework:**
  - the edition of Java's documentation in the API reference, taken from the Java floor in place of the toolchain;
  - its roadmap's record of this move ([section 2.3](#23-documents-and-boards)).
- **In SpartanLaboratories/.github:** R-134's worked example.

[units]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/main/docs/plans/65-roadmap-after-1-0-0/architecture.md#101-the-units-in-order
[who]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/main/docs/plans/65-roadmap-after-1-0-0/architecture.md#24-who-compiles-against-whom
[rules]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/main/docs/plans/65-roadmap-after-1-0-0/architecture.md#710-organization-rules-and-documents
[roadmap]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/main/docs/plans/65-roadmap-after-1-0-0/consequences.md
[adoption]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/main/docs/plans/65-roadmap-after-1-0-0/consequences.md#3-adoption
[waits]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/main/docs/plans/65-roadmap-after-1-0-0/consequences.md#82-what-waits
[roadmap-assumptions]: https://github.com/SpartanLaboratories/SpartanLabsBuildFramework/blob/main/docs/plans/65-roadmap-after-1-0-0/consequences.md#10-the-plans-assumptions
[kb89]: https://github.com/SpartanLaboratories/KotlinBottools/blob/main/docs/plans/89-library-on-the-framework/consequences.md
