/* board.js: board.json as a script, written by plan/scripts/embed.js beside the board for its live view (plan/RULES.md §1). Do not edit: edit board.json and re-embed. */
window.dashboardLive&&window.dashboardLive("board",
{
  "schema": "work-board/1",
  "repo": "SpartanLaboratories/WebTools",
  "generated": "2026-12-31T01:35:01Z",
  "asOf": "2026-12-31",
  "tree": {
    "ref": "master",
    "sha": "58beb46"
  },
  "links": {
    "repoBoard": "../dashboards/index.html",
    "readme": "README.md"
  },
  "systems": [
    {
      "slug": "webtools-udp",
      "name": "webtools-udp",
      "slot": 1,
      "top": "webtools-udp",
      "status": "built",
      "board": "docs/dashboards/webtools-udp/index.html"
    },
    {
      "slug": "gradle-build",
      "name": "Gradle build",
      "slot": 4,
      "top": "Gradle build",
      "status": "built",
      "board": "docs/dashboards/gradle-build/index.html"
    },
    {
      "slug": "webtools-http-core",
      "name": "webtools-http common core",
      "slot": 5,
      "top": "webtools-http",
      "status": "built",
      "board": "docs/dashboards/webtools-http-core/index.html"
    },
    {
      "slug": "webtools-http-test-fixtures",
      "name": "published test fixtures",
      "slot": 5,
      "top": "webtools-http",
      "status": "built",
      "board": "docs/dashboards/webtools-http-test-fixtures/index.html"
    },
    {
      "slug": "webtools-http-url-policy",
      "name": "outbound-URL policy",
      "slot": 5,
      "top": "webtools-http",
      "status": "built",
      "board": "docs/dashboards/webtools-http-url-policy/index.html"
    },
    {
      "slug": "webtools-http-transport",
      "name": "OkHttp transport",
      "slot": 5,
      "top": "webtools-http",
      "status": "built",
      "board": "docs/dashboards/webtools-http-transport/index.html"
    },
    {
      "slug": "webtools-http-cache",
      "name": "response cache",
      "slot": 5,
      "top": "webtools-http",
      "status": "built",
      "board": "docs/dashboards/webtools-http-cache/index.html"
    },
    {
      "slug": "webtools-http-budget",
      "name": "call budget",
      "slot": 5,
      "top": "webtools-http",
      "status": "built",
      "board": "docs/dashboards/webtools-http-budget/index.html"
    },
    {
      "slug": "webtools-http-facades",
      "name": "call facades",
      "slot": 5,
      "top": "webtools-http",
      "status": "built",
      "board": "docs/dashboards/webtools-http-facades/index.html"
    },
    {
      "slug": "webtools-feeds",
      "name": "webtools-feeds",
      "slot": 6,
      "top": "webtools-feeds",
      "status": "built",
      "board": "docs/dashboards/webtools-feeds/index.html"
    },
    {
      "slug": "webtools",
      "name": "WebTools",
      "slot": 0,
      "top": "WebTools",
      "status": "built",
      "board": "docs/dashboards/index.html"
    }
  ],
  "groups": [
    {
      "key": "other",
      "issue": null,
      "title": "Other runs, oldest first",
      "board": null
    }
  ],
  "rows": [
    {
      "issue": 38,
      "title": "Handshake parsing accepts an empty peer name on extra whitespace",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-24",
      "parent": null,
      "waitsOn": [],
      "blocks": [],
      "board": "38-handshake-empty-name/dashboard.html",
      "folder": "38-handshake-empty-name/",
      "branch": null,
      "system": "webtools-udp",
      "step": "landed",
      "detail": "Merged through PR #59 as 806ce8e; the board was written after the fact as the worked example.",
      "since": "2026-10-20",
      "updated": "2026-10-20",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "findings": {
            "documentation": 10,
            "test": 8
          },
          "note": "Stage C added to the plan"
        },
        {
          "pass": 2,
          "verdict": "changes-requested",
          "findings": {
            "documentation": 4,
            "test": 1
          },
          "note": "5 LOW items; Stage D added; no third review run, by the maintainer's decision"
        }
      ],
      "qaMax": null,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 59,
        "merge": "806ce8e",
        "version": "webtools-udp 2.0.0a",
        "date": "2026-10-20"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "webtools-udp",
      "run": {
        "visits": [],
        "activeMs": null,
        "untimed": 8,
        "rows": 11,
        "asBuilt": {
          "amended": 6,
          "as-planned": 5
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": null,
            "findings": {
              "documentation": 10,
              "test": 8
            },
            "route": null
          },
          {
            "pass": 2,
            "verdict": "changes-requested",
            "at": null,
            "findings": {
              "documentation": 4,
              "test": 1
            },
            "route": null
          }
        ],
        "sized": null,
        "merged": null
      },
      "group": "other",
      "order": 0
    },
    {
      "issue": 39,
      "title": "Client only checks datagram origin on the reliable-channel receive branch",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-24",
      "parent": null,
      "waitsOn": [],
      "blocks": [],
      "board": "39-client-origin-screening/dashboard.html",
      "folder": "39-client-origin-screening/",
      "branch": null,
      "system": "webtools-udp",
      "step": "landed",
      "detail": "Landed in PR #112.",
      "since": "2026-11-22T04:34:59Z",
      "updated": "2026-11-22T04:34:59Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-11-22",
          "at": "2026-11-22T03:21:12Z",
          "findings": {
            "documentation": 0,
            "test": 3,
            "code": 1
          },
          "severity": {
            "minor": 3,
            "other": 1
          },
          "route": "on-the-spot",
          "report": "build/reports/tests/index.html",
          "reportCopy": "39-client-origin-screening/ca070e8d/tests/index.html",
          "note": "The fix is correct, and its regression tests fail before it for the right reasons. Three minor items are fixed on the spot: component cases for an off-origin reserved tag, a malformed `0x81`, a malformed `0x90` and an empty datagram, and a wait on the drop line in place of a fixed sleep in the older off-origin `0xA0` test (Off-origin receive tests); and a §9 row in the protocol document for clients before this release (Client receive-loop origin screening). The fourth item, component tests on real loopback sockets, is the module's standing pattern: changing it needs a socket-free receive seam, so it is not changed here.",
          "inPlace": "fixed"
        }
      ],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 112,
        "merge": "98b7749669f99bded453f7293609317677e4cb05",
        "version": null,
        "date": "2026-11-22"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "webtools-udp",
      "run": {
        "visits": [
          {
            "step": "plan",
            "label": "Plan",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-22T02:15:29Z",
            "to": "2026-11-22T02:41:58Z",
            "ms": 1589000
          },
          {
            "step": "branch",
            "label": "Branch",
            "family": "build",
            "shade": 0,
            "from": "2026-11-22T02:41:58Z",
            "to": "2026-11-22T02:45:14Z",
            "ms": 196000
          },
          {
            "step": "implementation",
            "label": "Implementation",
            "family": "build",
            "shade": 100,
            "from": "2026-11-22T02:45:14Z",
            "to": "2026-11-22T03:00:55Z",
            "ms": 941000
          },
          {
            "step": "qa",
            "label": "Quality Review 1",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-22T03:00:55Z",
            "to": "2026-11-22T03:21:12Z",
            "ms": 1217000
          },
          {
            "step": "remediation",
            "label": "Correction",
            "family": "checking",
            "shade": 100,
            "from": "2026-11-22T03:21:12Z",
            "to": "2026-11-22T03:26:12Z",
            "ms": 300000
          },
          {
            "step": "document",
            "label": "Document",
            "family": "landing",
            "shade": 0,
            "from": "2026-11-22T03:26:12Z",
            "to": "2026-11-22T04:33:48Z",
            "ms": 4056000
          },
          {
            "step": "landing",
            "label": "Landing",
            "family": "landing",
            "shade": 50,
            "from": "2026-11-22T04:33:48Z",
            "to": "2026-11-22T04:34:53Z",
            "ms": 65000
          },
          {
            "step": "merge",
            "label": "Merge",
            "family": "landing",
            "shade": 100,
            "from": "2026-11-22T04:34:53Z",
            "to": "2026-11-22T04:34:59Z",
            "ms": 6000
          }
        ],
        "activeMs": 8370000,
        "untimed": 1,
        "rows": 2,
        "asBuilt": {
          "amended": 2
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": "2026-11-22T03:21:12Z",
            "findings": {
              "documentation": 0,
              "test": 3,
              "code": 1
            },
            "route": "on-the-spot"
          }
        ],
        "sized": "2026-11-22T02:15:29Z",
        "merged": "2026-11-22T04:34:59Z"
      },
      "group": "other",
      "order": 1
    },
    {
      "issue": 41,
      "title": "webtools-udp: rate-bound the per-datagram-drop WARN logs on server and client",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-26",
      "parent": null,
      "waitsOn": [],
      "blocks": [],
      "board": "41-rate-bound-drop-warnings/dashboard.html",
      "folder": "41-rate-bound-drop-warnings/",
      "branch": "feat/issue-41-rate-bound-drop-warnings",
      "system": "webtools-udp",
      "step": "document",
      "detail": "Document: 7 of 7 stages done; every stage done.",
      "since": "2026-12-25T18:33:22Z",
      "updated": "2026-12-25T19:53:24Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-12-25",
          "at": "2026-12-25T17:51:59Z",
          "findings": {
            "test": 13,
            "code": 3
          },
          "severity": {
            "minor": 4,
            "other": 12
          },
          "route": "remediation",
          "note": "All 684 automated tests of the module passed. Two faults in rare conditions: the timer's thread is released before its count is written, so a blocked log target gathers one waiting thread per window; and a log target that throws while the limit closes loses the remaining counts. The other findings are missing or timing-dependent tests around late timers, closing during warnings and the shared limit.",
          "report": "build/reports/tests/index.html",
          "reportCopy": "41-rate-bound-drop-warnings/ca070e8d/tests/index.html"
        },
        {
          "pass": 2,
          "verdict": "changes-requested",
          "date": "2026-12-25",
          "at": "2026-12-25T18:15:33Z",
          "findings": {
            "test": 2,
            "code": 2
          },
          "severity": {
            "minor": 0,
            "other": 4
          },
          "route": "remediation",
          "note": "All 697 automated tests passed, and five repeats of the timing and contention classes were clean. Both earlier faults are fixed. Left: the test of the timer's one thread seldom catches the old order; no test covers a timer task that throws; the timer's shutdown comment says a due task is dropped, though it still runs; and the return comment of stopListening promises that the open count was written, which it no longer reports.",
          "report": "build/reports/tests/index.html",
          "reportCopy": "41-rate-bound-drop-warnings/949b5d33/tests/index.html"
        },
        {
          "pass": 3,
          "verdict": "changes-requested",
          "date": "2026-12-25",
          "at": "2026-12-25T18:32:49Z",
          "findings": {
            "test": 0,
            "code": 1
          },
          "severity": {
            "minor": 1,
            "other": 0
          },
          "route": "on-the-spot",
          "note": "All 698 automated tests passed and no fault was found in the code or the tests. The one finding: the as-built record did not list five reworded comments in the server's source.",
          "report": "build/reports/tests/index.html",
          "reportCopy": "41-rate-bound-drop-warnings/dda89436/tests/index.html",
          "inPlace": "fixed"
        }
      ],
      "qaMax": 3,
      "status": "building",
      "fixOf": null,
      "landed": null,
      "reconciliation": {
        "state": "planned",
        "landed": null,
        "total": null
      },
      "active": true,
      "systemName": "webtools-udp",
      "run": {
        "visits": [
          {
            "step": "interview",
            "label": "Interview · visit 1",
            "family": "planning",
            "shade": 33,
            "from": "2026-12-25T02:14:13Z",
            "to": "2026-12-25T02:16:49Z",
            "ms": 156000
          },
          {
            "step": "interview",
            "label": "Interview · visit 2",
            "family": "planning",
            "shade": 33,
            "from": "2026-12-25T02:50:03Z",
            "to": "2026-12-25T03:05:57Z",
            "ms": 954000
          },
          {
            "step": "interview",
            "label": "Interview · visit 3",
            "family": "planning",
            "shade": 33,
            "from": "2026-12-25T08:15:47Z",
            "to": "2026-12-25T08:23:44Z",
            "ms": 477000
          },
          {
            "step": "research",
            "label": "Research",
            "family": "planning",
            "shade": 67,
            "from": "2026-12-25T08:23:44Z",
            "to": "2026-12-25T09:12:08Z",
            "ms": 2904000
          },
          {
            "step": "plan",
            "label": "Plan",
            "family": "planning",
            "shade": 100,
            "from": "2026-12-25T09:12:08Z",
            "to": "2026-12-25T17:19:26Z",
            "ms": 29238000
          },
          {
            "step": "branch",
            "label": "Branch",
            "family": "build",
            "shade": 0,
            "from": "2026-12-25T17:19:26Z",
            "to": "2026-12-25T17:21:45Z",
            "ms": 139000
          },
          {
            "step": "implementation",
            "label": "Implementation",
            "family": "build",
            "shade": 100,
            "from": "2026-12-25T17:21:45Z",
            "to": "2026-12-25T17:39:32Z",
            "ms": 1067000
          },
          {
            "step": "qa",
            "label": "Quality Review 1",
            "family": "checking",
            "shade": 0,
            "from": "2026-12-25T17:39:32Z",
            "to": "2026-12-25T17:51:59Z",
            "ms": 747000
          },
          {
            "step": "remediation",
            "label": "Correction",
            "family": "checking",
            "shade": 100,
            "from": "2026-12-25T17:51:59Z",
            "to": "2026-12-25T18:02:00Z",
            "ms": 601000
          },
          {
            "step": "qa",
            "label": "Quality Review 2",
            "family": "checking",
            "shade": 0,
            "from": "2026-12-25T18:02:00Z",
            "to": "2026-12-25T18:15:33Z",
            "ms": 813000
          },
          {
            "step": "remediation",
            "label": "Correction of Quality Review 2",
            "family": "checking",
            "shade": 100,
            "from": "2026-12-25T18:15:33Z",
            "to": "2026-12-25T18:21:34Z",
            "ms": 361000
          },
          {
            "step": "qa",
            "label": "Quality Review 3",
            "family": "checking",
            "shade": 0,
            "from": "2026-12-25T18:21:34Z",
            "to": "2026-12-25T18:32:49Z",
            "ms": 675000
          },
          {
            "step": "remediation",
            "label": "Correction of Quality Review 3",
            "family": "checking",
            "shade": 100,
            "from": "2026-12-25T18:32:49Z",
            "to": "2026-12-25T18:33:22Z",
            "ms": 33000
          }
        ],
        "activeMs": 38165000,
        "untimed": 1,
        "rows": 7,
        "asBuilt": {
          "amended": 3,
          "as-planned": 4
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": "2026-12-25T17:51:59Z",
            "findings": {
              "test": 13,
              "code": 3
            },
            "route": "remediation"
          },
          {
            "pass": 2,
            "verdict": "changes-requested",
            "at": "2026-12-25T18:15:33Z",
            "findings": {
              "test": 2,
              "code": 2
            },
            "route": "remediation"
          },
          {
            "pass": 3,
            "verdict": "changes-requested",
            "at": "2026-12-25T18:32:49Z",
            "findings": {
              "test": 0,
              "code": 1
            },
            "route": "on-the-spot"
          }
        ],
        "sized": "2026-12-25T02:14:13Z",
        "merged": null
      },
      "group": "other",
      "order": 2
    },
    {
      "issue": 47,
      "title": "webtools-udp 2.0.0 ships Java 23 bytecode but README claims JDK 11+",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-28",
      "parent": 55,
      "waitsOn": [
        {
          "issue": 61,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-22T21:58:58Z",
          "build": "clear",
          "locality": "local-repository"
        }
      ],
      "blocks": [
        {
          "issue": 62,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-25T11:51:41Z",
          "hold": "enables"
        }
      ],
      "board": "55-http-client-stack/47-java-23-bytecode/dashboard.html",
      "folder": "55-http-client-stack/47-java-23-bytecode/",
      "branch": null,
      "system": "gradle-build",
      "step": "landed",
      "detail": "Merged through PR #76 as 3949b52; #47 closed. Every module now compiles to the Java 11 floor and `verifyJavaFloor` guards it in `check`. `webtools-scraping` and `webtools-browser` are at 1.0.0a and `webtools-udp` stays at 2.0.0a, none published; the README's install block names the versions on Maven Central. The as-built record and the impact were reconciled after the landing (PR #78). Unit 3 of #55, #62, is no longer blocked by this issue.",
      "since": "2026-10-23T02:21:55Z",
      "updated": "2026-10-23T20:07:49Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-10-23",
          "findings": {
            "documentation": 7,
            "test": 2,
            "code": 0
          },
          "route": "on-the-spot",
          "note": "7 doc items and 2 test gaps, fixed on the spot; no second pass",
          "inPlace": "fixed"
        }
      ],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 76,
        "merge": "3949b52",
        "version": "webtools-scraping 1.0.0a · webtools-browser 1.0.0a · webtools-udp 2.0.0a (none published)",
        "date": "2026-10-23"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "Gradle build",
      "run": {
        "visits": [],
        "activeMs": null,
        "untimed": 7,
        "rows": 5,
        "asBuilt": {
          "as-planned": 3,
          "amended": 2
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": null,
            "findings": {
              "documentation": 7,
              "test": 2,
              "code": 0
            },
            "route": "on-the-spot"
          }
        ],
        "sized": null,
        "merged": null
      },
      "group": "other",
      "order": 3
    },
    {
      "issue": 55,
      "title": "HTTP client stack for BotTools: suspend transport, outbound-URL guard, response cache, call budget and test fakes",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-20",
      "parent": null,
      "waitsOn": [],
      "blocks": [
        {
          "issue": 16,
          "repo": "SpartanLaboratories/KotlinBottools",
          "state": "OPEN",
          "hold": "enables"
        },
        {
          "issue": 9,
          "repo": "SpartanLaboratories/KotlinBottools",
          "state": "OPEN",
          "hold": "enables"
        }
      ],
      "board": "55-http-client-stack/dashboard.html",
      "folder": "55-http-client-stack/",
      "branch": null,
      "system": null,
      "step": "landed",
      "detail": "Landed: 11 of 11 units, the last #70 in PR #97.",
      "since": "2026-11-07T04:23:32Z",
      "updated": "2026-11-07T04:48:56Z",
      "qa": [],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 97,
        "merge": "c40ff34",
        "version": null,
        "date": "2026-11-07"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": 11,
        "total": 11
      },
      "active": false,
      "chain": {
        "total": 11,
        "landed": 11,
        "dropped": 0,
        "deferred": 0,
        "left": 0,
        "planned": false,
        "done": true,
        "current": [],
        "next": null,
        "units": [
          {
            "n": 1,
            "issue": 61,
            "name": "Shared build logic",
            "state": "done"
          },
          {
            "n": 2,
            "issue": 47,
            "name": "Java 11 floor (#47)",
            "state": "done"
          },
          {
            "n": 3,
            "issue": 62,
            "name": "webtools-http common core",
            "state": "done"
          },
          {
            "n": 4,
            "issue": 63,
            "name": "Published test fixtures",
            "state": "done"
          },
          {
            "n": 5,
            "issue": 64,
            "name": "Outbound-URL policy",
            "state": "done"
          },
          {
            "n": 6,
            "issue": 65,
            "name": "OkHttp transport",
            "state": "done"
          },
          {
            "n": 7,
            "issue": 66,
            "name": "Response cache",
            "state": "done"
          },
          {
            "n": 8,
            "issue": 67,
            "name": "Call budget",
            "state": "done"
          },
          {
            "n": 9,
            "issue": 68,
            "name": "Call facades",
            "state": "done"
          },
          {
            "n": 10,
            "issue": 69,
            "name": "webtools-feeds",
            "state": "done"
          },
          {
            "n": 11,
            "issue": 70,
            "name": "HTTP-stack documentation",
            "state": "done"
          }
        ]
      },
      "systemName": "Gradle build, webtools-http, webtools-feeds, WebTools",
      "run": null,
      "group": "other",
      "order": 4
    },
    {
      "issue": 61,
      "title": "Build: move shared configuration into an included `build-logic` build with convention plugins and package-selected level tasks",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "parent": 55,
      "waitsOn": [],
      "blocks": [
        {
          "issue": 62,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-25T11:51:41Z",
          "hold": "enables"
        },
        {
          "issue": 47,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-23T02:21:57Z",
          "hold": "enables"
        }
      ],
      "board": "55-http-client-stack/61-build-logic/dashboard.html",
      "folder": "55-http-client-stack/61-build-logic/",
      "branch": null,
      "system": "gradle-build",
      "step": "landed",
      "detail": "Merged through PR #74 as 1e27071; no version moved. The board was written after the landing, from the issue folder's documents: the run predates the dashboards service.",
      "since": "2026-10-22T21:58:56Z",
      "updated": "2026-10-22T22:22:20Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-10-22",
          "findings": {
            "documentation": 14,
            "test": 9,
            "code": 0
          },
          "note": "all remediated through amendment 1"
        },
        {
          "pass": 2,
          "verdict": "approved",
          "date": "2026-10-22",
          "findings": {
            "documentation": 5,
            "test": 1,
            "code": 0
          },
          "note": "passed the code review and the narrowed Level-5 pass; six minor fixes applied on the spot, no third pass"
        }
      ],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 74,
        "merge": "1e27071",
        "version": "none: published output identical to 834ce4a",
        "date": "2026-10-22"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "Gradle build",
      "run": {
        "visits": [],
        "activeMs": null,
        "untimed": 6,
        "rows": 12,
        "asBuilt": {
          "as-planned": 6,
          "amended": 5,
          "deviated": 1
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": null,
            "findings": {
              "documentation": 14,
              "test": 9,
              "code": 0
            },
            "route": null
          },
          {
            "pass": 2,
            "verdict": "approved",
            "at": null,
            "findings": {
              "documentation": 5,
              "test": 1,
              "code": 0
            },
            "route": null
          }
        ],
        "sized": null,
        "merged": null
      },
      "group": "other",
      "order": 5
    },
    {
      "issue": 62,
      "title": "webtools-http: module skeleton, opt-in marker, failure model, request/response types, transport and wall-clock ports, logging seam and the check-only `js` compile",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "parent": 55,
      "waitsOn": [
        {
          "issue": 47,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-23T02:21:57Z",
          "build": "clear",
          "locality": "local-repository"
        },
        {
          "issue": 61,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-22T21:58:58Z",
          "build": "clear",
          "locality": "local-repository"
        }
      ],
      "blocks": [
        {
          "issue": 67,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-05T23:52:27Z",
          "hold": "enables"
        },
        {
          "issue": 66,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-03T19:33:28Z",
          "hold": "enables"
        },
        {
          "issue": 64,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-26T23:17:47Z",
          "hold": "enables"
        },
        {
          "issue": 63,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-25T21:40:16Z",
          "hold": "enables"
        }
      ],
      "board": "55-http-client-stack/62-http-core/dashboard.html",
      "folder": "55-http-client-stack/62-http-core/",
      "branch": null,
      "system": "webtools-http-core",
      "step": "landed",
      "detail": "Merged through PR #82 as 7de8207: `webtools-http` and its check-only `js` module, the `webtools.kotlin-common-check` plugin and the README; three deviations, all additions; no version moved, and `webtools-http` 1.0.0 stays unreleased.",
      "since": "2026-10-25T11:51:40Z",
      "updated": "2026-10-25T12:08:09Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-10-25",
          "findings": {
            "documentation": 18,
            "test": 9,
            "code": 2
          },
          "severity": {
            "minor": 27,
            "other": 2
          },
          "route": "on-the-spot",
          "note": "Code review passed: no logic bug, every plan item done, the diff inside the unit. Tests 231 passed, 0 failed, 0 skipped; apiCheck passed. The findings are KDoc and line-comment wording, test-fixture tags, literal homoglyphs, corpus rows, test names and one missing branch test; fixed on the spot.",
          "inPlace": "fixed"
        }
      ],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 82,
        "merge": "7de8207",
        "version": "none moved; webtools-http 1.0.0 new, unreleased",
        "date": "2026-10-25"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "webtools-http common core",
      "run": {
        "visits": [],
        "activeMs": null,
        "untimed": 8,
        "rows": 14,
        "asBuilt": {
          "as-planned": 11,
          "amended": 3
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": null,
            "findings": {
              "documentation": 18,
              "test": 9,
              "code": 2
            },
            "route": "on-the-spot"
          }
        ],
        "sized": null,
        "merged": null
      },
      "group": "other",
      "order": 6
    },
    {
      "issue": 63,
      "title": "webtools-http: published test-fixtures variant with the fake transport, virtual clock, `.http` fixtures, recorder and the publication check",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "parent": 55,
      "waitsOn": [
        {
          "issue": 62,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-25T11:51:41Z",
          "build": "clear",
          "locality": "local-repository"
        }
      ],
      "blocks": [
        {
          "issue": 69,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-07T03:23:44Z",
          "hold": "enables"
        },
        {
          "issue": 67,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-05T23:52:27Z",
          "hold": "enables"
        },
        {
          "issue": 66,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-03T19:33:28Z",
          "hold": "enables"
        },
        {
          "issue": 65,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-03T01:09:31Z",
          "hold": "enables"
        }
      ],
      "board": "55-http-client-stack/63-test-support/dashboard.html",
      "folder": "55-http-client-stack/63-test-support/",
      "branch": null,
      "system": "webtools-http-test-fixtures",
      "step": "landed",
      "detail": "Merged through PR #84 as 4fcc6e0: the test-fixtures variant of `webtools-http` with its fixtures and tests, the fixtures-publication check in `build-logic`, the `.gitattributes` line and the README; one staging deviation; no version moved, and `webtools-http` 1.0.0 stays unreleased.",
      "since": "2026-10-25T22:03:35Z",
      "updated": "2026-10-25T22:03:35Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-10-25",
          "at": "2026-10-25T19:38:32Z",
          "findings": {
            "documentation": 19,
            "test": 15,
            "code": 2
          },
          "severity": {
            "minor": 27,
            "other": 9
          },
          "route": "re-plan-then-remediation",
          "note": "Code review passed and the suite is 376 of 376 green. The 27 minor findings are doc and comment wording, test renames and asserts and two mechanical code fixes; the nine others are test gaps, edges or guarantees the plan states but no test pins."
        },
        {
          "pass": 2,
          "verdict": "changes-requested",
          "date": "2026-10-25",
          "at": "2026-10-25T20:44:31Z",
          "findings": {
            "documentation": 15,
            "test": 8,
            "code": 3
          },
          "severity": {
            "minor": 25,
            "other": 1
          },
          "route": "on-the-spot",
          "note": "The suite is 384 of 384 green. The one other finding is a Level 3 test JUnit never ran, its expression body returning a value, so the recorded counts were one short; the 25 minor findings are KDoc and comment wording, test asserts and a hang bound, and the plan documents' risk and Level 5 fields.",
          "inPlace": "fixed"
        }
      ],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 84,
        "merge": "4fcc6e0",
        "version": "none moved; webtools-http 1.0.0 new, unreleased",
        "date": "2026-10-25"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "published test fixtures",
      "run": {
        "visits": [
          {
            "step": "branch",
            "label": "Branch",
            "family": "build",
            "shade": 0,
            "from": "2026-10-25T14:21:18Z",
            "to": "2026-10-25T14:21:18Z",
            "ms": 0
          },
          {
            "step": "implementation",
            "label": "Implementation",
            "family": "build",
            "shade": 100,
            "from": "2026-10-25T14:21:18Z",
            "to": "2026-10-25T19:00:34Z",
            "ms": 16756000
          },
          {
            "step": "qa",
            "label": "Quality Review 1",
            "family": "checking",
            "shade": 0,
            "from": "2026-10-25T19:00:34Z",
            "to": "2026-10-25T19:38:32Z",
            "ms": 2278000
          },
          {
            "step": "remediation",
            "label": "Resolution",
            "family": "checking",
            "shade": 100,
            "from": "2026-10-25T19:38:32Z",
            "to": "2026-10-25T19:58:08Z",
            "ms": 1176000
          },
          {
            "step": "qa",
            "label": "Quality Review 2",
            "family": "checking",
            "shade": 0,
            "from": "2026-10-25T19:58:08Z",
            "to": "2026-10-25T20:44:31Z",
            "ms": 2783000
          },
          {
            "step": "remediation",
            "label": "Correction of Quality Review 2",
            "family": "checking",
            "shade": 100,
            "from": "2026-10-25T20:44:31Z",
            "to": "2026-10-25T21:38:04Z",
            "ms": 3213000
          },
          {
            "step": "landing",
            "label": "Landing",
            "family": "landing",
            "shade": 50,
            "from": "2026-10-25T21:38:04Z",
            "to": "2026-10-25T21:40:14Z",
            "ms": 130000
          }
        ],
        "activeMs": 26336000,
        "untimed": 3,
        "rows": 12,
        "asBuilt": {
          "amended": 2,
          "as-planned": 10
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": "2026-10-25T19:38:32Z",
            "findings": {
              "documentation": 19,
              "test": 15,
              "code": 2
            },
            "route": "re-plan-then-remediation"
          },
          {
            "pass": 2,
            "verdict": "changes-requested",
            "at": "2026-10-25T20:44:31Z",
            "findings": {
              "documentation": 15,
              "test": 8,
              "code": 3
            },
            "route": "on-the-spot"
          }
        ],
        "sized": null,
        "merged": "2026-10-25T21:40:14Z"
      },
      "group": "other",
      "order": 7
    },
    {
      "issue": 64,
      "title": "webtools-http: outbound-URL policies `Trusted`/`Untrusted`, `TransportSettings` and the common address classifier",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "parent": 55,
      "waitsOn": [
        {
          "issue": 62,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-25T11:51:41Z",
          "build": "clear",
          "locality": "local-repository"
        }
      ],
      "blocks": [
        {
          "issue": 65,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-03T01:09:31Z",
          "hold": "enables"
        }
      ],
      "board": "55-http-client-stack/64-url-policy/dashboard.html",
      "folder": "55-http-client-stack/64-url-policy/",
      "branch": null,
      "system": "webtools-http-url-policy",
      "step": "landed",
      "detail": "Merged through PR #86 as 53965c8: the outbound-URL policies, `TransportSettings`, `CidrBlock`, `MixedAnswers` and the `WebToolsDsl` marker in `webtools-http`, over the internal classifier and JVM guards, with the README row; no deviation from the plan; no version moved, and `webtools-http` 1.0.0 stays unreleased.",
      "since": "2026-10-26T23:28:51Z",
      "updated": "2026-10-26T23:28:51Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-10-26",
          "at": "2026-10-26T01:09:46Z",
          "findings": {
            "documentation": 19,
            "test": 4,
            "code": 0
          },
          "severity": {
            "minor": 23,
            "other": 0
          },
          "route": "on-the-spot",
          "note": "Every plan item and acceptance criterion traced to the code, the public surface exactly the planned Stable Core set, hygiene clean. The findings, all minor: the internal JVM guards (`GuardedDns`, `GuardedSocket`, `GuardedSocketFactory`, `PolicyEnforcement`, the markers) lacked contract tags and the facts a wirer needs (builder wiring, thread, the `DEBUG` line, guard order, the stackless markers); the common helpers (`OutboundUrlPolicy.kt`, `UrlGuard`, `StrictIp`, the test support) carried line comments where KDoc is due; six bit-arithmetic or reserved-name lines (`CidrBlock`, `AddressRanges`, `HostRules`, `UrlGuard`) lacked a comment; one duplicated assertion (`TrustedGuardComponentTest`), one timing bound equal to its timeout (`PolicyEnforcementOkHttpIntegrationTest`) and two dangling cross-references in the as-built record."
        },
        {
          "pass": 2,
          "verdict": "changes-requested",
          "date": "2026-10-26",
          "at": "2026-10-26T22:02:11Z",
          "findings": {
            "documentation": 15,
            "test": 4,
            "code": 0
          },
          "severity": {
            "minor": 18,
            "other": 1
          },
          "route": "on-the-spot",
          "note": "Pass 1's fixes confirmed with no regression, and stage S8 checked line for line against the plan: the `WebToolsDsl` marker, the six builders that carry it, both of its tests and the dump's three new lines, with no JavaScript warning once plan Amendment 5 left the retention at its default. Correctness clean and every acceptance criterion met. The findings: KDoc tags on the sibling test fixtures, a boundary paragraph on `GuardedSocket`, four line comments, stale S8 wording in the records, the host-form count reconciled to the 36 forms the parent research's table publishes, and pre-existing wording in the documents the commits carry that states each unit's sizing. 504 tests in 90 classes passed, the change's 36 classes (232 tests) among them.",
          "inPlace": "fixed"
        }
      ],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 86,
        "merge": "53965c8",
        "version": "none moved; webtools-http 1.0.0 new, unreleased",
        "date": "2026-10-26"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "outbound-URL policy",
      "run": {
        "visits": [
          {
            "step": "plan",
            "label": "Plan · visit 1",
            "family": "planning",
            "shade": 100,
            "from": "2026-10-25T21:42:50Z",
            "to": "2026-10-25T22:01:05Z",
            "ms": 1095000
          },
          {
            "step": "research",
            "label": "Research",
            "family": "planning",
            "shade": 50,
            "from": "2026-10-25T22:01:05Z",
            "to": "2026-10-25T22:50:29Z",
            "ms": 2964000
          },
          {
            "step": "plan",
            "label": "Plan · visit 2",
            "family": "planning",
            "shade": 100,
            "from": "2026-10-25T22:50:29Z",
            "to": "2026-10-25T23:33:53Z",
            "ms": 2604000
          },
          {
            "step": "branch",
            "label": "Branch",
            "family": "build",
            "shade": 0,
            "from": "2026-10-25T23:33:53Z",
            "to": "2026-10-25T23:33:53Z",
            "ms": 0
          },
          {
            "step": "implementation",
            "label": "Implementation · visit 1",
            "family": "build",
            "shade": 100,
            "from": "2026-10-25T23:33:53Z",
            "to": "2026-10-26T00:34:29Z",
            "ms": 3636000
          },
          {
            "step": "qa",
            "label": "Quality Review 1",
            "family": "checking",
            "shade": 0,
            "from": "2026-10-26T00:34:29Z",
            "to": "2026-10-26T01:09:46Z",
            "ms": 2117000
          },
          {
            "step": "remediation",
            "label": "Correction",
            "family": "checking",
            "shade": 100,
            "from": "2026-10-26T01:09:46Z",
            "to": "2026-10-26T01:50:38Z",
            "ms": 2452000
          },
          {
            "step": "implementation",
            "label": "Implementation · visit 2",
            "family": "build",
            "shade": 100,
            "from": "2026-10-26T01:50:38Z",
            "to": "2026-10-26T01:59:36Z",
            "ms": 538000
          },
          {
            "step": "qa",
            "label": "Quality Review 2",
            "family": "checking",
            "shade": 0,
            "from": "2026-10-26T01:59:36Z",
            "to": "2026-10-26T22:02:11Z",
            "ms": 72155000
          },
          {
            "step": "remediation",
            "label": "Correction of Quality Review 2",
            "family": "checking",
            "shade": 100,
            "from": "2026-10-26T22:02:11Z",
            "to": "2026-10-26T22:11:39Z",
            "ms": 568000
          },
          {
            "step": "landing",
            "label": "Landing",
            "family": "landing",
            "shade": 0,
            "from": "2026-10-26T22:11:39Z",
            "to": "2026-10-26T22:14:14Z",
            "ms": 155000
          },
          {
            "step": "state-boards",
            "label": "State boards",
            "family": "landing",
            "shade": 50,
            "from": "2026-10-26T22:14:14Z",
            "to": "2026-10-26T22:45:45Z",
            "ms": 1891000
          },
          {
            "step": "merge",
            "label": "Merge",
            "family": "landing",
            "shade": 100,
            "from": "2026-10-26T22:45:45Z",
            "to": "2026-10-26T23:17:45Z",
            "ms": 1920000
          }
        ],
        "activeMs": 92095000,
        "untimed": 1,
        "rows": 12,
        "asBuilt": {
          "amended": 3,
          "as-planned": 9
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": "2026-10-26T01:09:46Z",
            "findings": {
              "documentation": 19,
              "test": 4,
              "code": 0
            },
            "route": "on-the-spot"
          },
          {
            "pass": 2,
            "verdict": "changes-requested",
            "at": "2026-10-26T22:02:11Z",
            "findings": {
              "documentation": 15,
              "test": 4,
              "code": 0
            },
            "route": "on-the-spot"
          }
        ],
        "sized": "2026-10-25T21:42:50Z",
        "merged": "2026-10-26T23:17:45Z"
      },
      "group": "other",
      "order": 8
    },
    {
      "issue": 65,
      "title": "webtools-http: `OkHttpTransport` with manual redirects, the one-exchange guard, the resolver and socket guards, and the loopback test factories",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "parent": 55,
      "waitsOn": [
        {
          "issue": 64,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-26T23:17:47Z",
          "build": "clear",
          "locality": "local-repository"
        },
        {
          "issue": 63,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-25T21:40:16Z",
          "build": "clear",
          "locality": "local-repository"
        }
      ],
      "blocks": [
        {
          "issue": 68,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-06T04:22:20Z",
          "hold": "enables"
        }
      ],
      "board": "55-http-client-stack/65-okhttp-transport/dashboard.html",
      "folder": "55-http-client-stack/65-okhttp-transport/",
      "branch": null,
      "system": "webtools-http-transport",
      "step": "landed",
      "detail": "Merged through PR #88 as e8f0a88: `OkHttpTransport` and its factory in `webtools-http`, the one-exchange guard, manual redirects and a capped body, with the loopback test factories; ten deviations recorded; no version moved, and `webtools-http` 1.0.0 stays unreleased.",
      "since": "2026-11-03T01:09:30Z",
      "updated": "2026-11-03T01:09:30Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-11-02",
          "at": "2026-11-02T00:08:52Z",
          "findings": {
            "test": 4,
            "code": 0
          },
          "severity": {
            "minor": 2,
            "other": 2
          },
          "route": "remediation",
          "report": "build/reports/tests/index.html",
          "reportCopy": "55-http-client-stack/65-okhttp-transport/2f43cfc3/tests/index.html",
          "note": "Code review passed: every plan item built, all eight acceptance criteria met, the issue's scope and the sibling interfaces hold. Four test findings, all in the As built rows the fixes touch: HopResponse.settleResponse has no isolated Level 2 component test; no test at any level reaches the hop loop's pre-hop deadline branch (under 1 ms left gives Timeout with no Call); Throwable.firstInChain has no direct Level 4a deterministic test (minor); three pure table functions are tested at Level 2 rather than 4a (minor, placement only). Suite: 711 passed, 0 failed, 0 skipped."
        },
        {
          "pass": 2,
          "verdict": "changes-requested",
          "date": "2026-11-02",
          "at": "2026-11-02T02:06:09Z",
          "findings": {
            "test": 2,
            "code": 0
          },
          "severity": {
            "minor": 2,
            "other": 0
          },
          "route": "on-the-spot",
          "report": "build/reports/tests/index.html",
          "reportCopy": "55-http-client-stack/65-okhttp-transport/cefdb082/tests/index.html",
          "note": "Code review passed: the deadline seam is inert at its defaults, the public factory and the ABI dump are unchanged, and every moved assertion is preserved; one plan-bookkeeping note (the §9 tables and Acceptance 2 still name the pre-move test homes) goes to the plan's reconciliation. All four pass-1 findings verified answered. Two minor test findings, both in the As built rows the fixes touch, fixed on the spot: the fixture `webtoolsUrl`'s three refusal branches have no test (a `WebtoolsUrlComponentTest` is added); `receiveHeaders`' four pure table cases sit at Level 2 rather than 4a (moved, for consistency with pass 1). Suite, all five levels forced: 731 passed, 1 failed, 0 skipped. The one failure is not this change's: #62's untouched `UrlParseLinearTimeNonFunctionalTest` times out under parallel task execution and passes 31/31 in isolation, per its own documented policy; it is being filed as its own issue.",
          "inPlace": "fixed"
        }
      ],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 88,
        "merge": "e8f0a88",
        "version": "none moved; webtools-http 1.0.0 new, unreleased",
        "date": "2026-11-03"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "OkHttp transport",
      "run": {
        "visits": [
          {
            "step": "plan",
            "label": "Plan · visit 1",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-01T17:10:00Z",
            "to": "2026-11-01T17:30:52Z",
            "ms": 1252000
          },
          {
            "step": "plan",
            "label": "Plan · visit 2",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-01T17:43:53Z",
            "to": "2026-11-01T17:44:30Z",
            "ms": 37000
          },
          {
            "step": "research",
            "label": "Research",
            "family": "planning",
            "shade": 50,
            "from": "2026-11-01T17:44:30Z",
            "to": "2026-11-01T19:03:40Z",
            "ms": 4750000
          },
          {
            "step": "plan",
            "label": "Plan · visit 3",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-01T19:03:40Z",
            "to": "2026-11-01T21:31:00Z",
            "ms": 8840000
          },
          {
            "step": "branch",
            "label": "Branch",
            "family": "build",
            "shade": 0,
            "from": "2026-11-01T21:31:00Z",
            "to": "2026-11-01T21:31:35Z",
            "ms": 35000
          },
          {
            "step": "implementation",
            "label": "Implementation",
            "family": "build",
            "shade": 100,
            "from": "2026-11-01T21:31:35Z",
            "to": "2026-11-01T22:37:24Z",
            "ms": 3949000
          },
          {
            "step": "qa",
            "label": "Quality Review 1",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-01T23:43:35Z",
            "to": "2026-11-02T00:08:52Z",
            "ms": 1517000
          },
          {
            "step": "remediation",
            "label": "Resolution",
            "family": "checking",
            "shade": 100,
            "from": "2026-11-02T00:08:52Z",
            "to": "2026-11-02T01:45:02Z",
            "ms": 5770000
          },
          {
            "step": "qa",
            "label": "Quality Review 2",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-02T01:45:02Z",
            "to": "2026-11-02T02:06:09Z",
            "ms": 1267000
          },
          {
            "step": "remediation",
            "label": "Correction of Quality Review 2",
            "family": "checking",
            "shade": 100,
            "from": "2026-11-02T02:06:09Z",
            "to": "2026-11-02T02:11:47Z",
            "ms": 338000
          },
          {
            "step": "document",
            "label": "Document · visit 1",
            "family": "landing",
            "shade": 0,
            "from": "2026-11-02T02:11:47Z",
            "to": "2026-11-02T03:05:18Z",
            "ms": 3211000
          },
          {
            "step": "document",
            "label": "Document · visit 2",
            "family": "landing",
            "shade": 0,
            "from": "2026-11-02T03:07:30Z",
            "to": "2026-11-02T04:16:35Z",
            "ms": 4145000
          },
          {
            "step": "document",
            "label": "Document · visit 3",
            "family": "landing",
            "shade": 0,
            "from": "2026-11-03T00:00:03Z",
            "to": "2026-11-03T01:07:32Z",
            "ms": 4049000
          },
          {
            "step": "landing",
            "label": "Landing",
            "family": "landing",
            "shade": 50,
            "from": "2026-11-03T01:07:32Z",
            "to": "2026-11-03T01:09:18Z",
            "ms": 106000
          },
          {
            "step": "merge",
            "label": "Merge",
            "family": "landing",
            "shade": 100,
            "from": "2026-11-03T01:09:18Z",
            "to": "2026-11-03T01:09:30Z",
            "ms": 12000
          }
        ],
        "activeMs": 39278000,
        "untimed": 1,
        "rows": 12,
        "asBuilt": {
          "amended": 7,
          "as-planned": 5
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": "2026-11-02T00:08:52Z",
            "findings": {
              "test": 4,
              "code": 0
            },
            "route": "remediation"
          },
          {
            "pass": 2,
            "verdict": "changes-requested",
            "at": "2026-11-02T02:06:09Z",
            "findings": {
              "test": 2,
              "code": 0
            },
            "route": "on-the-spot"
          }
        ],
        "sized": "2026-11-01T17:10:00Z",
        "merged": "2026-11-03T01:09:30Z"
      },
      "group": "other",
      "order": 9
    },
    {
      "issue": 66,
      "title": "webtools-http: `ResponseCache` port and `CaffeineResponseCache` default",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "parent": 55,
      "waitsOn": [
        {
          "issue": 63,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-25T21:40:16Z",
          "build": "clear",
          "locality": "local-repository"
        },
        {
          "issue": 62,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-25T11:51:41Z",
          "build": "clear",
          "locality": "local-repository"
        }
      ],
      "blocks": [
        {
          "issue": 68,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-06T04:22:20Z",
          "hold": "enables"
        }
      ],
      "board": "55-http-client-stack/66-response-cache/dashboard.html",
      "folder": "55-http-client-stack/66-response-cache/",
      "branch": null,
      "system": "webtools-http-cache",
      "step": "landed",
      "detail": "Merged through PR #89 as 8122af7: the `ResponseCache` port, its values and `ResponseCache.Disabled` in common code and `CaffeineResponseCache` on the JVM; five deviations recorded; no version moved, and `webtools-http` 1.0.0 stays unreleased.",
      "since": "2026-11-03T19:33:26Z",
      "updated": "2026-11-03T19:33:26Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-11-03",
          "at": "2026-11-03T04:48:46Z",
          "findings": {
            "test": 7,
            "code": 0
          },
          "severity": {
            "minor": 5,
            "other": 2
          },
          "route": "remediation",
          "report": "build/reports/tests/index.html",
          "reportCopy": "55-http-client-stack/66-response-cache/2f43cfc3/tests/index.html",
          "note": "Code review passed: the implementation is the plan's design as written, the ABI diff is additions only, and all six acceptance criteria are met. Seven test findings, in the As built rows the fixes touch: two uncovered defensive branches in CaffeineResponseCache, each wanting one Level 2 method (`close`: a foreign cancellation of the shared future read as closed; `failure-value`: an Error thrown by the load dispatcher mapped to fatal); six runBlocking methods in LoaderRunnerComponentTest to move under runTest and one test name to reword (`component-tests`); two Level 4a table rows for CacheExpiry and CacheEntry.isFailure (`deterministic-tests`); and the P5 procedure and an acceptance mapping missing from the as-built record (`release`, whose verdict names P5). Suite: 883 passed, 0 failed, 0 skipped."
        },
        {
          "pass": 2,
          "verdict": "changes-requested",
          "date": "2026-11-03",
          "at": "2026-11-03T18:24:12Z",
          "findings": {
            "test": 0,
            "code": 1
          },
          "severity": {
            "minor": 1,
            "other": 0
          },
          "route": "on-the-spot",
          "report": "build/reports/tests/index.html",
          "reportCopy": "55-http-client-stack/66-response-cache/cefdb082/tests/index.html",
          "note": "Test audit: compliant at every level, and all seven remediations from pass 1 hold. Code review: one minor finding, in the As built row the fix touches (`caffeine-default`, whose verdict logs `DEBUG` once per load end): the load body logs its \"load ended\" line before knowing whether its completion won, so a result a mid-flight `close()` or `invalidate(key)` discards still reads `stored`, and after `close()` a second line follows, against the once-per-load-end rule (plan.md R12, §6.9). The fix logs the line only when the completion wins. Suite: 887 passed, 0 failed, 0 skipped.",
          "inPlace": "fixed"
        }
      ],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 89,
        "merge": "8122af7",
        "version": "none moved; webtools-http 1.0.0 new, unreleased",
        "date": "2026-11-03"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "response cache",
      "run": {
        "visits": [
          {
            "step": "plan",
            "label": "Plan · visit 1",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-03T02:17:16Z",
            "to": "2026-11-03T02:32:02Z",
            "ms": 886000
          },
          {
            "step": "research",
            "label": "Research",
            "family": "planning",
            "shade": 50,
            "from": "2026-11-03T02:32:02Z",
            "to": "2026-11-03T03:23:54Z",
            "ms": 3112000
          },
          {
            "step": "plan",
            "label": "Plan · visit 2",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-03T03:27:44Z",
            "to": "2026-11-03T03:27:44Z",
            "ms": 0
          },
          {
            "step": "branch",
            "label": "Branch",
            "family": "build",
            "shade": 0,
            "from": "2026-11-03T03:27:44Z",
            "to": "2026-11-03T03:28:38Z",
            "ms": 54000
          },
          {
            "step": "implementation",
            "label": "Implementation",
            "family": "build",
            "shade": 100,
            "from": "2026-11-03T03:28:38Z",
            "to": "2026-11-03T04:23:52Z",
            "ms": 3314000
          },
          {
            "step": "qa",
            "label": "Quality Review 1",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-03T04:23:52Z",
            "to": "2026-11-03T04:48:46Z",
            "ms": 1494000
          },
          {
            "step": "remediation",
            "label": "Correction",
            "family": "checking",
            "shade": 100,
            "from": "2026-11-03T04:48:46Z",
            "to": "2026-11-03T04:58:24Z",
            "ms": 578000
          },
          {
            "step": "qa",
            "label": "Quality Review 2 · visit 1",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-03T04:58:24Z",
            "to": "2026-11-03T05:12:41Z",
            "ms": 857000
          },
          {
            "step": "qa",
            "label": "Quality Review 2 · visit 2",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-03T17:59:54Z",
            "to": "2026-11-03T18:24:12Z",
            "ms": 1458000
          },
          {
            "step": "remediation",
            "label": "Correction of Quality Review 2",
            "family": "checking",
            "shade": 100,
            "from": "2026-11-03T18:24:12Z",
            "to": "2026-11-03T18:33:16Z",
            "ms": 544000
          },
          {
            "step": "document",
            "label": "Document",
            "family": "landing",
            "shade": 0,
            "from": "2026-11-03T18:33:16Z",
            "to": "2026-11-03T19:31:36Z",
            "ms": 3500000
          },
          {
            "step": "landing",
            "label": "Landing",
            "family": "landing",
            "shade": 50,
            "from": "2026-11-03T19:31:36Z",
            "to": "2026-11-03T19:33:00Z",
            "ms": 84000
          },
          {
            "step": "merge",
            "label": "Merge",
            "family": "landing",
            "shade": 100,
            "from": "2026-11-03T19:33:00Z",
            "to": "2026-11-03T19:33:26Z",
            "ms": 26000
          }
        ],
        "activeMs": 15907000,
        "untimed": 1,
        "rows": 15,
        "asBuilt": {
          "as-planned": 10,
          "amended": 5
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": "2026-11-03T04:48:46Z",
            "findings": {
              "test": 7,
              "code": 0
            },
            "route": "remediation"
          },
          {
            "pass": 2,
            "verdict": "changes-requested",
            "at": "2026-11-03T18:24:12Z",
            "findings": {
              "test": 0,
              "code": 1
            },
            "route": "on-the-spot"
          }
        ],
        "sized": "2026-11-03T02:17:16Z",
        "merged": "2026-11-03T19:33:26Z"
      },
      "group": "other",
      "order": 10
    },
    {
      "issue": 67,
      "title": "webtools-http: `CallBudget` port, `WindowedCallBudget`, rate signals, the persistence and observer seams and their fakes",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "parent": 55,
      "waitsOn": [
        {
          "issue": 63,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-25T21:40:16Z",
          "build": "clear",
          "locality": "local-repository"
        },
        {
          "issue": 62,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-25T11:51:41Z",
          "build": "clear",
          "locality": "local-repository"
        }
      ],
      "blocks": [
        {
          "issue": 68,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-06T04:22:20Z",
          "hold": "enables"
        }
      ],
      "board": "55-http-client-stack/67-call-budget/dashboard.html",
      "folder": "55-http-client-stack/67-call-budget/",
      "branch": null,
      "system": "webtools-http-budget",
      "step": "landed",
      "detail": "Landed in PR #90.",
      "since": "2026-11-05T23:52:26Z",
      "updated": "2026-11-05T23:52:26Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-11-04",
          "at": "2026-11-04T04:27:56Z",
          "findings": {
            "test": 2,
            "code": 1
          },
          "severity": {
            "minor": 2,
            "other": 1
          },
          "route": "remediation",
          "report": "build/reports/tests/index.html",
          "reportCopy": "55-http-client-stack/67-call-budget/2f43cfc3/tests/index.html",
          "note": "One code finding (other), in the As built row the fix touches, `hard-stop`, whose verdict holds the write-ahead and the snapshots (plan.md R13, §6.7): in `BudgetLedger`'s `exactSnapshot` and `markPersisted`, after a write-ahead grant is released and `flush()` runs, the exact snapshot omits the emptied hard cell while its persisted mark keeps the write-ahead value, so up to `persistAhead - 1` later grants make no save and a crash under-counts the hard window, against the plan's never-under-count rule; the code is the plan's own, so the fix is also a deviation. Two minor test findings, in `component-tests`, each a Level 2 case to add: the write-ahead retry loop is exercised only for its first iteration (no slow successful save crossing a boundary, no three-attempt cap case), and the 1 ms re-plan deadline tolerance has no edge case. Suite: 1,204 passed, 0 failed, 0 skipped. For the documents: the Level 2 close test with free capacity appears to detect P3's mutation deterministically, to be confirmed with one run; P5 has no record yet."
        },
        {
          "pass": 2,
          "verdict": "changes-requested",
          "date": "2026-11-04",
          "at": "2026-11-04T05:16:24Z",
          "findings": {
            "test": 4,
            "code": 1
          },
          "severity": {
            "minor": 5,
            "other": 0
          },
          "route": "on-the-spot",
          "report": "build/reports/tests/index.html",
          "reportCopy": "55-http-client-stack/67-call-budget/cefdb082/tests/index.html",
          "note": "Five minor findings and no other; the fixes are being made in place. Two in the As built row `fixtures`: the code finding, that `FakeBudgetStore`'s `failLoads` and `failSaves` with `times = 0` deliver one failure instead of none, because the count only decides when to disarm and the armed failure is still delivered; a guard settles it, with a case of its own, and as the code is the plan's listing (plan.md §7.17) the fix is also a deviation. And a test finding: `FixturesConsumerGatingTest` names neither `RecordingBudgetObserver` nor `FakeBudgetStore`. The other three are test findings in `component-tests`, each a case to add, resting on another row's verdict: for `close`, a waiter whose own write-ahead save spans `close()`; for `hard-stop`, a store `Error` propagating (plan.md §6.7) and a retried restore whose merge of counts re-plans queued waiters. Looked at with no finding: the D7 fix, a single added condition traced through every snapshot reader, and the restore band, which is plan.md §6.7's contract. Suite: 1,208 passed, 0 failed, 0 skipped.",
          "inPlace": "fixed"
        }
      ],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 90,
        "merge": "5f221ce",
        "version": null,
        "date": "2026-11-05"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "call budget",
      "run": {
        "visits": [
          {
            "step": "plan",
            "label": "Plan · visit 1",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-03T19:38:03Z",
            "to": "2026-11-03T19:54:16Z",
            "ms": 973000
          },
          {
            "step": "plan",
            "label": "Plan · visit 2",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-03T21:13:42Z",
            "to": "2026-11-03T21:15:02Z",
            "ms": 80000
          },
          {
            "step": "research",
            "label": "Research",
            "family": "planning",
            "shade": 50,
            "from": "2026-11-03T21:15:02Z",
            "to": "2026-11-03T21:54:23Z",
            "ms": 2361000
          },
          {
            "step": "plan",
            "label": "Plan · visit 3",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-04T00:27:31Z",
            "to": "2026-11-04T01:18:42Z",
            "ms": 3071000
          },
          {
            "step": "plan",
            "label": "Plan · visit 4",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-04T01:34:03Z",
            "to": "2026-11-04T01:34:03Z",
            "ms": 0
          },
          {
            "step": "branch",
            "label": "Branch",
            "family": "build",
            "shade": 0,
            "from": "2026-11-04T01:34:03Z",
            "to": "2026-11-04T01:35:42Z",
            "ms": 99000
          },
          {
            "step": "implementation",
            "label": "Implementation",
            "family": "build",
            "shade": 100,
            "from": "2026-11-04T01:35:42Z",
            "to": "2026-11-04T04:00:38Z",
            "ms": 8696000
          },
          {
            "step": "qa",
            "label": "Quality Review 1",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-04T04:00:38Z",
            "to": "2026-11-04T04:27:56Z",
            "ms": 1638000
          },
          {
            "step": "remediation",
            "label": "Correction",
            "family": "checking",
            "shade": 100,
            "from": "2026-11-04T04:27:56Z",
            "to": "2026-11-04T04:44:36Z",
            "ms": 1000000
          },
          {
            "step": "qa",
            "label": "Quality Review 2",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-04T04:44:36Z",
            "to": "2026-11-04T05:16:24Z",
            "ms": 1908000
          },
          {
            "step": "remediation",
            "label": "Correction of Quality Review 2",
            "family": "checking",
            "shade": 100,
            "from": "2026-11-04T05:16:24Z",
            "to": "2026-11-04T05:31:02Z",
            "ms": 878000
          },
          {
            "step": "document",
            "label": "Document · visit 1",
            "family": "landing",
            "shade": 0,
            "from": "2026-11-04T05:31:02Z",
            "to": "2026-11-04T05:36:00Z",
            "ms": 298000
          },
          {
            "step": "document",
            "label": "Document · visit 2",
            "family": "landing",
            "shade": 0,
            "from": "2026-11-05T22:43:07Z",
            "to": "2026-11-05T23:50:52Z",
            "ms": 4065000
          },
          {
            "step": "landing",
            "label": "Landing",
            "family": "landing",
            "shade": 50,
            "from": "2026-11-05T23:50:52Z",
            "to": "2026-11-05T23:52:10Z",
            "ms": 78000
          },
          {
            "step": "merge",
            "label": "Merge",
            "family": "landing",
            "shade": 100,
            "from": "2026-11-05T23:52:10Z",
            "to": "2026-11-05T23:52:26Z",
            "ms": 16000
          }
        ],
        "activeMs": 25161000,
        "untimed": 1,
        "rows": 19,
        "asBuilt": {
          "as-planned": 14,
          "amended": 5
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": "2026-11-04T04:27:56Z",
            "findings": {
              "test": 2,
              "code": 1
            },
            "route": "remediation"
          },
          {
            "pass": 2,
            "verdict": "changes-requested",
            "at": "2026-11-04T05:16:24Z",
            "findings": {
              "test": 4,
              "code": 1
            },
            "route": "on-the-spot"
          }
        ],
        "sized": "2026-11-03T19:38:03Z",
        "merged": "2026-11-05T23:52:26Z"
      },
      "group": "other",
      "order": 11
    },
    {
      "issue": 68,
      "title": "webtools-http: `UpstreamClient` and `UrlFetcher` composing cache, budget and transport",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "parent": 55,
      "waitsOn": [
        {
          "issue": 67,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-05T23:52:27Z",
          "build": "clear",
          "locality": "local-repository"
        },
        {
          "issue": 66,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-03T19:33:28Z",
          "build": "clear",
          "locality": "local-repository"
        },
        {
          "issue": 65,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-03T01:09:31Z",
          "build": "clear",
          "locality": "local-repository"
        }
      ],
      "blocks": [
        {
          "issue": 69,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-07T03:23:44Z",
          "hold": "enables"
        }
      ],
      "board": "55-http-client-stack/68-call-facades/dashboard.html",
      "folder": "55-http-client-stack/68-call-facades/",
      "branch": null,
      "system": "webtools-http-facades",
      "step": "landed",
      "detail": "Landed in PR #95.",
      "since": "2026-11-06T04:22:18Z",
      "updated": "2026-11-06T04:22:18Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-11-06",
          "at": "2026-11-06T02:52:19Z",
          "findings": {
            "test": 16,
            "code": 2
          },
          "severity": {
            "minor": 18,
            "other": 0
          },
          "route": "on-the-spot",
          "note": "No test failed and no logic defect was found: the permit rules, the retry delay, the cache interplay, the lifecycle, the owning factories, secrecy and the ABI read clean, and the five recorded deviations are accurate. Eighteen minor findings, being fixed in place with no second pass. Sixteen test findings, second-order, in the test rows and in `logging`, `url-fetcher`, `owning-factories` and `loopback-fetchers`: log branches and check orderings the plan did not list; the public owning fetcher factory never carrying a real request; cleanup on a failing path missing in three test classes; message texts pinned only against their own constants; and no close-race or secrecy suite for the fetcher at Level 4c non-functional. Two code findings, in `readme` and `release`: two sentences of the README and the CHANGELOG that are more accurate than the planned text, to be recorded as deviations. Suite: 1,431 passed, 0 failed, 0 skipped in webtools-http's 261 classes, every test level run; apiCheck passed. webtools-udp, webtools-scraping and webtools-browser are untouched and were not run.",
          "inPlace": "fixed"
        }
      ],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 95,
        "merge": "0374c8d",
        "version": null,
        "date": "2026-11-06"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "call facades",
      "run": {
        "visits": [
          {
            "step": "plan",
            "label": "Plan · visit 1",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-05T23:56:38Z",
            "to": "2026-11-06T00:13:19Z",
            "ms": 1001000
          },
          {
            "step": "research",
            "label": "Research",
            "family": "planning",
            "shade": 50,
            "from": "2026-11-06T00:13:19Z",
            "to": "2026-11-06T01:10:26Z",
            "ms": 3427000
          },
          {
            "step": "plan",
            "label": "Plan · visit 2",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-06T01:10:26Z",
            "to": "2026-11-06T01:10:35Z",
            "ms": 9000
          },
          {
            "step": "branch",
            "label": "Branch",
            "family": "build",
            "shade": 0,
            "from": "2026-11-06T01:10:35Z",
            "to": "2026-11-06T01:10:47Z",
            "ms": 12000
          },
          {
            "step": "implementation",
            "label": "Implementation",
            "family": "build",
            "shade": 100,
            "from": "2026-11-06T01:10:47Z",
            "to": "2026-11-06T02:20:48Z",
            "ms": 4201000
          },
          {
            "step": "qa",
            "label": "Quality Review 1",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-06T02:20:48Z",
            "to": "2026-11-06T02:52:19Z",
            "ms": 1891000
          },
          {
            "step": "remediation",
            "label": "Correction",
            "family": "checking",
            "shade": 100,
            "from": "2026-11-06T02:52:19Z",
            "to": "2026-11-06T03:09:31Z",
            "ms": 1032000
          },
          {
            "step": "document",
            "label": "Document",
            "family": "landing",
            "shade": 0,
            "from": "2026-11-06T03:09:31Z",
            "to": "2026-11-06T04:20:56Z",
            "ms": 4285000
          },
          {
            "step": "landing",
            "label": "Landing",
            "family": "landing",
            "shade": 50,
            "from": "2026-11-06T04:20:56Z",
            "to": "2026-11-06T04:22:10Z",
            "ms": 74000
          },
          {
            "step": "merge",
            "label": "Merge",
            "family": "landing",
            "shade": 100,
            "from": "2026-11-06T04:22:10Z",
            "to": "2026-11-06T04:22:18Z",
            "ms": 8000
          }
        ],
        "activeMs": 15940000,
        "untimed": 1,
        "rows": 20,
        "asBuilt": {
          "as-planned": 4,
          "amended": 14,
          "deviated": 2
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": "2026-11-06T02:52:19Z",
            "findings": {
              "test": 16,
              "code": 2
            },
            "route": "on-the-spot"
          }
        ],
        "sized": "2026-11-05T23:56:38Z",
        "merged": "2026-11-06T04:22:18Z"
      },
      "group": "other",
      "order": 12
    },
    {
      "issue": 69,
      "title": "webtools-feeds: RSS/Atom parser port with the Rome default, hardening suite, and a conditional-GET fetcher over `UrlFetcher`",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "parent": 55,
      "waitsOn": [
        {
          "issue": 68,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-06T04:22:20Z",
          "build": "clear",
          "locality": "local-repository"
        },
        {
          "issue": 63,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-10-25T21:40:16Z",
          "build": "clear",
          "locality": "local-repository"
        }
      ],
      "blocks": [
        {
          "issue": 70,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-07T04:23:33Z",
          "hold": "enables"
        }
      ],
      "board": "55-http-client-stack/69-feeds/dashboard.html",
      "folder": "55-http-client-stack/69-feeds/",
      "branch": null,
      "system": "webtools-feeds",
      "step": "landed",
      "detail": "Landed in PR #96.",
      "since": "2026-11-07T03:23:42Z",
      "updated": "2026-11-07T03:23:42Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-11-07",
          "at": "2026-11-07T00:48:29Z",
          "findings": {
            "documentation": 0,
            "test": 1,
            "code": 0
          },
          "severity": {
            "minor": 1,
            "other": 0
          },
          "route": "on-the-spot",
          "report": "build/reports/tests/index.html",
          "reportCopy": "55-http-client-stack/69-feeds/ca070e8d/tests/index.html",
          "note": "Code review passed on every check: the diff stays inside the two new modules, the ABI dump names no Rome, JDOM, SAX or slf4j type, every plan item is built and both deviations are built as logged. One minor test finding, in the As built row the fix touches, `component-tests`: two Level 2 component tests in `FeedFetcherParseComponentTest` prove their negatives with fixed wall-clock delays instead of a synchronisation point on the gate parser; the delays are replaced by a latch on the gate parser, in place, with no additional review. Suite: 328 tests, 327 passed, 0 failed, 1 skipped (`RomeFeedParserJdk11NonFunctionalTest`, by its assumption: no JDK 11 on the build host); `apiCheck` and the Java floor check passed.",
          "inPlace": "fixed"
        }
      ],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 96,
        "merge": "20d4546",
        "version": null,
        "date": "2026-11-07"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "webtools-feeds",
      "run": {
        "visits": [
          {
            "step": "plan",
            "label": "Plan · visit 1",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-06T04:27:23Z",
            "to": "2026-11-06T04:29:05Z",
            "ms": 102000
          },
          {
            "step": "plan",
            "label": "Plan · visit 2",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-06T04:35:10Z",
            "to": "2026-11-06T04:51:06Z",
            "ms": 956000
          },
          {
            "step": "plan",
            "label": "Plan · visit 3",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-06T04:52:40Z",
            "to": "2026-11-06T04:53:22Z",
            "ms": 42000
          },
          {
            "step": "research",
            "label": "Research · visit 1",
            "family": "planning",
            "shade": 50,
            "from": "2026-11-06T04:53:22Z",
            "to": "2026-11-06T05:16:54Z",
            "ms": 1412000
          },
          {
            "step": "plan",
            "label": "Plan · visit 4",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-06T20:11:46Z",
            "to": "2026-11-06T20:13:25Z",
            "ms": 99000
          },
          {
            "step": "research",
            "label": "Research · visit 2",
            "family": "planning",
            "shade": 50,
            "from": "2026-11-06T20:13:25Z",
            "to": "2026-11-06T20:57:36Z",
            "ms": 2651000
          },
          {
            "step": "plan",
            "label": "Plan · visit 5",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-06T22:05:35Z",
            "to": "2026-11-06T22:46:50Z",
            "ms": 2475000
          },
          {
            "step": "branch",
            "label": "Branch",
            "family": "build",
            "shade": 0,
            "from": "2026-11-06T22:46:50Z",
            "to": "2026-11-06T22:58:40Z",
            "ms": 710000
          },
          {
            "step": "implementation",
            "label": "Implementation",
            "family": "build",
            "shade": 100,
            "from": "2026-11-06T22:58:40Z",
            "to": "2026-11-07T00:23:35Z",
            "ms": 5095000
          },
          {
            "step": "qa",
            "label": "Quality Review 1",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-07T00:23:35Z",
            "to": "2026-11-07T00:48:29Z",
            "ms": 1494000
          },
          {
            "step": "remediation",
            "label": "Correction",
            "family": "checking",
            "shade": 100,
            "from": "2026-11-07T00:48:29Z",
            "to": "2026-11-07T01:46:46Z",
            "ms": 3497000
          },
          {
            "step": "document",
            "label": "Document",
            "family": "landing",
            "shade": 0,
            "from": "2026-11-07T01:46:46Z",
            "to": "2026-11-07T03:22:44Z",
            "ms": 5758000
          },
          {
            "step": "landing",
            "label": "Landing",
            "family": "landing",
            "shade": 50,
            "from": "2026-11-07T03:22:44Z",
            "to": "2026-11-07T03:23:34Z",
            "ms": 50000
          },
          {
            "step": "merge",
            "label": "Merge",
            "family": "landing",
            "shade": 100,
            "from": "2026-11-07T03:23:34Z",
            "to": "2026-11-07T03:23:42Z",
            "ms": 8000
          }
        ],
        "activeMs": 24349000,
        "untimed": 1,
        "rows": 20,
        "asBuilt": {
          "deviated": 5,
          "as-planned": 10,
          "amended": 5
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": "2026-11-07T00:48:29Z",
            "findings": {
              "documentation": 0,
              "test": 1,
              "code": 0
            },
            "route": "on-the-spot"
          }
        ],
        "sized": "2026-11-06T04:27:23Z",
        "merged": "2026-11-07T03:23:42Z"
      },
      "group": "other",
      "order": 13
    },
    {
      "issue": 70,
      "title": "Docs: evergreen `docs/webtools-http-architecture.md` and the README's HTTP-stack and feeds sections",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "parent": 55,
      "waitsOn": [
        {
          "issue": 69,
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-11-07T03:23:44Z",
          "build": "clear",
          "locality": "local-repository"
        }
      ],
      "blocks": [],
      "board": null,
      "folder": null,
      "branch": null,
      "system": "webtools",
      "step": null,
      "detail": "Landed through PR #97 as c40ff34 (#70): `docs/webtools-http-architecture.md` is new, the evergreen description of the stack as built, `webtools-feeds` included: its modules and component map, how the systems compose on a call, where each outbound-URL check runs, the failure model, threads and time, lifecycles and closing, logging, the stability tiers, the test support, the platform reach and the known limitations. The README's final pass adds the `webtools-http` and `webtools-feeds` component tables with their stability notes, the `suspend` note, the outbound-URL policies, the logging rule and the test-layout paragraph, and points the HTTP client stack and Feeds sections at the document. KDoc wording only in `OutboundUrlPolicy` and `RefusalReason`; no executable line changed, no version moved and nothing was released.",
      "qa": [],
      "qaMax": null,
      "status": "landed",
      "landed": null,
      "reconciliation": null,
      "active": false,
      "systemName": "WebTools",
      "run": null,
      "group": "other",
      "order": 14
    },
    {
      "issue": 80,
      "title": "docs: generalise the machine-local JAVA_HOME path in #47's final-implementation.md",
      "state": "OPEN",
      "created": "2026-10-23",
      "parent": null,
      "waitsOn": [],
      "blocks": [],
      "board": null,
      "folder": null,
      "branch": null,
      "system": null,
      "unassigned": true,
      "step": null,
      "detail": "",
      "qa": [],
      "status": "not-started",
      "tracker": {
        "branch": null,
        "pr": null
      },
      "active": false,
      "landed": null,
      "reconciliation": null,
      "systemName": "no system",
      "run": null,
      "group": "other",
      "order": 15
    },
    {
      "issue": 81,
      "title": "webtools-localhook: local authenticated callback server",
      "state": "OPEN",
      "created": "2026-10-25",
      "parent": null,
      "waitsOn": [],
      "blocks": [],
      "board": null,
      "folder": null,
      "branch": null,
      "system": null,
      "unassigned": true,
      "step": null,
      "detail": "",
      "qa": [],
      "status": "not-started",
      "tracker": {
        "branch": null,
        "pr": null
      },
      "active": false,
      "landed": null,
      "reconciliation": null,
      "systemName": "no system",
      "run": null,
      "group": "other",
      "order": 16
    },
    {
      "issue": 99,
      "title": "Generate API docs with Dokka: javadoc jars, GitHub Pages site and 1.0.0 release preparation",
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-11-08",
      "parent": null,
      "waitsOn": [],
      "blocks": [],
      "board": "99-dokka-api-docs/dashboard.html",
      "folder": "99-dokka-api-docs/",
      "branch": null,
      "system": "gradle-build",
      "step": "landed",
      "detail": "Landed in PR #100.",
      "since": "2026-11-09T02:49:57Z",
      "updated": "2026-11-09T02:49:57Z",
      "qa": [
        {
          "pass": 1,
          "verdict": "changes-requested",
          "date": "2026-11-09",
          "at": "2026-11-09T00:19:24Z",
          "findings": {
            "test": 8,
            "code": 1
          },
          "severity": {
            "minor": 4,
            "other": 5
          },
          "route": "re-plan-then-remediation"
        },
        {
          "pass": 2,
          "verdict": "changes-requested",
          "date": "2026-11-09",
          "at": "2026-11-09T01:25:50Z",
          "findings": {
            "test": 9,
            "code": 5
          },
          "severity": {
            "minor": 13,
            "other": 1
          },
          "route": "re-plan-then-remediation"
        },
        {
          "pass": 3,
          "verdict": "changes-requested",
          "date": "2026-11-09",
          "at": "2026-11-09T01:57:15Z",
          "findings": {
            "test": 4,
            "code": 3
          },
          "severity": {
            "minor": 7,
            "other": 0
          },
          "route": "on-the-spot",
          "inPlace": "fixed"
        }
      ],
      "qaMax": 3,
      "status": "landed",
      "fixOf": null,
      "landed": {
        "pr": 100,
        "merge": "77dedde91d9aec4e549e20475cced7a51d1ef6a9",
        "version": null,
        "date": "2026-11-09"
      },
      "reconciliation": {
        "state": "as-built",
        "landed": null,
        "total": null
      },
      "active": false,
      "systemName": "Gradle build",
      "run": {
        "visits": [
          {
            "step": "plan",
            "label": "Plan · visit 1",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-08T22:05:00Z",
            "to": "2026-11-08T23:00:00Z",
            "ms": 3300000
          },
          {
            "step": "implementation",
            "label": "Implementation",
            "family": "build",
            "shade": 100,
            "from": "2026-11-08T23:10:00Z",
            "to": "2026-11-08T23:58:40Z",
            "ms": 2920000
          },
          {
            "step": "plan",
            "label": "Plan · visit 2",
            "family": "planning",
            "shade": 100,
            "from": "2026-11-08T23:10:00Z",
            "to": "2026-11-09T00:05:00Z",
            "ms": 3300000
          },
          {
            "step": "branch",
            "label": "Branch",
            "family": "build",
            "shade": 0,
            "from": "2026-11-09T00:05:00Z",
            "to": "2026-11-09T00:10:00Z",
            "ms": 300000
          },
          {
            "step": "qa",
            "label": "Quality Review 1",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-09T00:10:00Z",
            "to": "2026-11-09T00:19:24Z",
            "ms": 564000
          },
          {
            "step": "remediation",
            "label": "Resolution",
            "family": "checking",
            "shade": 100,
            "from": "2026-11-09T00:19:24Z",
            "to": "2026-11-09T00:46:23Z",
            "ms": 1619000
          },
          {
            "step": "qa",
            "label": "Quality Review 2",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-09T00:46:23Z",
            "to": "2026-11-09T01:25:50Z",
            "ms": 2367000
          },
          {
            "step": "remediation",
            "label": "Resolution of Quality Review 2",
            "family": "checking",
            "shade": 100,
            "from": "2026-11-09T01:25:50Z",
            "to": "2026-11-09T01:36:27Z",
            "ms": 637000
          },
          {
            "step": "qa",
            "label": "Quality Review 3",
            "family": "checking",
            "shade": 0,
            "from": "2026-11-09T01:36:27Z",
            "to": "2026-11-09T01:57:15Z",
            "ms": 1248000
          },
          {
            "step": "remediation",
            "label": "Correction of Quality Review 3",
            "family": "checking",
            "shade": 100,
            "from": "2026-11-09T01:57:15Z",
            "to": "2026-11-09T01:59:53Z",
            "ms": 158000
          },
          {
            "step": "document",
            "label": "Document · visit 1",
            "family": "landing",
            "shade": 0,
            "from": "2026-11-09T01:59:53Z",
            "to": "2026-11-09T02:23:18Z",
            "ms": 1405000
          },
          {
            "step": "document",
            "label": "Document · visit 2",
            "family": "landing",
            "shade": 0,
            "from": "2026-11-09T02:28:41Z",
            "to": "2026-11-09T02:45:09Z",
            "ms": 988000
          },
          {
            "step": "landing",
            "label": "Landing",
            "family": "landing",
            "shade": 50,
            "from": "2026-11-09T02:45:09Z",
            "to": "2026-11-09T02:45:52Z",
            "ms": 43000
          },
          {
            "step": "merge",
            "label": "Merge",
            "family": "landing",
            "shade": 100,
            "from": "2026-11-09T02:45:52Z",
            "to": "2026-11-09T02:49:57Z",
            "ms": 245000
          }
        ],
        "activeMs": 19094000,
        "untimed": 2,
        "rows": 15,
        "asBuilt": {
          "amended": 5,
          "as-planned": 9,
          "deviated": 1
        },
        "qa": [
          {
            "pass": 1,
            "verdict": "changes-requested",
            "at": "2026-11-09T00:19:24Z",
            "findings": {
              "test": 8,
              "code": 1
            },
            "route": "re-plan-then-remediation"
          },
          {
            "pass": 2,
            "verdict": "changes-requested",
            "at": "2026-11-09T01:25:50Z",
            "findings": {
              "test": 9,
              "code": 5
            },
            "route": "re-plan-then-remediation"
          },
          {
            "pass": 3,
            "verdict": "changes-requested",
            "at": "2026-11-09T01:57:15Z",
            "findings": {
              "test": 4,
              "code": 3
            },
            "route": "on-the-spot"
          }
        ],
        "sized": "2026-11-08T22:05:00Z",
        "merged": "2026-11-09T02:49:57Z"
      },
      "group": "other",
      "order": 17
    },
    {
      "issue": 128,
      "title": "Move the JVM modules onto the build framework",
      "state": "OPEN",
      "created": "2026-12-25",
      "parent": null,
      "waitsOn": [
        {
          "issue": 68,
          "repo": "SpartanLaboratories/SpartanLabsBuildFramework",
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-12-28T06:35:14Z",
          "build": "clear",
          "locality": "local-organization"
        },
        {
          "issue": 36,
          "repo": "SpartanLaboratories/.github",
          "state": "CLOSED",
          "stateReason": "COMPLETED",
          "closedAt": "2026-12-26T16:22:40Z",
          "build": "clear",
          "locality": "local-organization"
        }
      ],
      "blocks": [
        {
          "issue": 65,
          "repo": "SpartanLaboratories/SpartanLabsBuildFramework",
          "state": "OPEN",
          "hold": "blocks"
        },
        {
          "issue": 129,
          "state": "OPEN",
          "hold": "blocks"
        }
      ],
      "board": null,
      "folder": null,
      "branch": "feat/issue-128-jvm-modules-on-the-framework",
      "system": "gradle-build",
      "step": null,
      "detail": "",
      "qa": [],
      "status": "in-progress",
      "tracker": {
        "branch": "feat/issue-128-jvm-modules-on-the-framework",
        "pr": null
      },
      "active": false,
      "landed": null,
      "reconciliation": null,
      "systemName": "Gradle build",
      "run": null,
      "group": "other",
      "order": 18
    }
  ],
  "roadmap": [],
  "unscheduled": [
    {
      "issue": 143,
      "title": "webtools-feeds depends on a lettered webtools-http without a strict version pin",
      "labels": [],
      "created": "2026-12-31",
      "system": "webtools-feeds"
    },
    {
      "issue": 141,
      "title": "webtools-feeds: the tests that start a JVM fail where JAVA_TOOL_OPTIONS or _JAVA_OPTIONS is set",
      "labels": [],
      "created": "2026-12-29",
      "system": "webtools-feeds"
    },
    {
      "issue": 140,
      "title": "webtools-udp: five burst tests fail on a machine whose loopback drops datagrams",
      "labels": [],
      "created": "2026-12-29",
      "system": "webtools-udp"
    },
    {
      "issue": 138,
      "title": "Thirteen relative links in plan and research documents lead nowhere",
      "labels": [],
      "created": "2026-12-29",
      "system": null,
      "unassigned": true
    },
    {
      "issue": 131,
      "title": "verifyJavaFloor skips versioned classes that Java 11 loads",
      "labels": [],
      "created": "2026-12-25",
      "system": "gradle-build"
    },
    {
      "issue": 130,
      "title": "webtools-udp: bound the per-handshake INFO logs on the server",
      "labels": [],
      "created": "2026-12-25",
      "system": "webtools-udp"
    },
    {
      "issue": 129,
      "title": "Move the multiplatform modules onto the build framework",
      "labels": [],
      "created": "2026-12-25",
      "system": "gradle-build"
    },
    {
      "issue": 128,
      "title": "Move the JVM modules onto the build framework",
      "labels": [],
      "created": "2026-12-25",
      "system": "gradle-build"
    },
    {
      "issue": 126,
      "title": "The Dokka theme leaves the version row black in the API reference's header on narrow screens",
      "labels": [],
      "created": "2026-12-24",
      "system": null,
      "unassigned": true
    },
    {
      "issue": 124,
      "title": "The word \"SPARTAN\" in the current logo cannot be read on the site's and the API reference's dark headers",
      "labels": [],
      "created": "2026-12-24",
      "system": null,
      "unassigned": true
    },
    {
      "issue": 122,
      "title": "The published POM's SCM connection uses git://, which GitHub no longer serves",
      "labels": [],
      "created": "2026-12-23",
      "system": "gradle-build"
    },
    {
      "issue": 116,
      "title": "Record the system type and adoption state of each system",
      "labels": [],
      "created": "2026-12-13",
      "system": null,
      "unassigned": true
    },
    {
      "issue": 113,
      "title": "A 19.8 MB chromedriver.exe is tracked in the repository and nothing uses it",
      "labels": [
        "type: bug"
      ],
      "created": "2026-11-30",
      "system": null,
      "unassigned": true
    },
    {
      "issue": 111,
      "title": "webtools-udp tests: captureLogsOf exposes logback's unsynchronised event list while listener threads append to it",
      "labels": [
        "type: bug"
      ],
      "created": "2026-11-22",
      "system": "webtools-udp"
    },
    {
      "issue": 110,
      "title": "Client handshake() accepts the first datagram that arrives, whatever its source",
      "labels": [
        "type: bug"
      ],
      "created": "2026-11-22",
      "system": "webtools-udp"
    },
    {
      "issue": 109,
      "title": "Group imports as the Commenting page sets out",
      "labels": [],
      "created": "2026-11-21",
      "system": "webtools"
    },
    {
      "issue": 108,
      "title": "Keep dependency and plugin versions in a version catalog",
      "labels": [],
      "created": "2026-11-21",
      "system": "gradle-build"
    },
    {
      "issue": 107,
      "title": "Split each multiplatform library into a core module and device-family modules",
      "labels": [],
      "created": "2026-11-21",
      "system": "webtools"
    },
    {
      "issue": 106,
      "title": "Log through kotlin-logging instead of slf4j directly",
      "labels": [],
      "created": "2026-11-21",
      "system": "webtools"
    },
    {
      "issue": 105,
      "title": "Nothing checks that the inheritance-gated types keep their opt-in gate",
      "labels": [],
      "created": "2026-11-21",
      "system": "webtools"
    },
    {
      "issue": 104,
      "title": "webtools-udp: add an ABI dump and explicit-API mode, as webtools-http and webtools-feeds have",
      "labels": [],
      "created": "2026-11-21",
      "system": "webtools-udp"
    },
    {
      "issue": 101,
      "title": "pages.yml grants pages: write and id-token: write to the build job that runs Gradle",
      "labels": [],
      "created": "2026-11-09",
      "system": null,
      "unassigned": true
    },
    {
      "issue": 93,
      "title": "webtools-http: `Url.redacted()` shows the path, so a secret carried in a URL's path is logged",
      "labels": [
        "enhancement"
      ],
      "created": "2026-11-06",
      "system": "webtools-http-core"
    },
    {
      "issue": 91,
      "title": "webtools-http: save a hard window when a server reading or a clock step raises its count",
      "labels": [
        "type: bug"
      ],
      "created": "2026-11-05",
      "system": "webtools-http-budget"
    },
    {
      "issue": 87,
      "title": "webtools-http: UrlParseLinearTimeNonFunctionalTest exceeds its 100x bound when the level test tasks run in parallel",
      "labels": [
        "type: bug"
      ],
      "created": "2026-11-02",
      "system": "webtools-http-core"
    },
    {
      "issue": 81,
      "title": "webtools-localhook: local authenticated callback server",
      "labels": [
        "type: feature"
      ],
      "created": "2026-10-25",
      "system": null,
      "unassigned": true
    },
    {
      "issue": 80,
      "title": "docs: generalise the machine-local JAVA_HOME path in #47's final-implementation.md",
      "labels": [],
      "created": "2026-10-23",
      "system": null,
      "unassigned": true
    },
    {
      "issue": 58,
      "title": "Repository practices: CI, CONTRIBUTING.md, CHANGELOG.md, release tags, and the foojay resolver for Gradle 9",
      "labels": [
        "documentation",
        "enhancement"
      ],
      "created": "2026-10-20",
      "system": "gradle-build"
    },
    {
      "issue": 57,
      "title": "Server answers handshakes from unverified source addresses with no rate limit (reflection)",
      "labels": [
        "type: bug"
      ],
      "created": "2026-10-20",
      "system": "webtools-udp"
    },
    {
      "issue": 56,
      "title": "Handshake from a registered origin gets REGISTERED 2 even when it names a different client",
      "labels": [
        "type: bug"
      ],
      "created": "2026-10-20",
      "system": "webtools-udp"
    },
    {
      "issue": 54,
      "title": "A throwing onClientConnect kills the server's listener thread",
      "labels": [
        "type: bug"
      ],
      "created": "2026-10-20",
      "system": "webtools-udp"
    },
    {
      "issue": 53,
      "title": "Server accepts handshake names and credentials containing tabs, CR/LF or other non-space whitespace",
      "labels": [
        "type: bug"
      ],
      "created": "2026-10-20",
      "system": "webtools-udp"
    },
    {
      "issue": 52,
      "title": "Client sends malformed or misparsed handshakes for an empty or whitespace-containing name or credential",
      "labels": [
        "type: bug"
      ],
      "created": "2026-10-20",
      "system": "webtools-udp"
    },
    {
      "issue": 50,
      "title": "webtools-udp: multiplatform protocol core and a datagram-transport seam for a future web client",
      "labels": [
        "type: feature"
      ],
      "created": "2026-10-20",
      "system": "webtools-udp"
    },
    {
      "issue": 49,
      "title": "Handshake registration orphaned when the REGISTERED send fails",
      "labels": [
        "type: bug"
      ],
      "created": "2026-09-28",
      "system": "webtools-udp"
    },
    {
      "issue": 48,
      "title": "MultiConnectionUDPServer.stop() blocks ~1 s joining the listener before closing the socket",
      "labels": [
        "type: bug"
      ],
      "created": "2026-09-28",
      "system": "webtools-udp"
    }
  ],
  "issues": [
    {
      "issue": 1,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-03",
      "closedAt": "2026-09-04",
      "title": "Handshake replies to the client-claimed address, not the datagram source: breaks any NAT'd client"
    },
    {
      "issue": 3,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-04",
      "closedAt": "2026-09-04",
      "title": "2.0.0b: no public client-side handshake support; the reply-socket contract is prose-only"
    },
    {
      "issue": 5,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-04",
      "closedAt": "2026-09-05",
      "title": "Registrations never prunes a stale/refused entry, so pushToAll can keep addressing dead origins"
    },
    {
      "issue": 8,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-05",
      "closedAt": "2026-09-06",
      "title": "Expose a binary datagram path on Connection / MultiConnectionUDPClient"
    },
    {
      "issue": 9,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-05",
      "closedAt": "2026-09-07",
      "title": "Receive buffer is hardcoded to 1024 bytes; larger datagrams are silently truncated"
    },
    {
      "issue": 10,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-05",
      "closedAt": "2026-09-07",
      "title": "No connection-liveness detection or disconnect event"
    },
    {
      "issue": 11,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-05",
      "closedAt": "2026-09-07",
      "title": "Handshake cannot be refused, and carries no credential; REGISTERED is always sent"
    },
    {
      "issue": 12,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-05",
      "closedAt": "2026-09-07",
      "title": "Provide an opt-in scheduled keepalive instead of requiring callers to time KA themselves"
    },
    {
      "issue": 13,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-05",
      "closedAt": "2026-09-10",
      "title": "Expose per-connection RTT and packet-loss estimates"
    },
    {
      "issue": 14,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-05",
      "closedAt": "2026-09-26",
      "title": "Design discussion: a reliable-ordered sub-channel over the UDP transport"
    },
    {
      "issue": 15,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-05",
      "closedAt": "2026-09-05",
      "title": "Split WebTools into three single-concern artifacts (webtools-udp / -scraping / -browser)"
    },
    {
      "issue": 34,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-18",
      "closedAt": "2026-09-24",
      "title": "Link-quality probe fires at 4x its configured interval (probe tick never checks due-ness)"
    },
    {
      "issue": 38,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-24",
      "closedAt": "2026-10-20"
    },
    {
      "issue": 39,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-24",
      "closedAt": "2026-11-22"
    },
    {
      "issue": 40,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-25",
      "closedAt": "2026-09-26",
      "title": "webtools-udp 2.0: receivers must drop non-zero channel-byte frames before the Stable Core freeze"
    },
    {
      "issue": 41,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-26",
      "closedAt": "2026-12-25"
    },
    {
      "issue": 47,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-09-28",
      "closedAt": "2026-10-23"
    },
    {
      "issue": 48,
      "state": "OPEN",
      "created": "2026-09-28"
    },
    {
      "issue": 49,
      "state": "OPEN",
      "created": "2026-09-28"
    },
    {
      "issue": 50,
      "state": "OPEN",
      "created": "2026-10-20"
    },
    {
      "issue": 52,
      "state": "OPEN",
      "created": "2026-10-20"
    },
    {
      "issue": 53,
      "state": "OPEN",
      "created": "2026-10-20"
    },
    {
      "issue": 54,
      "state": "OPEN",
      "created": "2026-10-20"
    },
    {
      "issue": 55,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-20",
      "closedAt": "2026-11-07"
    },
    {
      "issue": 56,
      "state": "OPEN",
      "created": "2026-10-20"
    },
    {
      "issue": 57,
      "state": "OPEN",
      "created": "2026-10-20"
    },
    {
      "issue": 58,
      "state": "OPEN",
      "created": "2026-10-20"
    },
    {
      "issue": 61,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "closedAt": "2026-10-22"
    },
    {
      "issue": 62,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "closedAt": "2026-10-25"
    },
    {
      "issue": 63,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "closedAt": "2026-10-25"
    },
    {
      "issue": 64,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "closedAt": "2026-10-26"
    },
    {
      "issue": 65,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "closedAt": "2026-11-03"
    },
    {
      "issue": 66,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "closedAt": "2026-11-03"
    },
    {
      "issue": 67,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "closedAt": "2026-11-05"
    },
    {
      "issue": 68,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "closedAt": "2026-11-06"
    },
    {
      "issue": 69,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "closedAt": "2026-11-07"
    },
    {
      "issue": 70,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-10-22",
      "closedAt": "2026-11-07"
    },
    {
      "issue": 80,
      "state": "OPEN",
      "created": "2026-10-23"
    },
    {
      "issue": 81,
      "state": "OPEN",
      "created": "2026-10-25"
    },
    {
      "issue": 87,
      "state": "OPEN",
      "created": "2026-11-02"
    },
    {
      "issue": 91,
      "state": "OPEN",
      "created": "2026-11-05"
    },
    {
      "issue": 93,
      "state": "OPEN",
      "created": "2026-11-06"
    },
    {
      "issue": 99,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-11-08",
      "closedAt": "2026-11-09"
    },
    {
      "issue": 101,
      "state": "OPEN",
      "created": "2026-11-09"
    },
    {
      "issue": 104,
      "state": "OPEN",
      "created": "2026-11-21"
    },
    {
      "issue": 105,
      "state": "OPEN",
      "created": "2026-11-21"
    },
    {
      "issue": 106,
      "state": "OPEN",
      "created": "2026-11-21"
    },
    {
      "issue": 107,
      "state": "OPEN",
      "created": "2026-11-21"
    },
    {
      "issue": 108,
      "state": "OPEN",
      "created": "2026-11-21"
    },
    {
      "issue": 109,
      "state": "OPEN",
      "created": "2026-11-21"
    },
    {
      "issue": 110,
      "state": "OPEN",
      "created": "2026-11-22"
    },
    {
      "issue": 111,
      "state": "OPEN",
      "created": "2026-11-22"
    },
    {
      "issue": 113,
      "state": "OPEN",
      "created": "2026-11-30"
    },
    {
      "issue": 115,
      "state": "CLOSED",
      "stateReason": "COMPLETED",
      "created": "2026-12-06",
      "closedAt": "2026-12-22",
      "title": "Facade call rethrows a transport's foreign CancellationException instead of returning a failure"
    },
    {
      "issue": 116,
      "state": "OPEN",
      "created": "2026-12-13"
    },
    {
      "issue": 122,
      "state": "OPEN",
      "created": "2026-12-23"
    },
    {
      "issue": 124,
      "state": "OPEN",
      "created": "2026-12-24"
    },
    {
      "issue": 126,
      "state": "OPEN",
      "created": "2026-12-24"
    },
    {
      "issue": 128,
      "state": "OPEN",
      "created": "2026-12-25"
    },
    {
      "issue": 129,
      "state": "OPEN",
      "created": "2026-12-25"
    },
    {
      "issue": 130,
      "state": "OPEN",
      "created": "2026-12-25"
    },
    {
      "issue": 131,
      "state": "OPEN",
      "created": "2026-12-25"
    },
    {
      "issue": 138,
      "state": "OPEN",
      "created": "2026-12-29"
    },
    {
      "issue": 140,
      "state": "OPEN",
      "created": "2026-12-29"
    },
    {
      "issue": 141,
      "state": "OPEN",
      "created": "2026-12-29"
    },
    {
      "issue": 143,
      "state": "OPEN",
      "created": "2026-12-31"
    }
  ]
}
);
