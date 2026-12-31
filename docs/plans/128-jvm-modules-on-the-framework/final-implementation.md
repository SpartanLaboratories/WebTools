# JVM modules on the build framework - as built

## Deviations

- **`FailsOnFirstCount.warn` in `RepeatedWarningLimitTest` calls `kotlin.error(…)`, not `error(…)`** (plan: stage
  `static-analysis`, "Test sources of `webtools-udp`", the `UseCheckOrError` row). The class is itself an SLF4J
  `Logger`, so a plain `error("the log target failed")` there resolves to `Logger.error(String)`: it writes a line and
  throws nothing, and the test then sees three count lines in place of two. The qualified name calls the function the
  plan means, with the same message and the same exception type as before.
- **Two README sentences name what they mean** (plan: stage `texts`, `README.md`). "Change shared build behaviour
  there" says "in `build-logic/`", since the paragraph on the build framework now stands before it, and "The JVM
  modules are built by" says "The Kotlin/JVM modules", since the multiplatform modules are JVM modules too.
