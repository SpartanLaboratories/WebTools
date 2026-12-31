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
- **Two lines of `FakePeriodicSchedule`'s KDoc say "timer thread"** where they used the `java.util.concurrent` term
  for what runs the tasks (plan: stage `static-analysis`, "Test sources of `webtools-udp`", which does not ask for it).
  The wording is plainer and the meaning is the same: the test double has no thread at all.
- **The constructor test of `IdleTimeoutValidationGatingTest` is named "the constructors are exactly the four
  JvmOverloads arities, int-long-int-long and the synthetic one"** (plan: stage `static-analysis`, "Long test names").
  The name in the plan's table counts four constructors with the full one among them; the test asserts five beside the
  synthetic one.
- **Tests are added beyond the plan's test plan.** The first three had inputs no test covered; the last gives the
  gating set its own case of the changed scan, whose inputs `JavaFloorScanComponentTest` already covers:
  - `ReliableReorderBufferTest`: buffered messages drain in order across the sequence wrap, from 65534 over 65535 to 0.
  - `HandshakeCoordinatorReliableTest`, `MultiConnectionUDPClientFramingTest` and `MultiConnectionUDPClientReliableTest`:
    a datagram on channel `0xFF` is logged as `0xff`, not as a sign-extended number.
  - `ConnectorSkrapeTest`, a new integration class of `webtools-scraping`: `Connector.skrape` fetches a page from a
    loopback server, on the tests' class path and with Logback off it.
  - `JavaFloorScanGatingTest`, a new gating class of `build-logic`: a class above the floor is reported under
    `META-INF/versions/11` and ignored under `META-INF/versions/17`.
