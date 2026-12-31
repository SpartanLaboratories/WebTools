# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to
[Semantic Versioning](https://semver.org/spec/v2.0.0.html). Each module is versioned by its own build file.

## [Unreleased]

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

## [webtools-udp 2.1.0] - 2026-12-25

### Added

- `webtools-udp`: `MultiConnectionUDPServer`, `MultiConnectionUDPClient` and `UDPSendReceiveServer` each have a new
  constructor that takes `repeatedWarningWindowMillis`, the window of the new limit on repeated warnings (protected on the
  server). The constructors without it use `MultiConnectionUDPServer.DEFAULT_REPEATED_WARNING_WINDOW_MILLIS` (10 seconds),
  `MultiConnectionUDPServer.DISABLED_REPEATED_WARNING_WINDOW` (`0`) writes every warning in full, and a negative value
  throws `IllegalArgumentException`. Every earlier constructor form stays (Issue #41).

### Changed

- `webtools-udp`: when incoming datagrams repeat a warning, only the first of its kind is written in full at WARN.
  Further ones within the window are written at DEBUG, and one WARN then gives their count. This covers the
  dropped-datagram and truncated-datagram warnings, the refusal of a malformed `Iam`, the warning for a throwing
  `admit` and the server's warning for a datagram it failed to handle. It is on by default, so a log holds fewer WARN
  lines, and anything that counts them or alerts on their number sees fewer. Drops, replies and delivery are unchanged
  (Issue #41).

## [1.0.0a] - 2026-12-22

### Fixed

- `webtools-http`: a call returns a failure when its transport throws a `CancellationException` while the caller is still
  active, such as an inner `withTimeout` that expires. `UrlFetcher` threw the exception, which ended the caller's
  coroutine as cancelled with no failure reported; it now returns `TransportFailure.Io` with the exception as its cause,
  and `UpstreamClient` returns the same in place of an `IllegalStateException`. A custom budget whose `utilisation()`
  throws one falls back to the response's own `Retry-After`, or to zero, as for any other exception. The caller's own
  cancellation still propagates. No public API change (Issue #115).

## [2.0.1a] - 2026-11-21

### Fixed

- `webtools-udp`: the client accepts a datagram only from the server endpoint it handshook with, on every receive
  branch. 2.0.1 screened the source on the reliable channel's branch alone, so a datagram from any other address was
  acted on as if the server had sent it: an `0x81` probe was answered, an `0x82` completed an in-flight probe in the
  link-quality estimate, and an `0x90` reached the unreliable handler. Such a datagram is now dropped before its tag is
  read, with one DEBUG line naming both addresses. A server whose replies leave from another address than the one the
  client sent to loses its inbound keepalive, probe and unreliable datagrams to this, as it already lost its reliable
  ones. The reply `handshake()` waits for stays unscreened, tracked as
  [#110](https://github.com/SpartanLaboratories/WebTools/issues/110). Gradle orders `2.0.1a` below `2.0.1`, so a
  dependency graph that also asks for `2.0.1` resolves to the unfixed `2.0.1` unless `2.0.1a` is requested `strictly`.
  No public API or wire change (Issue #39).

## [2.0.1] - 2026-11-08

### Added

- The Dokka API reference of every published module, at <https://spartanlaboratories.github.io/WebTools/api/>, with the
  project site at <https://spartanlaboratories.github.io/WebTools/>.
- A CI job that generates the reference on every push and pull request and fails on a broken KDoc link or an undocumented
  public declaration.

### Changed

- `webtools-udp`: the javadoc jar carries the Dokka API reference in place of an empty placeholder.

### Fixed

`webtools-udp` 2.0.1 supersedes 2.0.0a, which was never published, and carries its two fixes. No public API change.

- `webtools-udp`: the server answers an `Iam` whose name slot is missing or empty, or whose credential slot is present but
  empty, with `REFUSED malformed` from any origin. 2.0.0 registered the empty-name and empty-credential shapes and left a
  bare `Iam` unanswered. On the wire only those three malformed shapes change (Issue #38).
- `webtools-udp`: the class files are Java 11 bytecode built against the Java 11 API, and the Gradle Module Metadata
  declares `org.gradle.jvm.version` 11. 2.0.0 shipped Java 23 bytecode, which consumers on JDK 11 to 22 could not load
  (Issue #47).

## [1.0.0] - 2026-11-08

### Added

- `webtools-http`: `OkHttpTransport`, the supplied `HttpTransport`, and its factory
  `OkHttpTransport(userAgent, policy)`. It sends one request per hop and never retries; follows `301 302 303 307 308`
  itself for `GET` and `HEAD` under one deadline, judging every hop with the outbound-URL policy and stripping
  sensitive headers on an origin change; reads a capped, decoded body inside the callback so cancelling the caller
  stops the read; refuses twelve request headers the transport controls; maps every OkHttp failure onto
  `TransportFailure`; and closes with `close()`.
- `webtools-http`: the response cache. The port `ResponseCache` (`getOrLoad` with and without
  a per-call `maxAge`, `invalidate`, `invalidateAll`, `stats`, `close`; implementing it needs the opt-in) with its
  values `CacheKey`, `CachePolicy` (built with `CachePolicy(ttl) { missTtl = … }`), `Lookup` (`Found`, with a weight
  of at least 1, and `Missing`) and `CacheStats`; `ResponseCache.Disabled`, the pass-through that stores and shares
  nothing; and `CaffeineResponseCache`, the supplied JVM cache, built with `CaffeineResponseCache { }`: N concurrent
  callers of one key cost one load, a value and a confirmed miss are stored for their own lifetimes, a weight bound
  limits what is stored, a `Found` heavier than `maxWeight` is delivered but not stored, failures are never stored,
  a loader's `Error` reaches every waiter, `close()` ends every waiting call with `Closed`, and one `DEBUG` line per
  load end says whether the result was stored or why not. Its `timeSource`, `loadDispatcher` and
  `maintenanceExecutor` are builder properties, so one virtual clock drives it under test.
- `webtools-http`: the call budget. The port `CallBudget` (`acquire` with a fail-fast `maxWait`,
  `utilisation`, `flush`, `close`; implementing it needs the opt-in) with `Permit` (`complete`, `complete(signals)`,
  `release`), `withPermit`, `CallBudget.Unlimited`, and the vocabulary `Lane`, `RateWindow` (built with
  `RateWindow(name, published, period) { margin = …; hard = … }`), `RateSignals`, `WindowReading`, `BudgetUtilisation`
  and `WindowUtilisation`; `RetryAfter.parse` (seconds or any of RFC 9110's three HTTP-date forms) and
  `RateSignalsReader` with `Standard` (`429`, or `503` with a parseable `Retry-After`); the seams `BudgetStore` with
  `InMemoryBudgetStore`, `BudgetSnapshot` and `WindowSnapshot`, and `BudgetObserver` with `BudgetObserver.None` and
  `BudgetEvent` (`Granted`, `Refused`, `Paused`, `HardStop`, `Reconciled`, `StoreFailed`, `Restored`) and its
  vocabularies `PauseSource` and `StoreOperation`; and `WindowedCallBudget`, the supplied budget, built with
  `WindowedCallBudget(windows) { }`: epoch-aligned windows with a boundary guard, per-lane held-back floors, first come
  first served within a lane up to `maxQueued` waiting calls, waits that are refunded and re-planned when a caller is
  cancelled, pauses from `Retry-After`, `resetIn` or the next boundary, server counts that only raise local usage, a
  hard window saved write-ahead through its `BudgetStore` and restored once after a restart, a store failure that is
  reported as `StoreFailed` while grants continue (a store call is bounded by `storeTimeout` and tried again after
  `storeRetryInterval`; an `Error` the store throws propagates to the caller), a `flush()` that writes the exact
  counts, with a zero for a hard window whose grants were all released, so a crash after it never under-counts, and a
  non-suspending `close()` that ends every waiting call with `Closed`. Its `timeSource` and `wallClock` are builder
  properties, so one virtual clock drives it under test.
- `webtools-http` test fixtures: `LoopbackTransports.untrusted` and `trusted`, `MockWebServer.webtoolsUrl(path)`,
  `Fixture.toMockResponse(method)` and `MockWebServer.enqueue(fixture, method)`.
- `webtools-http` test fixtures: `RecordingBudgetObserver` and `FakeBudgetStore`, a scripted `BudgetStore` with
  `loadDelay` and `saveDelay` in virtual time and failures injected by `failLoads` and `failSaves` (each takes a
  `times` of at least 1).
- `webtools-http`: the call facades. `Endpoint`, declared once with
  `Endpoint(id, decode) { ttl = …; missTtl = …; cost = …; lane = …; misses(404) }` (the decoder is the second argument;
  `missTtl` follows `ttl` unless set), and the per-call `CallSpec` and `FetchSpec`. `UpstreamClient` calls the endpoints
  of one upstream from a base URL: it checks each request against the outbound-URL policy first (a refusal costs
  nothing), serves a `GET` from the response cache, takes a budget permit inside the cache's loader (so N concurrent
  callers cost one permit and one request) and sends through the transport. A throttle is `RateLimited` (its
  `retryAfter` is the longer of the server's `Retry-After` and the budget's pause), a declared miss status is
  `Lookup.Missing`, a `2xx` the decoder rejects is `DecodeFailure`, any other status is `UpstreamError`, and nothing is
  ever retried or cached as a failure. Only `InvalidRequest` releases a permit; every other transport failure leaves it
  spent. Built with `UpstreamClient(transport, baseUrl) { … }`, or on the JVM with
  `UpstreamClient(baseUrl, userAgent) { … }`, which owns an `OkHttpTransport`, a `CaffeineResponseCache` and the
  `WindowedCallBudget` of `budget(windows)` and raises OkHttp's concurrency limits to the budget's `maxBurst`;
  `defaultMaxWait` is 5 seconds; `close()` closes what the client built, in the order cache, budget, transport, and
  `flush()` writes a persistent budget's exact counts. `UrlFetcher` fetches administrator-supplied URLs with the
  policy's pre-check first, a budget (`Unlimited` by default) and no cache: every status is the response except a
  throttle; built with `UrlFetcher(transport, policy) { … }`, or on the JVM with `UrlFetcher(userAgent)`, which owns a
  transport under the `Untrusted` defaults, and `UrlFetcher(userAgent, policy)`, one under the given policy.
  `UpstreamFailure.RateLimited.retryAfter` now means "how long to wait before calling again".
- `webtools-http` test fixtures: `LoopbackFetchers`, whose `untrusted` and `trusted` each build a `UrlFetcher` for a
  loopback `mockwebserver3` server; the fetcher owns the matching `LoopbackTransports` transport. `untrusted` relaxes
  the pre-check for loopback exactly as `LoopbackTransports` relaxes the transport, so every other `Untrusted` rule
  stays live; `trusted` forces cleartext on in both and relaxes nothing.
- `webtools-feeds`: RSS 0.90 to 2.0, RSS 1.0 and Atom 0.3 and 1.0 behind a hardened parser port. The
  port `FeedParser` (implementing it needs the opt-in) with `FeedInput` and `FeedLimits` (ten bounds that can only be
  tightened: entries, text, id and link length, categories, enclosures, and the document's depth, attributes per
  element, elements and distinct namespace URIs); the model `Feed`, `FeedEntry` (an id that is never blank and is frozen:
  the guid or Atom id, else the link, else a SHA-256 digest `webtools-feeds:v1:…`) and `FeedEnclosure`; the failure group
  `FeedFailure` (`NotAFeed`, `Malformed`, `Refused`, `LimitExceeded`) with its reasons `NotAFeedReason`, `FeedRefusal`
  and `FeedLimit`; `FeedValidators` and the sealed `FeedFetch` (`Fetched`, `NotModified`, both reporting the final URL
  and a permanent move); `FeedFetcher`, a stateless conditional GET over `UrlFetcher` (`If-None-Match` and
  `If-Modified-Since` verbatim, a `304` as a value, only `200` and `203` parsed, parses bounded by a semaphore and a
  dispatcher, every `UrlFetcher` failure passed through unchanged, `Closed("feed fetcher")` after `close()`), built with
  `FeedFetcher(urlFetcher) { }` or, on the JVM, `FeedFetcher.untrusted(userAgent) { }` and
  `FeedFetcher.untrusted(userAgent, policy) { }`, which own their `UrlFetcher` and close it with the fetcher; and
  `RomeFeedParser`, the supplied parser over Rome 2.1.0: a DOCTYPE or other markup declaration, an encoding outside the
  set it reads, a prolog over 64 KiB and a prolog that decodes two ways are refused before any parser runs, the
  parser's SAX settings are its own per parse, and the four structural limits are enforced in the same pass.
- `webtools-feeds-commoncheck` (new, unpublished): compiles `webtools-feeds`' `commonMain` for `js` so a JVM API in
  common code is a compile error; part of `./gradlew build`.

### Changed

- `webtools-http` test fixtures: `FakeHttpTransport`'s `maxResponseBytes` cap is no longer applied to a response to a
  `HEAD` request or to a `1xx`, `204` or `304` status, as the real transport reads no body for them.
