# `webtools-udp`: a limit on repeated warnings, as built

Where the build differs from the [plan](plan.md).

## Deviations

- **The client's constructor test has a new name too.** `MultiConnectionUDPClientConstructorGatingTest`
  (Test plan, "gating"). The plan renames only the server's arity test. The client's test name said that the set is
  the four `JvmOverloads` arities and the internal constructor, which the new constructor makes untrue, so its name
  now lists the constructor with the window and the synthetic one as well.
- **The timer releases its thread after the task, not before it.** `OneShotScheduler.schedule` and `finished`, which
  was `due` ("`OneShotScheduler.kt` (new)", and "Lock order" under "Decisions that shape the code"). In the plan's code
  the last due task gives up the thread before it runs, so while one count is stuck in a blocked log target, each later
  window starts another thread. As built, a task counts as unfinished until it has returned or thrown, so later counts
  wait for the one thread. The timer still holds no schedule lock while a task runs; it takes that lock after the task
  instead of before it. A due task can therefore be waiting for the thread when `shutdown()` is called. It still runs,
  after the running one, and finds nothing to write, because `close()` has already taken every count. The KDoc of
  `OneShotSchedule.shutdown` adds this, and the KDoc of `RepeatedWarningLimit` says that later counts wait for a blocked
  one. §8 of the architecture document describes this order, not the plan's.
- **`close()` guards each count by itself.** `RepeatedWarningLimit.close` ("`RepeatedWarningLimit.kt` (new)"). The
  plan's code stops at the first count whose write throws, loses the counts after it and throws, although its "Failure
  handling" says that `close` never throws. As built, every other count is still written and `close()` returns.
  A failed write is therefore not reported to the caller either. The `@return` of `UDPSendReceiveServer.stopListening`
  ("KDoc" in the plan) promises only that the listen socket was released, and those of `shutDown()` and of both
  `stop()` functions say that a lost count is not reported.
- **More tests than the Test plan lists**, for behaviour it left unproven:
  - gating: `RepeatedWarningLimitGatingTest`, new. The three constructor tests also check that each supported form is
    public or protected.
  - deterministic: `WarningKindTest` compares every phrase with its text.
  - component: `RepeatedWarningLimitTest` covers a repeat that comes after the window's end but before its count, a
    count that could not be scheduled, and a log target that throws. `HandshakeCoordinatorRepeatedWarningTest` covers
    two connections' engines on the coordinator's one limit, and the credential of a throwing `admit`.
  - integration: `OneShotSchedulerTest` covers a task that blocks while others come due, a task that throws, and
    one that runs during `shutdown()`. `MultiConnectionUDPServerRepeatedWarningTest` covers the server's truncation warning.
  - nonfunctional: `OneShotSchedulerNonFunctionalTest`, new. `RepeatedWarningLimitNonFunctionalTest` also closes the
    limit while its callers are still calling.
- **What the rejected windows show.** `RepeatedWarningWindowValidationGatingTest` (Test plan, "gating"). A second
  rejected value shows that the first one bound nothing only where the port is fixed: the server's common port and the
  listen port of `UDPSendReceiveServer`. The client's port is ephemeral, so its test claims the rejection alone.
- **Six older comments are more specific.** Five in the KDoc of `MultiConnectionUDPServer` and one at the top of
  `ReliableChannelEngineRetransmitSchedulingTest`, outside the plan. Each spoke of a timer in general terms; it now says
  which one it means (keepalive, probe, retransmit or daemon). No code changes with them.
