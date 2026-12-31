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
