# JVM modules on the build framework - as built

## Deviations

- **`FailsOnFirstCount.warn` in `RepeatedWarningLimitTest` calls `kotlin.error(…)`, not `error(…)`** (plan: stage
  `static-analysis`, "Test sources of `webtools-udp`", the `UseCheckOrError` row). The class is itself an SLF4J
  `Logger`, so a plain `error("the log target failed")` there resolves to `Logger.error(String)`: it writes a line and
  throws nothing, and the test then sees three count lines in place of two. The qualified name calls the function the
  plan means, with the same message and the same exception type as before.
