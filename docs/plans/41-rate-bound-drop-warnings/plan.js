/* plan.js: plan.json as a script, written by plan/scripts/embed.js beside the board for its live view (plan/RULES.md §1). Do not edit: edit plan.json and re-embed. */
window.dashboardLive&&window.dashboardLive("plan",
{
  "schema": "plan-board/1",
  "repo": "SpartanLaboratories/WebTools",
  "issue": 41,
  "slug": "41-rate-bound-drop-warnings",
  "folder": "docs/plans/41-rate-bound-drop-warnings",
  "kind": "issue",
  "title": "Rate-bound the drop warnings",
  "issueTitle": "webtools-udp: rate-bound the per-datagram-drop WARN logs on server and client",
  "function": "The `webtools-udp` server and client log one WARN for every inbound datagram they drop as malformed, unframed or on an unsupported channel, and the server for every reserved tag too. Nothing bounds how often, so a peer that keeps sending such datagrams fills the log at line rate and buries the warnings that matter. The issue asks for a bound per call site: the first drop of a kind logged at once, the repeats held back for a window and then summed up in one line with their count, the same way on both sides. The drops themselves are correct and stay as they are.",
  "status": "building",
  "sized": "2026-12-25T02:14:13Z",
  "parent": null,
  "fixOf": null,
  "branch": "feat/issue-41-rate-bound-drop-warnings",
  "baseline": {
    "ref": "master",
    "sha": "bf50b40a53348e4716d5d69e7d4187875ff8609a",
    "date": "2026-12-23"
  },
  "asBuilt": null,
  "systems": [
    {
      "slug": "webtools-udp",
      "name": "webtools-udp",
      "slot": 1,
      "top": "webtools-udp",
      "status": "built",
      "board": "docs/dashboards/webtools-udp/index.html"
    }
  ],
  "wip": {
    "step": "document",
    "since": "2026-12-25T18:33:22Z",
    "updated": "2026-12-25T19:53:24Z",
    "detail": "Document: 7 of 7 stages done; every stage done.",
    "steps": [
      "sizing",
      "interview",
      "research",
      "plan",
      "branch",
      "implementation",
      "qa",
      "remediation",
      "document",
      "landing",
      "merge",
      "landed"
    ],
    "current": [
      "built"
    ],
    "questions": [],
    "research": null,
    "interview": [
      {
        "text": "Should this issue also limit the server's malformed-handshake warning, which was added after the issue was written?",
        "options": [
          "Include it",
          "Leave it out"
        ],
        "answer": "Include it: the malformed-handshake warning is limited with the other per-datagram warnings.",
        "asked": "2026-12-25T02:16:49Z",
        "answered": "2026-12-25T02:50:03Z"
      },
      {
        "text": "Which warnings get the limit?",
        "options": [
          "Dropped datagrams only",
          "Those, plus the other warnings any sender can repeat",
          "All of those, plus warnings that the application's own message handler threw"
        ],
        "answer": "Dropped datagrams, plus the other warnings any sender can repeat. Warnings that the application's own message handler threw stay as they are.",
        "asked": "2026-12-25T03:05:57Z",
        "answered": "2026-12-25T08:15:47Z"
      },
      {
        "text": "Can an application change the limit or switch it off?",
        "options": [
          "No, it is fixed and always on",
          "Yes, with one optional constructor parameter for the window length",
          "Yes, fully, through a public interface"
        ],
        "answer": "Yes: one optional constructor parameter sets the window length, and 0 turns the limit off.",
        "asked": "2026-12-25T03:05:57Z",
        "answered": "2026-12-25T08:15:47Z"
      },
      {
        "text": "When is the held-back count written?",
        "options": [
          "With the next warning of that kind after the window",
          "With the next such warning, and on stop or close",
          "When the window ends, and on stop or close"
        ],
        "answer": "When the window ends, and on stop or close.",
        "asked": "2026-12-25T03:05:57Z",
        "answered": "2026-12-25T08:15:47Z"
      },
      {
        "text": "What does the log still show about held-back warnings?",
        "options": [
          "Only how many",
          "How many, and the latest sender's address",
          "How many, and each one at DEBUG with today's text and details"
        ],
        "answer": "How many were held back, and each one at DEBUG with today's text and details.",
        "asked": "2026-12-25T03:05:57Z",
        "answered": "2026-12-25T08:15:47Z"
      }
    ],
    "plan": null,
    "stages": [
      {
        "id": "S1",
        "name": "The limit",
        "state": "done",
        "rows": [
          "drop-log-bound",
          "server-drop-sites",
          "flood-tests"
        ],
        "brief": "A limit on repeated warnings exists, with its kinds, its timer and its own tests",
        "kind": "work",
        "steps": [
          {
            "id": "S1.1",
            "name": "Warning kinds",
            "state": "done",
            "finished": "2026-12-25T17:22:42Z"
          },
          {
            "id": "S1.2",
            "name": "One-shot timer",
            "state": "done",
            "finished": "2026-12-25T17:22:51Z"
          },
          {
            "id": "S1.3",
            "name": "The limit",
            "state": "done",
            "finished": "2026-12-25T17:23:02Z"
          },
          {
            "id": "S1.4",
            "name": "Test support",
            "state": "done",
            "finished": "2026-12-25T17:23:20Z"
          },
          {
            "id": "S1.5",
            "name": "Tests of the limit",
            "state": "done",
            "finished": "2026-12-25T17:24:25Z"
          }
        ],
        "ref": "plan.md#s1-the-limit",
        "started": "2026-12-25T17:21:45Z",
        "finished": "2026-12-25T17:24:34Z",
        "report": "The limit on repeated warnings exists with its fixed list of kinds, its run-once timer and its test support, and nothing uses it yet. Its 25 tests pass, 800,000 contended calls counted exactly among them."
      },
      {
        "id": "S2",
        "name": "Every warning through it",
        "state": "done",
        "rows": [
          "drop-log-bound",
          "server-drop-sites",
          "client-drop-sites",
          "engine-drop-sites",
          "other-repeatable-warnings",
          "flood-tests"
        ],
        "brief": "Every warning in scope is written through the limit, with a fixed 10-second window",
        "kind": "work",
        "steps": [
          {
            "id": "S2.1",
            "name": "Server side",
            "state": "done",
            "finished": "2026-12-25T17:24:56Z"
          },
          {
            "id": "S2.2",
            "name": "Client",
            "state": "done",
            "finished": "2026-12-25T17:25:10Z"
          },
          {
            "id": "S2.3",
            "name": "Send and receive server",
            "state": "done",
            "finished": "2026-12-25T17:25:26Z"
          },
          {
            "id": "S2.4",
            "name": "Existing tests",
            "state": "done",
            "finished": "2026-12-25T17:27:44Z"
          },
          {
            "id": "S2.5",
            "name": "Tests of the wiring",
            "state": "done",
            "finished": "2026-12-25T17:29:26Z"
          }
        ],
        "ref": "plan.md#s2-every-warning-through-it",
        "started": "2026-12-25T17:24:34Z",
        "finished": "2026-12-25T17:29:26Z",
        "report": "All 20 warnings are written through the limit, one limit per server, client and UDPSendReceiveServer, with a fixed 10-second window, and each teardown writes the open counts. The existing tests are adapted, and the tests of the wiring pass: live server, 200 source ports, and both client floods of 10,000 frames."
      },
      {
        "id": "S3",
        "name": "The window parameter",
        "state": "done",
        "rows": [
          "drop-log-bound",
          "flood-tests"
        ],
        "brief": "The window is a constructor parameter of the three public classes",
        "kind": "work",
        "steps": [
          {
            "id": "S3.1",
            "name": "Constants and constructors",
            "state": "done",
            "finished": "2026-12-25T17:30:14Z"
          },
          {
            "id": "S3.2",
            "name": "Public KDoc",
            "state": "done",
            "finished": "2026-12-25T17:30:23Z"
          },
          {
            "id": "S3.3",
            "name": "Tests of the parameter",
            "state": "done",
            "finished": "2026-12-25T17:31:07Z"
          }
        ],
        "ref": "plan.md#s3-the-window-parameter",
        "started": "2026-12-25T17:29:26Z",
        "finished": "2026-12-25T17:31:07Z",
        "report": "MultiConnectionUDPServer, MultiConnectionUDPClient and UDPSendReceiveServer take repeatedWarningWindowMillis: 10 seconds by default, 0 writes every warning in full, a negative value is rejected before a port is bound. Every earlier constructor stays, the synthetic ones included, and the public KDoc describes the limit. The gating set and the live-server tests pass."
      },
      {
        "id": "S4",
        "name": "The documents",
        "state": "done",
        "rows": [
          "drop-logging-docs"
        ],
        "brief": "The reference documents, the README and the changelog describe the limit",
        "kind": "work",
        "steps": [
          {
            "id": "S4.1",
            "name": "Protocol",
            "state": "done",
            "finished": "2026-12-25T17:31:51Z"
          },
          {
            "id": "S4.2",
            "name": "Architecture",
            "state": "done",
            "finished": "2026-12-25T17:31:52Z"
          },
          {
            "id": "S4.3",
            "name": "README",
            "state": "done",
            "finished": "2026-12-25T17:32:05Z"
          },
          {
            "id": "S4.4",
            "name": "CHANGELOG",
            "state": "done",
            "finished": "2026-12-25T17:32:17Z"
          }
        ],
        "ref": "plan.md#s4-the-documents",
        "started": "2026-12-25T17:31:07Z",
        "finished": "2026-12-25T17:32:17Z",
        "report": "The protocol and architecture documents, the README and the changelog describe the limit, its window, its two new threads and its place in every teardown."
      },
      {
        "id": "S5",
        "name": "Verification",
        "state": "done",
        "rows": [
          "flood-tests",
          "drop-logging-docs"
        ],
        "brief": "The module's tests and the documentation build pass",
        "kind": "check",
        "steps": [
          {
            "id": "S5.1",
            "name": "Module tests",
            "state": "done",
            "finished": "2026-12-25T17:37:43Z"
          },
          {
            "id": "S5.2",
            "name": "Documentation build",
            "state": "done",
            "finished": "2026-12-25T17:38:43Z"
          }
        ],
        "ref": "plan.md#s5-verification",
        "started": "2026-12-25T17:32:17Z",
        "finished": "2026-12-25T17:38:43Z",
        "report": "The module's six automated test sets pass, 684 tests with none failed or skipped, and the API reference builds. The manual acceptance tests were not run.",
        "result": "passed"
      }
    ],
    "remediation": {
      "pass": 3,
      "route": "on-the-spot",
      "steps": [
        {
          "name": "List the six reworded comments in the as-built record",
          "state": "done",
          "finished": "2026-12-25T18:33:22Z",
          "report": "The as-built record now lists the reworded comments. No code or test changed."
        }
      ]
    },
    "open": [],
    "event": {
      "name": "document",
      "at": "2026-12-25T19:53:24Z",
      "note": "7 of 7 stages done"
    },
    "history": {
      "sizing": [
        {
          "since": null,
          "ended": "2026-12-25T02:14:13Z",
          "endedBy": "sized",
          "to": "interview"
        }
      ],
      "interview": [
        {
          "since": "2026-12-25T02:14:13Z",
          "ended": "2026-12-25T02:16:49Z",
          "endedBy": "halted",
          "to": "interview",
          "event": {
            "name": "sized",
            "at": "2026-12-25T02:14:13Z"
          },
          "detail": "Sized; the interview starts.",
          "interview": [
            {
              "text": "Should this issue also limit the server's malformed-handshake warning, which was added after the issue was written?",
              "options": [
                "Include it",
                "Leave it out"
              ],
              "answer": "Include it: the malformed-handshake warning is limited with the other per-datagram warnings.",
              "asked": "2026-12-25T02:16:49Z",
              "answered": "2026-12-25T02:50:03Z"
            }
          ],
          "held": true
        },
        {
          "since": "2026-12-25T02:50:03Z",
          "ended": "2026-12-25T03:05:57Z",
          "endedBy": "halted",
          "to": "interview",
          "event": {
            "name": "resumed",
            "at": "2026-12-25T02:50:03Z"
          },
          "detail": "The server's malformed-handshake warning is in scope and is limited with the other per-datagram warnings.",
          "interview": [
            {
              "text": "Should this issue also limit the server's malformed-handshake warning, which was added after the issue was written?",
              "options": [
                "Include it",
                "Leave it out"
              ],
              "answer": "Include it: the malformed-handshake warning is limited with the other per-datagram warnings.",
              "asked": "2026-12-25T02:16:49Z",
              "answered": "2026-12-25T02:50:03Z"
            },
            {
              "text": "Which warnings get the limit?",
              "options": [
                "Dropped datagrams only",
                "Those, plus the other warnings any sender can repeat",
                "All of those, plus warnings that the application's own message handler threw"
              ],
              "answer": "Dropped datagrams, plus the other warnings any sender can repeat. Warnings that the application's own message handler threw stay as they are.",
              "asked": "2026-12-25T03:05:57Z",
              "answered": "2026-12-25T08:15:47Z"
            },
            {
              "text": "Can an application change the limit or switch it off?",
              "options": [
                "No, it is fixed and always on",
                "Yes, with one optional constructor parameter for the window length",
                "Yes, fully, through a public interface"
              ],
              "answer": "Yes: one optional constructor parameter sets the window length, and 0 turns the limit off.",
              "asked": "2026-12-25T03:05:57Z",
              "answered": "2026-12-25T08:15:47Z"
            },
            {
              "text": "When is the held-back count written?",
              "options": [
                "With the next warning of that kind after the window",
                "With the next such warning, and on stop or close",
                "When the window ends, and on stop or close"
              ],
              "answer": "When the window ends, and on stop or close.",
              "asked": "2026-12-25T03:05:57Z",
              "answered": "2026-12-25T08:15:47Z"
            },
            {
              "text": "What does the log still show about held-back warnings?",
              "options": [
                "Only how many",
                "How many, and the latest sender's address",
                "How many, and each one at DEBUG with today's text and details"
              ],
              "answer": "How many were held back, and each one at DEBUG with today's text and details.",
              "asked": "2026-12-25T03:05:57Z",
              "answered": "2026-12-25T08:15:47Z"
            }
          ],
          "held": true
        },
        {
          "since": "2026-12-25T08:15:47Z",
          "ended": "2026-12-25T08:23:44Z",
          "endedBy": "research-planning",
          "to": "research",
          "event": {
            "name": "resumed",
            "at": "2026-12-25T08:15:47Z"
          },
          "detail": "The limit covers dropped datagrams and the other warnings any sender can repeat; one optional constructor parameter sets the window and 0 turns it off; the count is written when the window ends and on stop or close; each held-back warning stays visible at DEBUG.",
          "interview": [
            {
              "text": "Should this issue also limit the server's malformed-handshake warning, which was added after the issue was written?",
              "options": [
                "Include it",
                "Leave it out"
              ],
              "answer": "Include it: the malformed-handshake warning is limited with the other per-datagram warnings.",
              "asked": "2026-12-25T02:16:49Z",
              "answered": "2026-12-25T02:50:03Z"
            },
            {
              "text": "Which warnings get the limit?",
              "options": [
                "Dropped datagrams only",
                "Those, plus the other warnings any sender can repeat",
                "All of those, plus warnings that the application's own message handler threw"
              ],
              "answer": "Dropped datagrams, plus the other warnings any sender can repeat. Warnings that the application's own message handler threw stay as they are.",
              "asked": "2026-12-25T03:05:57Z",
              "answered": "2026-12-25T08:15:47Z"
            },
            {
              "text": "Can an application change the limit or switch it off?",
              "options": [
                "No, it is fixed and always on",
                "Yes, with one optional constructor parameter for the window length",
                "Yes, fully, through a public interface"
              ],
              "answer": "Yes: one optional constructor parameter sets the window length, and 0 turns the limit off.",
              "asked": "2026-12-25T03:05:57Z",
              "answered": "2026-12-25T08:15:47Z"
            },
            {
              "text": "When is the held-back count written?",
              "options": [
                "With the next warning of that kind after the window",
                "With the next such warning, and on stop or close",
                "When the window ends, and on stop or close"
              ],
              "answer": "When the window ends, and on stop or close.",
              "asked": "2026-12-25T03:05:57Z",
              "answered": "2026-12-25T08:15:47Z"
            },
            {
              "text": "What does the log still show about held-back warnings?",
              "options": [
                "Only how many",
                "How many, and the latest sender's address",
                "How many, and each one at DEBUG with today's text and details"
              ],
              "answer": "How many were held back, and each one at DEBUG with today's text and details.",
              "asked": "2026-12-25T03:05:57Z",
              "answered": "2026-12-25T08:15:47Z"
            }
          ]
        }
      ],
      "research": [
        {
          "since": "2026-12-25T08:23:44Z",
          "ended": "2026-12-25T09:12:08Z",
          "endedBy": "researched",
          "to": "plan",
          "event": {
            "name": "verification-started",
            "at": "2026-12-25T08:58:10Z"
          },
          "detail": "The sources behind the findings on repeated-warning limits are being re-opened and checked, claim by claim.",
          "research": {
            "phase": "complete",
            "drafted": 0,
            "since": {
              "planning": "2026-12-25T08:23:44Z",
              "research": "2026-12-25T08:31:22Z",
              "verification": "2026-12-25T08:58:10Z",
              "complete": "2026-12-25T09:12:08Z"
            }
          },
          "questions": [
            {
              "question": "repeated-warning-limits",
              "rows": [
                "drop-log-bound"
              ],
              "findings": "research/repeated-warning-limits.md",
              "state": "complete",
              "started": "2026-12-25T08:31:22Z",
              "returned": "2026-12-25T08:48:40Z"
            }
          ]
        }
      ],
      "plan": [
        {
          "since": "2026-12-25T09:12:08Z",
          "ended": "2026-12-25T17:19:26Z",
          "endedBy": "plan-accepted",
          "to": "branch",
          "event": {
            "name": "plan-stage",
            "at": "2026-12-25T17:17:52Z"
          },
          "detail": "The consequences are written: an additive change to webtools-udp with fewer WARN lines by default, which closes the follow-up #40 left and leaves one known gap and one follow-up.",
          "plan": {
            "state": "writing",
            "since": "2026-12-25T09:12:08Z",
            "stages": [
              {
                "id": "write",
                "state": "done",
                "started": "2026-12-25T09:12:08Z",
                "finished": "2026-12-25T16:52:25Z",
                "report": "The plan is drafted in five stages: the limit with its own tests, all 20 warning lines through it, its window as a constructor parameter, the documents, and a final check."
              },
              {
                "id": "check",
                "state": "done",
                "started": "2026-12-25T16:52:25Z",
                "finished": "2026-12-25T17:12:52Z",
                "report": "The plan holds: applied to a copy of the module, its code compiles, the module's existing tests pass with the listed changes and the API reference builds; only wording and a few test details were corrected.",
                "result": "accepted"
              },
              {
                "id": "consequences",
                "state": "done",
                "started": "2026-12-25T17:12:52Z",
                "finished": "2026-12-25T17:17:52Z",
                "report": "The consequences are written: an additive change to webtools-udp with fewer WARN lines by default, which closes the follow-up #40 left and leaves one known gap and one follow-up."
              },
              {
                "id": "report",
                "state": "done",
                "started": "2026-12-25T17:17:52Z",
                "finished": "2026-12-25T17:19:26Z",
                "report": "The plan is settled: each server, client and UDPSendReceiveServer limits its repeated warnings per kind, with one full line and then a count per window."
              }
            ]
          }
        }
      ],
      "branch": [
        {
          "since": "2026-12-25T17:19:26Z",
          "ended": "2026-12-25T17:21:45Z",
          "endedBy": "branch-cut",
          "to": "implementation",
          "event": {
            "name": "plan-accepted",
            "at": "2026-12-25T17:19:26Z"
          },
          "detail": "The plan is settled: each server, client and UDPSendReceiveServer limits its repeated warnings per kind, with one full line and then a count per window.",
          "branch": "feat/issue-41-rate-bound-drop-warnings"
        }
      ],
      "implementation": [
        {
          "since": "2026-12-25T17:21:45Z",
          "ended": "2026-12-25T17:39:32Z",
          "endedBy": "qa-pass",
          "to": "qa",
          "event": {
            "name": "implementation-stage",
            "at": "2026-12-25T17:38:43Z",
            "note": "S5 reported done; Quality Review next"
          },
          "detail": "The module's six automated test sets pass, 684 tests with none failed or skipped, and the API reference builds. The manual acceptance tests were not run.",
          "stages": [
            {
              "id": "S1",
              "name": "The limit",
              "state": "done",
              "rows": [
                "drop-log-bound",
                "server-drop-sites",
                "flood-tests"
              ],
              "brief": "A limit on repeated warnings exists, with its kinds, its timer and its own tests",
              "kind": "work",
              "steps": [
                {
                  "id": "S1.1",
                  "name": "Warning kinds",
                  "state": "done",
                  "finished": "2026-12-25T17:22:42Z"
                },
                {
                  "id": "S1.2",
                  "name": "One-shot timer",
                  "state": "done",
                  "finished": "2026-12-25T17:22:51Z"
                },
                {
                  "id": "S1.3",
                  "name": "The limit",
                  "state": "done",
                  "finished": "2026-12-25T17:23:02Z"
                },
                {
                  "id": "S1.4",
                  "name": "Test support",
                  "state": "done",
                  "finished": "2026-12-25T17:23:20Z"
                },
                {
                  "id": "S1.5",
                  "name": "Tests of the limit",
                  "state": "done",
                  "finished": "2026-12-25T17:24:25Z"
                }
              ],
              "ref": "plan.md#s1-the-limit",
              "started": "2026-12-25T17:21:45Z",
              "finished": "2026-12-25T17:24:34Z",
              "report": "The limit on repeated warnings exists with its fixed list of kinds, its run-once timer and its test support, and nothing uses it yet. Its 25 tests pass, 800,000 contended calls counted exactly among them."
            },
            {
              "id": "S2",
              "name": "Every warning through it",
              "state": "done",
              "rows": [
                "drop-log-bound",
                "server-drop-sites",
                "client-drop-sites",
                "engine-drop-sites",
                "other-repeatable-warnings",
                "flood-tests"
              ],
              "brief": "Every warning in scope is written through the limit, with a fixed 10-second window",
              "kind": "work",
              "steps": [
                {
                  "id": "S2.1",
                  "name": "Server side",
                  "state": "done",
                  "finished": "2026-12-25T17:24:56Z"
                },
                {
                  "id": "S2.2",
                  "name": "Client",
                  "state": "done",
                  "finished": "2026-12-25T17:25:10Z"
                },
                {
                  "id": "S2.3",
                  "name": "Send and receive server",
                  "state": "done",
                  "finished": "2026-12-25T17:25:26Z"
                },
                {
                  "id": "S2.4",
                  "name": "Existing tests",
                  "state": "done",
                  "finished": "2026-12-25T17:27:44Z"
                },
                {
                  "id": "S2.5",
                  "name": "Tests of the wiring",
                  "state": "done",
                  "finished": "2026-12-25T17:29:26Z"
                }
              ],
              "ref": "plan.md#s2-every-warning-through-it",
              "started": "2026-12-25T17:24:34Z",
              "finished": "2026-12-25T17:29:26Z",
              "report": "All 20 warnings are written through the limit, one limit per server, client and UDPSendReceiveServer, with a fixed 10-second window, and each teardown writes the open counts. The existing tests are adapted, and the tests of the wiring pass: live server, 200 source ports, and both client floods of 10,000 frames."
            },
            {
              "id": "S3",
              "name": "The window parameter",
              "state": "done",
              "rows": [
                "drop-log-bound",
                "flood-tests"
              ],
              "brief": "The window is a constructor parameter of the three public classes",
              "kind": "work",
              "steps": [
                {
                  "id": "S3.1",
                  "name": "Constants and constructors",
                  "state": "done",
                  "finished": "2026-12-25T17:30:14Z"
                },
                {
                  "id": "S3.2",
                  "name": "Public KDoc",
                  "state": "done",
                  "finished": "2026-12-25T17:30:23Z"
                },
                {
                  "id": "S3.3",
                  "name": "Tests of the parameter",
                  "state": "done",
                  "finished": "2026-12-25T17:31:07Z"
                }
              ],
              "ref": "plan.md#s3-the-window-parameter",
              "started": "2026-12-25T17:29:26Z",
              "finished": "2026-12-25T17:31:07Z",
              "report": "MultiConnectionUDPServer, MultiConnectionUDPClient and UDPSendReceiveServer take repeatedWarningWindowMillis: 10 seconds by default, 0 writes every warning in full, a negative value is rejected before a port is bound. Every earlier constructor stays, the synthetic ones included, and the public KDoc describes the limit. The gating set and the live-server tests pass."
            },
            {
              "id": "S4",
              "name": "The documents",
              "state": "done",
              "rows": [
                "drop-logging-docs"
              ],
              "brief": "The reference documents, the README and the changelog describe the limit",
              "kind": "work",
              "steps": [
                {
                  "id": "S4.1",
                  "name": "Protocol",
                  "state": "done",
                  "finished": "2026-12-25T17:31:51Z"
                },
                {
                  "id": "S4.2",
                  "name": "Architecture",
                  "state": "done",
                  "finished": "2026-12-25T17:31:52Z"
                },
                {
                  "id": "S4.3",
                  "name": "README",
                  "state": "done",
                  "finished": "2026-12-25T17:32:05Z"
                },
                {
                  "id": "S4.4",
                  "name": "CHANGELOG",
                  "state": "done",
                  "finished": "2026-12-25T17:32:17Z"
                }
              ],
              "ref": "plan.md#s4-the-documents",
              "started": "2026-12-25T17:31:07Z",
              "finished": "2026-12-25T17:32:17Z",
              "report": "The protocol and architecture documents, the README and the changelog describe the limit, its window, its two new threads and its place in every teardown."
            },
            {
              "id": "S5",
              "name": "Verification",
              "state": "done",
              "rows": [
                "flood-tests",
                "drop-logging-docs"
              ],
              "brief": "The module's tests and the documentation build pass",
              "kind": "check",
              "steps": [
                {
                  "id": "S5.1",
                  "name": "Module tests",
                  "state": "done",
                  "finished": "2026-12-25T17:37:43Z"
                },
                {
                  "id": "S5.2",
                  "name": "Documentation build",
                  "state": "done",
                  "finished": "2026-12-25T17:38:43Z"
                }
              ],
              "ref": "plan.md#s5-verification",
              "started": "2026-12-25T17:32:17Z",
              "finished": "2026-12-25T17:38:43Z",
              "report": "The module's six automated test sets pass, 684 tests with none failed or skipped, and the API reference builds. The manual acceptance tests were not run.",
              "result": "passed"
            }
          ]
        }
      ],
      "qa": [
        {
          "since": "2026-12-25T17:39:32Z",
          "ended": "2026-12-25T17:51:59Z",
          "endedBy": "qa-pass",
          "to": "remediation",
          "event": {
            "name": "qa-pass",
            "at": "2026-12-25T17:39:32Z",
            "note": "Quality Review 1: running"
          },
          "detail": "Quality Review 1 running.",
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
            }
          ]
        },
        {
          "since": "2026-12-25T18:02:00Z",
          "ended": "2026-12-25T18:15:33Z",
          "endedBy": "qa-pass",
          "to": "remediation",
          "event": {
            "name": "qa-pass",
            "at": "2026-12-25T18:02:00Z",
            "note": "Quality Review 2: running"
          },
          "detail": "Quality Review 2 running.",
          "qa": [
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
            }
          ]
        },
        {
          "since": "2026-12-25T18:21:34Z",
          "ended": "2026-12-25T18:32:49Z",
          "endedBy": "qa-pass",
          "to": "remediation",
          "event": {
            "name": "qa-pass",
            "at": "2026-12-25T18:21:34Z",
            "note": "Quality Review 3: running"
          },
          "detail": "Quality Review 3 running.",
          "qa": [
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
              "reportCopy": "41-rate-bound-drop-warnings/dda89436/tests/index.html"
            }
          ]
        }
      ],
      "remediation": [
        {
          "since": "2026-12-25T17:51:59Z",
          "ended": "2026-12-25T18:02:00Z",
          "endedBy": "qa-pass",
          "to": "qa",
          "event": {
            "name": "implementation-stage",
            "at": "2026-12-25T18:02:00Z",
            "note": "1 of 2 stages done; the next current"
          },
          "detail": "The timer now keeps its one thread until a count is written, and closing the limit writes every other count when one write fails. The shutdown test that depended on a 300 ms delay no longer does. New tests cover late and failed timers, closing during warnings and the shared limit; 697 automated tests of the module pass.",
          "remediation": {
            "pass": 1,
            "route": "remediation",
            "steps": [
              {
                "id": "fixes",
                "name": "Fixes for Quality Review 1's findings",
                "state": "done",
                "finished": "2026-12-25T18:02:00Z",
                "report": "The timer now keeps its one thread until a count is written, and closing the limit writes every other count when one write fails. The shutdown test that depended on a 300 ms delay no longer does. New tests cover late and failed timers, closing during warnings and the shared limit; 697 automated tests of the module pass."
              },
              {
                "id": "review",
                "name": "Quality Review 2",
                "state": "current",
                "started": "2026-12-25T18:02:00Z"
              }
            ]
          },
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
            }
          ]
        },
        {
          "since": "2026-12-25T18:15:33Z",
          "ended": "2026-12-25T18:21:34Z",
          "endedBy": "qa-pass",
          "to": "qa",
          "event": {
            "name": "implementation-stage",
            "at": "2026-12-25T18:21:34Z",
            "note": "1 of 2 stages done; the next current"
          },
          "detail": "The test of the timer's one thread now fails every time with the old order, and a new test covers a timer task that throws. The comments on shutting the timer down and on the results of stopping now say what the code does. No behaviour changed.",
          "remediation": {
            "pass": 2,
            "route": "remediation",
            "steps": [
              {
                "id": "fixes",
                "name": "Fixes for Quality Review 2's findings",
                "state": "done",
                "finished": "2026-12-25T18:21:34Z",
                "report": "The test of the timer's one thread now fails every time with the old order, and a new test covers a timer task that throws. The comments on shutting the timer down and on the results of stopping now say what the code does. No behaviour changed."
              },
              {
                "id": "review",
                "name": "Quality Review 3",
                "state": "current",
                "started": "2026-12-25T18:21:34Z"
              }
            ]
          },
          "qa": [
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
            }
          ]
        },
        {
          "since": "2026-12-25T18:32:49Z",
          "ended": "2026-12-25T18:33:22Z",
          "endedBy": "document",
          "to": "document",
          "event": {
            "name": "implementation-stage",
            "at": "2026-12-25T18:33:22Z",
            "note": "1 of 1 stage done"
          },
          "detail": "The as-built record now lists the reworded comments. No code or test changed.",
          "remediation": {
            "pass": 3,
            "route": "on-the-spot",
            "steps": [
              {
                "name": "List the six reworded comments in the as-built record",
                "state": "done",
                "finished": "2026-12-25T18:33:22Z",
                "report": "The as-built record now lists the reworded comments. No code or test changed."
              }
            ]
          },
          "qa": [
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
              "reportCopy": "41-rate-bound-drop-warnings/dda89436/tests/index.html"
            }
          ]
        }
      ]
    },
    "next": null,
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
        "reportCopy": "41-rate-bound-drop-warnings/dda89436/tests/index.html"
      }
    ],
    "qaMax": 3,
    "waitingOn": null,
    "resume": null,
    "blockers": {
      "waitsOn": [],
      "blocks": []
    },
    "landing": null,
    "waits": [
      {
        "step": "interview",
        "since": "2026-12-25T02:16:49Z",
        "ended": "2026-12-25T02:50:03Z",
        "by": "halted"
      },
      {
        "step": "interview",
        "since": "2026-12-25T03:05:57Z",
        "ended": "2026-12-25T08:15:47Z",
        "by": "halted"
      }
    ],
    "document": {
      "tasks": [
        {
          "id": "documentation-review",
          "name": "Documentation review",
          "state": "done",
          "started": "2026-12-25T18:33:22Z",
          "finished": "2026-12-25T18:54:46Z",
          "report": "The documentation check found 18 points, all in comments and documents. Those that hold are being applied; no behaviour changes."
        },
        {
          "id": "reconcile-documentation",
          "name": "Reconcile documentation",
          "state": "done",
          "started": "2026-12-25T18:54:46Z",
          "finished": "2026-12-25T19:15:52Z",
          "report": "The comments and documents now match the code, every line reference in the protocol and architecture documents included. The API reference builds with no warning."
        },
        {
          "id": "dokka-check",
          "name": "Dokka check",
          "state": "done",
          "finished": "2026-12-25T19:15:52Z",
          "report": "The comments and documents now match the code, every line reference in the protocol and architecture documents included. The API reference builds with no warning."
        },
        {
          "id": "reconcile-plan",
          "name": "Reconcile plan",
          "state": "done",
          "started": "2026-12-25T19:15:52Z",
          "finished": "2026-12-25T19:40:32Z",
          "report": "The as-built record now covers what was built, ten deviations, the measurements and the twelve requirements, all met. The INFO lines that a sender can repeat are a follow-up, issue 130. How the clock behaves while a machine sleeps was not tested and is a known gap."
        },
        {
          "id": "readme-changelog",
          "name": "README and CHANGELOG",
          "state": "done",
          "started": "2026-12-25T19:40:32Z",
          "finished": "2026-12-25T19:41:39Z",
          "report": "The README, the CHANGELOG, the protocol document and the website name version 2.1.0. The README lists what each class limits."
        },
        {
          "id": "state-boards",
          "name": "State boards",
          "state": "done",
          "started": "2026-12-25T19:42:20Z",
          "finished": "2026-12-25T19:49:41Z"
        },
        {
          "id": "document-landing",
          "name": "Document commit",
          "state": "done",
          "started": "2026-12-25T19:49:41Z",
          "finished": "2026-12-25T19:53:24Z"
        }
      ]
    }
  },
  "milestones": [
    {
      "column": "gap",
      "label": "Research verified",
      "date": "2026-12-25",
      "ref": "research/README.md",
      "note": "one question on how established loggers bound a repeated message: all 17 load-bearing claims re-opened at their sources and holding, and the 20 warnings in scope checked in the code"
    },
    {
      "column": "considered",
      "label": "Options weighed",
      "date": "2026-12-25",
      "ref": "plan.md",
      "note": "25 options over the seven Rows: the shape of the window, what it counts by, what a held-back warning leaves in the log, the setting, the timer, and which warnings are in scope"
    },
    {
      "column": "verdict",
      "label": "Plan accepted",
      "date": "2026-12-25",
      "ref": "plan.md",
      "note": "one limit for each server, client and `UDPSendReceiveServer`, all 20 warnings through it, a 10-second window an application can change, in five stages"
    }
  ],
  "trail": [
    {
      "date": "2026-12-25",
      "column": "gap",
      "label": "Sized; the interview starts"
    },
    {
      "date": "2026-12-25",
      "column": "gap",
      "label": "Halted at the interview: waiting on you (whether the malformed-handshake warning is in scope)"
    },
    {
      "date": "2026-12-25",
      "column": "gap",
      "label": "Resumed at the interview"
    },
    {
      "date": "2026-12-25",
      "column": "gap",
      "label": "Halted at the interview: waiting on you (four answers on what the limit covers and how it reports)"
    },
    {
      "date": "2026-12-25",
      "column": "gap",
      "label": "Research planning: 0 questions drafted"
    },
    {
      "date": "2026-12-25",
      "column": "gap",
      "label": "Research started: `repeated-warning-limits`"
    },
    {
      "date": "2026-12-25",
      "column": "gap",
      "label": "Research returned: `repeated-warning-limits`",
      "ref": "research/repeated-warning-limits.md"
    },
    {
      "date": "2026-12-25",
      "column": "gap",
      "label": "Verification started: 1 finding"
    },
    {
      "date": "2026-12-25",
      "column": "gap",
      "label": "Research verified; the plan next",
      "ref": "research/README.md"
    },
    {
      "date": "2026-12-25",
      "column": "verdict",
      "label": "Plan stage: check/accept · write: done — The plan is drafted in five stages: the limit with its own tests, all 20 warning lines through it, its window as a constructor parameter, the documents, and a final check."
    },
    {
      "date": "2026-12-25",
      "column": "verdict",
      "label": "Plan stage: write consequences · check/accept: accepted — The plan holds: applied to a copy of the module, its code compiles, the module's existing tests pass with the listed changes and the API reference builds; only wording and a few test details were corrected."
    },
    {
      "date": "2026-12-25",
      "column": "verdict",
      "label": "Plan stage: report · write consequences: done — The consequences are written: an additive change to webtools-udp with fewer WARN lines by default, which closes the follow-up #40 left and leaves one known gap and one follow-up."
    },
    {
      "date": "2026-12-25",
      "column": "verdict",
      "label": "Plan accepted",
      "ref": "plan.md"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Branch `feat/issue-41-rate-bound-drop-warnings` cut; implementation starts at S1"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "S1 done; S2 current: Every warning through it"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "S2 done; S3 current: The window parameter"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "S3 done; S4 current: The documents"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "S4 done; S5 current: Verification"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Implementation done (5 stages); Quality Review next"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Quality Review 1: running"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Quality Review 1: changes requested, 16 findings (4 minor, 12 other; 13 test, 3 code)"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Correction: 1 stage done; Quality Review 2 current"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Quality Review 2: running"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Quality Review 2: changes requested, 4 findings (4 other; 2 test, 2 code)"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Correction of Quality Review 2: 1 stage done; Quality Review 3 current"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Quality Review 3: running"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Quality Review 3: changes requested, 1 finding (1 minor; 1 code)"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Correction of Quality Review 3: 1 stage done; every stage done"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Document: Documentation review current"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Document: Reconcile documentation current"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Document: Reconcile plan current"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Document: README and CHANGELOG current"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Document: 5 of 7 stages done"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Document: State boards current"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Document: Document commit current"
    },
    {
      "date": "2026-12-25",
      "column": "built",
      "label": "Document: every stage done"
    }
  ],
  "rows": [
    {
      "id": "drop-log-bound",
      "group": "Code",
      "name": "The rate bound itself",
      "system": "webtools-udp",
      "where": "webtools-udp/src/main",
      "gap": {
        "kind": "missing",
        "summary": "Nothing in `webtools-udp` limits how often a log line repeats. Each of the 20 warnings a sender can repeat calls `log.warn` directly, with no window, no count of what was held back and no summary line, so there is nothing for them to share. No constructor lets an application set or switch off such a limit.",
        "detail": "The channel-byte guard's architecture (#40) names this as a follow-up for the whole module: one small bound per call site, designed once for every drop site, and not per origin, since a sender can vary a forged address. The module's own timer does not fit a held-back count: `PeriodicScheduler` repeats, is keyed by a peer address and keeps its thread until `shutdown()`, while the module promises no extra thread to a consumer who uses none of its optional features.",
        "evidence": [
          "`docs/plans/40-channel-byte-guard/architecture.md:506-528` — a WARN per datagram on both sides, unbounded, recorded as a risk",
          "`docs/plans/40-channel-byte-guard/architecture.md:581-590` — the follow-up: bound the drop logging per call site, not per origin",
          "`PeriodicScheduler.kt:68-133` — the module's timer: repeating, keyed by peer address, its thread kept until `shutdown()`",
          "`docs/webtools-udp-architecture.md:100-101` — no extra thread for a consumer that opts into nothing"
        ],
        "source": "research/README.md § Codebase facts"
      },
      "asBuilt": {
        "state": "amended",
        "summary": null,
        "statements": [
          {
            "text": "The first warning of a kind is written in full at WARN, with the text and logger it had before.",
            "state": "as-planned"
          },
          {
            "text": "Further ones inside the window went to DEBUG, with the same text and details, a stack trace included.",
            "state": "as-planned"
          },
          {
            "text": "A run-once timer writes one WARN with their count when the window ends; on a live server with a 500 ms window it came with no stop.",
            "state": "as-planned"
          },
          {
            "text": "The server's `stop()`, the client's `stop()` and `stopListening()` write any open count, right after the socket is closed. Each count is written by itself: when the log target throws on one, the others are still written and the close returns. A lost count is not reported to the caller, and the documentation of these functions does not promise it.",
            "state": "amended",
            "ref": "final-implementation.md#d2-close-guards-each-count-by-itself",
            "excerpt": {
              "ref": "final-implementation.md#d2-close-guards-each-count-by-itself",
              "heading": "D2. `close()` guards each count by itself",
              "paragraph": "*Plan: `RepeatedWarningLimit.kt`, Failure handling and KDoc of the public classes. Based on: what writes the count.*",
              "hash": "4681a15fad36"
            }
          },
          {
            "text": "Each server, client and `UDPSendReceiveServer` got one limit, which counts by kind and never looks at the sender.",
            "state": "as-planned"
          },
          {
            "text": "The timer's daemon thread starts with the first open count and ends once the last one has been written; a single warning starts none. While a log target blocks one count, later counts wait for that same thread.",
            "state": "amended",
            "ref": "final-implementation.md#d1-the-timer-releases-its-thread-after-the-task-not-before-it",
            "excerpt": {
              "ref": "final-implementation.md#d1-the-timer-releases-its-thread-after-the-task-not-before-it",
              "heading": "D1. The timer releases its thread after the task, not before it",
              "paragraph": "*Plan: `OneShotScheduler.kt`, and \"Lock order\" in Decisions that shape the code. Based on: what writes the count.*",
              "hash": "d30346aa6bc3"
            }
          },
          {
            "text": "All three classes gained a constructor that takes `repeatedWarningWindowMillis`; without it the window is 10 seconds, and a negative one is rejected before a port is bound.",
            "state": "as-planned"
          },
          {
            "text": "With a window of `0` every warning is written in full, with no count and no timer thread.",
            "state": "as-planned"
          },
          {
            "text": "Every earlier constructor form stayed, the ones compiled callers use for defaulted arguments included. The gating tests lock the exact sets, and the client's test was renamed to name every constructor it locks.",
            "state": "amended",
            "ref": "final-implementation.md#d3-the-clients-constructor-test-has-a-new-name-too",
            "excerpt": {
              "ref": "final-implementation.md#d3-the-clients-constructor-test-has-a-new-name-too",
              "heading": "D3. The client's constructor test has a new name too",
              "paragraph": "*Plan: gating, which renames only the server's test. Based on: the constructor parameter.*",
              "hash": "744b975a72c4"
            }
          }
        ],
        "changes": [
          {
            "what": "The client's constructor test, in `MultiConnectionUDPClientConstructorGatingTest`, has a new name, as the server's has.",
            "why": "The plan renames only the server's. The client's old name listed the four `JvmOverloads` forms and the internal constructor, and the new constructor made that untrue.",
            "when": "Implementation",
            "ref": "final-implementation.md#d3-the-clients-constructor-test-has-a-new-name-too"
          },
          {
            "what": "The timer gives up its thread after a count is written, not before.",
            "why": "In the plan's code the last due count released the thread before it ran, so a blocked log target gathered one more waiting thread for each later window. The timer still holds no lock while it writes a count. A due count that waits for the thread when the limit closes still runs, and finds nothing to write: closing has already taken it.",
            "when": "Quality Review 1's fixes",
            "ref": "final-implementation.md#d1-the-timer-releases-its-thread-after-the-task-not-before-it"
          },
          {
            "what": "Closing the limit writes each open count by itself, so a failing one stops no other.",
            "why": "The plan says that `close` never throws, but its code stopped at the first count whose write threw, lost the counts after it and threw.",
            "when": "Quality Review 1's fixes",
            "ref": "final-implementation.md#d2-close-guards-each-count-by-itself"
          },
          {
            "what": "The documented results of stopping promise less: `stopListening()` only that the listen socket was released, while `shutDown()` and both `stop()` functions say that a lost count is not reported.",
            "why": "Closing guards each count by itself and returns, so a failed write never reaches the caller. The plan's text for `stopListening()` promised that the open count was written.",
            "when": "Quality Review 2's fixes",
            "ref": "final-implementation.md#d2-close-guards-each-count-by-itself"
          },
          {
            "what": "Older comments that the plan does not list are corrected in eight main source files and one test.",
            "why": "They did not match the code, left open which timer or part they meant, or told how a choice was made instead of what it protects. No code changes with them.",
            "when": "Implementation and the Document step",
            "ref": "final-implementation.md#d10-comments-outside-the-plan-are-corrected-too"
          },
          {
            "what": "In the class documentation of `MultiConnectionUDPServer` and `UDPSendReceiveServer`, every `@param` tag now comes last.",
            "why": "Text after a tag belongs to that tag, so the sections that followed the tags counted as the description of a parameter.",
            "when": "The Document step",
            "ref": "final-implementation.md#d8-the-param-tags-follow-every-section-of-the-class-kdoc"
          }
        ]
      },
      "verdict": {
        "kind": "build",
        "statements": [
          {
            "text": "The first warning of a kind is written in full at WARN.",
            "ref": "plan.md#what-the-log-shows",
            "excerpt": {
              "ref": "plan.md#what-the-log-shows",
              "heading": "What the log shows",
              "paragraph": "",
              "hash": "6543ba951b24"
            }
          },
          {
            "text": "Further warnings of that kind inside the window are written at DEBUG, with today's text and details.",
            "ref": "plan.md#what-the-log-shows",
            "excerpt": {
              "ref": "plan.md#what-the-log-shows",
              "heading": "What the log shows",
              "paragraph": "",
              "hash": "6543ba951b24"
            }
          },
          {
            "text": "One WARN gives their count when the window ends, whether or not another datagram arrives.",
            "ref": "plan.md#requirements",
            "excerpt": {
              "ref": "plan.md#requirements",
              "heading": "Requirements",
              "paragraph": "The limit covers 20 warning lines: · the dropped-datagram warnings of the server, the client and the reliable channel; · the three defects of a malformed handshake; · \"may have been truncated\" in all three receivers; · the two warnings the server writes when the application's `admit` throws. · The first warning of a kind keeps today's level (WARN), logger, text and details. · Each further one inside the window is written at DEBUG, with today's text and details, and is counted. · When the window ends, one WARN from the same logger gives the count, whether or not another datagram arrives. It is …",
              "hash": "c05e7defaf69"
            }
          },
          {
            "text": "Stopping or closing the object writes any count still open.",
            "ref": "plan.md#closing",
            "excerpt": {
              "ref": "plan.md#closing",
              "heading": "Closing",
              "paragraph": "The step has this form in all three places:",
              "hash": "b0b0bd9e3a41"
            }
          },
          {
            "text": "Warnings are counted per server, client or `UDPSendReceiveServer` object and per kind, never per sender.",
            "ref": "plan.md#requirements",
            "excerpt": {
              "ref": "plan.md#requirements",
              "heading": "Requirements",
              "paragraph": "The limit covers 20 warning lines: · the dropped-datagram warnings of the server, the client and the reliable channel; · the three defects of a malformed handshake; · \"may have been truncated\" in all three receivers; · the two warnings the server writes when the application's `admit` throws. · The first warning of a kind keeps today's level (WARN), logger, text and details. · Each further one inside the window is written at DEBUG, with today's text and details, and is counted. · When the window ends, one WARN from the same logger gives the count, whether or not another datagram arrives. It is …",
              "hash": "c05e7defaf69"
            }
          },
          {
            "text": "The thread that writes a count exists only while a count is open.",
            "ref": "plan.md#the-system",
            "excerpt": {
              "ref": "plan.md#the-system",
              "heading": "The system",
              "paragraph": "Name: the limit on repeated warnings. · Responsibility: decide whether a warning that incoming datagrams can repeat is written at WARN or at DEBUG, and write the count. It does nothing else: the caller still drops, replies and delivers. · Seams: · `RepeatedWarningLimit.warn(log, kind, format, args)`, what every call site uses; · `RepeatedWarningLimit.close()`, what every teardown uses; · `WarningKind`, the fixed list of what is counted; · `OneShotSchedule` and `nanoClock`, what tests replace. · Openness: every type is `internal` and closed. The one policy a consumer can set is the window. · …",
              "hash": "cf7cd1497f63"
            }
          },
          {
            "text": "An optional constructor parameter, `repeatedWarningWindowMillis`, sets the window, with 10 seconds as its default.",
            "ref": "plan.md#constructors",
            "excerpt": {
              "ref": "plan.md#constructors",
              "heading": "Constructors",
              "paragraph": "The new parameter is a plain constructor parameter, not a property. · It is required in the new form, not defaulted: with a default and `@JvmOverloads`, the generated overload has the old constructor's JVM signature, and Kotlin 2.2.0 rejects the class. · Each class keeps its old form and gains one that takes the window as a required last parameter.",
              "hash": "ff0569a79760"
            }
          },
          {
            "text": "A window of `0` writes every warning in full.",
            "ref": "plan.md#requirements",
            "excerpt": {
              "ref": "plan.md#requirements",
              "heading": "Requirements",
              "paragraph": "The limit covers 20 warning lines: · the dropped-datagram warnings of the server, the client and the reliable channel; · the three defects of a malformed handshake; · \"may have been truncated\" in all three receivers; · the two warnings the server writes when the application's `admit` throws. · The first warning of a kind keeps today's level (WARN), logger, text and details. · Each further one inside the window is written at DEBUG, with today's text and details, and is counted. · When the window ends, one WARN from the same logger gives the count, whether or not another datagram arrives. It is …",
              "hash": "c05e7defaf69"
            }
          },
          {
            "text": "Every earlier constructor form stays.",
            "ref": "plan.md#constructors",
            "excerpt": {
              "ref": "plan.md#constructors",
              "heading": "Constructors",
              "paragraph": "The new parameter is a plain constructor parameter, not a property. · It is required in the new form, not defaulted: with a default and `@JvmOverloads`, the generated overload has the old constructor's JVM signature, and Kotlin 2.2.0 rejects the class. · Each class keeps its old form and gains one that takes the window as a required last parameter.",
              "hash": "ff0569a79760"
            }
          }
        ],
        "defense": "One system, additive, and on by default. The window is fixed and opens at the first warning, so an unbroken flood writes one full line and then one count per window; 10 seconds is common practice among the loggers the research read. The kinds are a fixed list, so memory cannot grow with what a sender does. Counts are written outside the limit's lock, so a slow log target does not hold up a thread that needs it. The calls stay on slf4j's plain `warn` and `debug`, because its fluent API fails in a build that resolves slf4j 1.7.",
        "steps": [
          {
            "id": "S1.1",
            "what": "Add the sealed `WarningKind` with its fixed list `DatagramWarning`, and make each `HandshakeDefect` a kind of its own.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/WarningKind.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/HandshakeProtocol.kt"
            ],
            "check": "`WarningKindTest`: every phrase is distinct and fixed",
            "link": "plan.md#warningkindkt-new"
          },
          {
            "id": "S1.2",
            "what": "Add the run-once timer, `OneShotScheduler`, behind the `OneShotSchedule` seam; its one daemon thread exists only while a task waits or runs.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/OneShotScheduler.kt"
            ],
            "check": "`OneShotSchedulerTest`: no thread before the first task and none after the last",
            "link": "plan.md#oneshotschedulerkt-new"
          },
          {
            "id": "S1.3",
            "what": "Add `RepeatedWarningLimit`: the window for each kind, the count, and `close()`, which writes every open count.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/RepeatedWarningLimit.kt"
            ],
            "check": "`RepeatedWarningLimitTest` on a hand-driven clock",
            "link": "plan.md#repeatedwarninglimitkt-new"
          },
          {
            "id": "S2.1–S2.3",
            "what": "Close the limit in the server's `stop()`, the client's `stop()` and `stopListening()`, right after the socket is closed.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/MultiConnectionUDPServer.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/MultiConnectionUDPClient.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/UDPSendReceiveServer.kt"
            ],
            "check": "the live-server and truncation tests read the count that the stop writes",
            "link": "plan.md#closing"
          },
          {
            "id": "S3.1",
            "what": "Add the two constants and, in each of the three classes, a constructor that takes the window as a required last parameter, beside the one there today.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/MultiConnectionUDPServer.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/MultiConnectionUDPClient.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/UDPSendReceiveServer.kt"
            ],
            "check": "the gating tests lock the exact constructor sets, the old synthetic ones included",
            "link": "plan.md#constructors"
          },
          {
            "id": "S3.2",
            "what": "Document the limit, the parameter and the new thread in the KDoc of the public classes.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/MultiConnectionUDPServer.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/MultiConnectionUDPClient.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/UDPSendReceiveServer.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/DatagramType.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/TransportWireFormat.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/HandshakeWireFormat.kt"
            ],
            "check": "`./gradlew dokkaGeneratePublicationHtml`: no broken link and no undocumented public declaration",
            "link": "plan.md#kdoc-of-the-public-classes-stage-s3"
          }
        ],
        "tests": [
          "deterministic — `WarningKindTest` (new): the fixed phrases",
          "component — `RepeatedWarningLimitTest` (new): the window, the count, a clock that overflows, a timer that fails, window `0` and `close()`",
          "integration — `OneShotSchedulerTest` (new): the real thread's life; `MultiConnectionUDPServerRepeatedWarningTest` (new): a short window and window `0` on a live server",
          "gating — `RepeatedWarningWindowValidationGatingTest` and `UDPSendReceiveServerConstructorGatingTest` (new), `MultiConnectionUDPClientConstructorGatingTest` and `IdleTimeoutValidationGatingTest` (edited): the constructor sets, the constants and the rejected values",
          "nonfunctional — `RepeatedWarningLimitNonFunctionalTest` (new): 8 threads, and no call goes uncounted"
        ],
        "risks": [
          "Anyone who counts the WARN lines or alerts on their number sees fewer",
          "A second sender of the same kind inside a window shows at WARN only in the count; its details are at DEBUG",
          "DEBUG is not bounded: with it on, a flood still writes one line per datagram",
          "A process that ends without `stop()` loses the count of its open window, since the timer's thread is a daemon",
          "A count can stand out of order beside the next window's lines, and a log pattern that prints line numbers shows a wrong one for these lines"
        ],
        "source": "plan.md § Design, § File-by-file changes and § Risks and edge cases",
        "link": "plan.md#design"
      },
      "options": [
        {
          "id": "window-per-kind",
          "name": "One fixed window per kind, with the count written when it ends",
          "why": "A flood gives one full line and then one count per window, and nothing runs while nothing is held back.",
          "verdict": "accepted",
          "link": "plan.md#the-system",
          "summary": "A window opens at the first warning of a kind. Repeats inside it are counted, and a one-shot timer writes the count when it ends. The timer is armed by the first repeat and its thread ends when no count is open.",
          "source": "plan.md § The system; research/README.md § Summary"
        },
        {
          "id": "count-on-next",
          "name": "Write the count only when another message arrives",
          "why": "The last count can be lost.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "The window's count travels with the first message of that kind after it.",
          "source": "plan.md § Options that do not fit"
        },
        {
          "id": "count-on-next-or-stop",
          "name": "Write the count when another message arrives, or on `stop()`",
          "why": "The last count can come hours late.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "As above, with the open count also written when the object is stopped or closed.",
          "source": "plan.md § Options that do not fit"
        },
        {
          "id": "restarting-window",
          "name": "A window that restarts with every repeat",
          "why": "It never ends in a flood.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "Each repeat pushes the end of the window further away.",
          "source": "plan.md § Options that do not fit"
        },
        {
          "id": "growing-gap",
          "name": "A growing gap between counts",
          "why": "One length serves every kind, and the end of a long flood would show late.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "The time between two counts grows for as long as the repeats go on.",
          "source": "plan.md § Options that do not fit"
        },
        {
          "id": "burst-allowance",
          "name": "A burst allowance",
          "why": "The first line already says what an operator needs.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "Several full messages of a kind are let through in each window before the rest are held back.",
          "source": "plan.md § Options that do not fit"
        },
        {
          "id": "count-only",
          "name": "Count the repeats and write none of them",
          "why": "A second sender could not be traced, even with DEBUG on.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "A held-back warning leaves no line at all, at any level.",
          "source": "plan.md § Options that do not fit"
        },
        {
          "id": "no-setting",
          "name": "No setting",
          "why": "One window does not suit every application, and the other numbers of these classes are constructor parameters.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "The limit is fixed at its default window and always on.",
          "source": "plan.md § Options that do not fit"
        },
        {
          "id": "public-interface",
          "name": "A public interface that decides what is logged",
          "why": "It would be a permanent contract for what `0` and the application's own logging set-up already give.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "An application supplies its own rule for which warnings reach the log.",
          "source": "plan.md § Options that do not fit"
        },
        {
          "id": "periodic-scheduler",
          "name": "`PeriodicScheduler` as the timer",
          "why": "It repeats, is keyed by a peer and keeps its thread until shutdown.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "Reuse the timer the module already has for its keepalive, probe and retransmit.",
          "source": "plan.md § Options that do not fit"
        },
        {
          "id": "jdk-delayed-task",
          "name": "`CompletableFuture.delayedExecutor` as the timer",
          "summary": "The JDK's own delayed task writes the count, so the module needs no timer class of its own.",
          "why": "Its thread stays for the life of the JVM.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "source": "plan.md § Options that do not fit"
        }
      ]
    },
    {
      "id": "server-drop-sites",
      "group": "Code",
      "name": "The server's drop sites",
      "system": "webtools-udp",
      "where": "HandshakeCoordinator.kt",
      "gap": {
        "kind": "risk",
        "summary": "Seven server branches log one WARN per datagram they turn away. Four of them need no registration: a malformed `0x90`, a reserved tag, an unframed datagram and a malformed `Iam`, so anyone who can reach the port can flood the log. The other three, a malformed `0x81` and a non-zero channel byte on the unreliable and reliable paths, take a registered origin.",
        "detail": "The malformed `Iam` is refused with a reply rather than silently dropped. The issue does not name it; the interview brought it into scope. Its warning names one of three fixed defects and never the received line. All seven are written on the server's listener thread.",
        "evidence": [
          "`HandshakeCoordinator.kt:206`, `:243`, `:284`, `:317` — malformed `0x90`, reserved tag, unframed datagram, malformed `Iam`: logged for any sender",
          "`HandshakeCoordinator.kt:190`, `:226`, `:418` — malformed `0x81`, and the channel-byte drops: logged for a registered origin"
        ],
        "source": "research/README.md § Codebase facts"
      },
      "asBuilt": {
        "state": "as-planned",
        "summary": null,
        "statements": [
          {
            "text": "The server builds one limit and hands it to `HandshakeCoordinator`, which writes its seven drop warnings through it; the drops and replies did not change.",
            "state": "as-planned"
          },
          {
            "text": "Each `HandshakeDefect` became a kind of its own, and a test counts the three apart.",
            "state": "as-planned"
          },
          {
            "text": "The full line kept its fixed text at both levels, and the count line quotes only the defect's fixed words; a test finds neither the name nor the credential in any line.",
            "state": "as-planned"
          },
          {
            "text": "Every malformed handshake still drew its `REFUSED malformed` reply: nine sent, nine answered in the test, held back in the log or not.",
            "state": "as-planned"
          }
        ]
      },
      "verdict": {
        "kind": "build",
        "statements": [
          {
            "text": "The server's seven drop warnings go through one limit per server.",
            "ref": "plan.md#handshakecoordinatorkt",
            "excerpt": {
              "ref": "plan.md#handshakecoordinatorkt",
              "heading": "`HandshakeCoordinator.kt`",
              "paragraph": "Add the last constructor parameter, after `reliableMaxMessageBytes`:",
              "hash": "c55e7f9868fa"
            }
          },
          {
            "text": "Each of the three defects of a malformed handshake is counted by itself.",
            "ref": "plan.md#handshakeprotocolkt",
            "excerpt": {
              "ref": "plan.md#handshakeprotocolkt",
              "heading": "`HandshakeProtocol.kt`",
              "paragraph": "Replace `HandshakeDefect` and its KDoc (from `:134` to `:148`) with this. Nothing else in the file changes.",
              "hash": "64c2fe834dc2"
            }
          },
          {
            "text": "No line or count about a malformed handshake carries the received line, its tokens, the name or the credential.",
            "ref": "plan.md#requirements",
            "excerpt": {
              "ref": "plan.md#requirements",
              "heading": "Requirements",
              "paragraph": "The limit covers 20 warning lines: · the dropped-datagram warnings of the server, the client and the reliable channel; · the three defects of a malformed handshake; · \"may have been truncated\" in all three receivers; · the two warnings the server writes when the application's `admit` throws. · The first warning of a kind keeps today's level (WARN), logger, text and details. · Each further one inside the window is written at DEBUG, with today's text and details, and is counted. · When the window ends, one WARN from the same logger gives the count, whether or not another datagram arrives. It is …",
              "hash": "c05e7defaf69"
            }
          },
          {
            "text": "Every refusal is still sent.",
            "ref": "plan.md#requirements",
            "excerpt": {
              "ref": "plan.md#requirements",
              "heading": "Requirements",
              "paragraph": "The limit covers 20 warning lines: · the dropped-datagram warnings of the server, the client and the reliable channel; · the three defects of a malformed handshake; · \"may have been truncated\" in all three receivers; · the two warnings the server writes when the application's `admit` throws. · The first warning of a kind keeps today's level (WARN), logger, text and details. · Each further one inside the window is written at DEBUG, with today's text and details, and is counted. · When the window ends, one WARN from the same logger gives the count, whether or not another datagram arrives. It is …",
              "hash": "c05e7defaf69"
            }
          }
        ],
        "defense": "One limit is built with the server and handed to its coordinator, so all of a server's drops of one kind share one window. The parameter has no default, so a forgotten argument does not compile. Only how a line is written changes: the server drops and replies as before.",
        "steps": [
          {
            "id": "S2.1",
            "what": "Hand the server's limit to `HandshakeCoordinator` as its last parameter, and write its seven drop warnings through it.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/MultiConnectionUDPServer.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/HandshakeCoordinator.kt"
            ],
            "check": "`HandshakeCoordinatorRepeatedWarningTest`: each warning sent three times gives one WARN, two DEBUG lines and a count of 2",
            "link": "plan.md#handshakecoordinatorkt"
          },
          {
            "id": "S2.1 (KDoc)",
            "what": "Say in the KDoc of the internal classes what the limit covers, and that no line at either level quotes a malformed handshake.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/HandshakeCoordinator.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/ReliableChannelEngine.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/CommonChannel.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/MultiConnectionUDPClient.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/ReliableWireFormat.kt"
            ],
            "check": "the documentation build passes",
            "link": "plan.md#kdoc-of-the-internal-classes-stage-s2"
          }
        ],
        "tests": [
          "component — `HandshakeCoordinatorRepeatedWarningTest` (new): each kind counted, the three defects apart, no name or credential in any line, every refusal sent",
          "integration — `MultiConnectionUDPServerRepeatedWarningTest` (new): reserved tags on a live server, their count written by `stop()`",
          "nonfunctional — `MultiConnectionUDPServerRepeatedWarningNonFunctionalTest` (new): 200 senders give one full WARN and counts for the rest"
        ],
        "risks": [
          "All of a server's clients share one count per kind, so at WARN only the sender of the first warning is named"
        ],
        "source": "plan.md § HandshakeCoordinator.kt, § How it attaches and § Test plan",
        "link": "plan.md#handshakecoordinatorkt"
      },
      "options": [
        {
          "id": "fixed-kinds",
          "name": "A fixed list of kinds, one for each warning and each handshake defect",
          "why": "Memory cannot grow with input, and no key comes from a datagram.",
          "verdict": "accepted",
          "link": "plan.md#the-system",
          "summary": "A sealed list of kinds, each with fixed words for its count line. The three handshake defects are kinds too.",
          "source": "plan.md § The system"
        },
        {
          "id": "template-key",
          "name": "The message template as the key",
          "why": "The three handshake defects share one template, and a built message could add keys without bound.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "Count by the text of the log pattern, with no list of kinds to keep.",
          "source": "plan.md § Options that do not fit"
        },
        {
          "id": "per-sender",
          "name": "Counts per sender",
          "why": "A sender controls the key.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "A window and a count for each source address.",
          "source": "plan.md § Options that do not fit"
        }
      ]
    },
    {
      "id": "client-drop-sites",
      "group": "Code",
      "name": "The client's drop sites",
      "system": "webtools-udp",
      "where": "MultiConnectionUDPClient.kt",
      "gap": {
        "kind": "risk",
        "summary": "Five branches of the client's receive loop log one WARN per dropped datagram. They are a malformed `0x81`, a malformed `0x90`, a non-zero channel byte on the unreliable and reliable paths, and an unframed datagram. The client checks the source first (#39), so only datagrams from the server's address reach them, but a misbehaving server, or a sender forging its address, still floods the log.",
        "detail": "Two client drops log at DEBUG, not WARN: a reserved tag, which the issue lists among the WARN drops, and a datagram from any other source.",
        "evidence": [
          "`MultiConnectionUDPClient.kt:587`, `:601`, `:609`, `:629`, `:653` — the five WARN drops",
          "`MultiConnectionUDPClient.kt:575-578` — the source check ahead of them, a drop at DEBUG",
          "`MultiConnectionUDPClient.kt:651` — the reserved-tag drop, at DEBUG"
        ],
        "source": "research/README.md § Codebase facts"
      },
      "asBuilt": {
        "state": "as-planned",
        "statements": [
          {
            "text": "Each client got one limit, a required last parameter of its internal constructor, and its five drop warnings are written through it.",
            "state": "as-planned"
          },
          {
            "text": "The client's drop of a reserved tag stayed at DEBUG, with no WARN and no count.",
            "state": "as-planned"
          }
        ]
      },
      "verdict": {
        "kind": "build",
        "statements": [
          {
            "text": "The client's five drop warnings go through one limit per client.",
            "ref": "plan.md#multiconnectionudpclientkt",
            "excerpt": {
              "ref": "plan.md#multiconnectionudpclientkt",
              "heading": "`MultiConnectionUDPClient.kt`",
              "paragraph": "Stage S2.",
              "hash": "cb085c43907e"
            }
          },
          {
            "text": "The client's drop of a reserved tag stays at DEBUG.",
            "ref": "plan.md#requirements",
            "excerpt": {
              "ref": "plan.md#requirements",
              "heading": "Requirements",
              "paragraph": "The limit covers 20 warning lines: · the dropped-datagram warnings of the server, the client and the reliable channel; · the three defects of a malformed handshake; · \"may have been truncated\" in all three receivers; · the two warnings the server writes when the application's `admit` throws. · The first warning of a kind keeps today's level (WARN), logger, text and details. · Each further one inside the window is written at DEBUG, with today's text and details, and is counted. · When the window ends, one WARN from the same logger gives the count, whether or not another datagram arrives. It is …",
              "hash": "c05e7defaf69"
            }
          }
        ],
        "defense": "The client gets the same limit as the server, one object for each client, so both sides behave alike in the log. Its internal constructor takes the limit as a required last parameter, which lets a test pass one with a timer it drives itself.",
        "steps": [
          {
            "id": "S2.2",
            "what": "Give the client its own limit through the internal constructor, and write its five drop warnings through it.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/MultiConnectionUDPClient.kt"
            ],
            "check": "`MultiConnectionUDPClientRepeatedWarningTest`: each drop sent twice gives one WARN and one DEBUG line, and `stop()` writes a count of 1",
            "link": "plan.md#multiconnectionudpclientkt"
          }
        ],
        "tests": [
          "component — `MultiConnectionUDPClientRepeatedWarningTest` (new): every drop counted, the reserved tag at DEBUG with no WARN and no count",
          "gating — `MultiConnectionUDPClientConstructorGatingTest` (edited): the internal constructor's signature ends in the limit",
          "nonfunctional — `MultiConnectionUDPClientNonFunctionalTest` (edited): the two flood tests"
        ],
        "risks": [
          "When `stop()` runs on the client's own dispatch thread, the count is written before that thread is interrupted; the close step's place in the order is what ensures it"
        ],
        "source": "plan.md § MultiConnectionUDPClient.kt, § Closing and § Test plan",
        "link": "plan.md#multiconnectionudpclientkt"
      },
      "options": [
        {
          "id": "limit-the-warnings",
          "name": "Limit the five warnings and leave the reserved tag at DEBUG",
          "why": "It covers every drop the client writes at WARN and changes no level.",
          "verdict": "accepted",
          "link": "plan.md#multiconnectionudpclientkt",
          "summary": "The five drops the client writes at WARN go through its limit; nothing changes level.",
          "source": "plan.md § MultiConnectionUDPClient.kt"
        },
        {
          "id": "raise-reserved-tag",
          "name": "Raise the reserved-tag drop to WARN and limit it",
          "why": "It is at DEBUG today, as both reference documents say, so it needs no limit.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "Bring the client's reserved-tag drop to the server's level, then limit it with the others.",
          "source": "plan.md § Options that do not fit"
        }
      ]
    },
    {
      "id": "engine-drop-sites",
      "group": "Code",
      "name": "The reliable engine's drop sites",
      "system": "webtools-udp",
      "where": "ReliableChannelEngine.kt",
      "gap": {
        "kind": "risk",
        "summary": "The reliable channel's engine logs its own WARN for every malformed `0xA0` and `0xA1`. Server and client both feed it, so its warnings repeat per datagram on both sides, outside the two receive paths the issue names. Each connection has an engine of its own.",
        "detail": "A third WARN covers a datagram of any other type. Neither side passes it one: both call the engine only for `0xA0` and `0xA1`.",
        "evidence": [
          "`ReliableChannelEngine.kt:108`, `:124` — malformed `0xA0` and `0xA1`",
          "`ReliableChannelEngine.kt:132` — any other datagram"
        ],
        "source": "research/README.md § Codebase facts"
      },
      "asBuilt": {
        "state": "as-planned",
        "statements": [
          {
            "text": "The engine takes the limit as its second parameter, and its three warnings go through the one its server or client passes in.",
            "state": "as-planned"
          },
          {
            "text": "The server's coordinator passes the same limit to every connection's engine. In the tests, two engines on one limit gave one WARN between them, and so did the engines of two clients registered with one coordinator.",
            "state": "as-planned"
          }
        ]
      },
      "verdict": {
        "kind": "build",
        "statements": [
          {
            "text": "The reliable engine's three warnings go through the limit of the server or client that owns the engine.",
            "ref": "plan.md#reliablechannelenginekt",
            "excerpt": {
              "ref": "plan.md#reliablechannelenginekt",
              "heading": "`ReliableChannelEngine.kt`",
              "paragraph": "Add the second constructor parameter, between `sendRaw` and `windowSize`:",
              "hash": "56a2c7a5e1c7"
            }
          },
          {
            "text": "All of a server's connections share one count per kind.",
            "ref": "plan.md#requirements",
            "excerpt": {
              "ref": "plan.md#requirements",
              "heading": "Requirements",
              "paragraph": "The limit covers 20 warning lines: · the dropped-datagram warnings of the server, the client and the reliable channel; · the three defects of a malformed handshake; · \"may have been truncated\" in all three receivers; · the two warnings the server writes when the application's `admit` throws. · The first warning of a kind keeps today's level (WARN), logger, text and details. · Each further one inside the window is written at DEBUG, with today's text and details, and is counted. · When the window ends, one WARN from the same logger gives the count, whether or not another datagram arrives. It is …",
              "hash": "c05e7defaf69"
            }
          }
        ],
        "defense": "The engine only writes the warnings; whoever owns it decides the window and closes the limit. Locks are always taken in one order, the engine's, then the limit's, then the timer's, so a warning written under the engine's lock cannot deadlock.",
        "steps": [
          {
            "id": "S2.1–S2.2",
            "what": "Add the limit as the engine's second parameter, pass the owner's from the server's coordinator and from the client, and write the engine's three warnings through it.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/ReliableChannelEngine.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/HandshakeCoordinator.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/MultiConnectionUDPClient.kt"
            ],
            "check": "`ReliableChannelEngineRepeatedWarningTest`: two engines on one limit give one WARN between them",
            "link": "plan.md#reliablechannelenginekt"
          }
        ],
        "tests": [
          "component — `ReliableChannelEngineRepeatedWarningTest` (new): the three warnings, and two engines sharing one limit"
        ],
        "risks": [
          "The engine now also depends on the limit, which uses slf4j, a JVM lock and a thread; moving it to common code (#50) has to cover that too"
        ],
        "source": "plan.md § ReliableChannelEngine.kt and § How it attaches; consequences.md § 5",
        "link": "plan.md#reliablechannelenginekt"
      },
      "options": [
        {
          "id": "owners-limit",
          "name": "The owner's limit, shared by its engines",
          "why": "The number of connections does not multiply the lines.",
          "verdict": "accepted",
          "link": "plan.md#how-it-attaches",
          "summary": "The server or client passes its own limit to every engine it creates.",
          "source": "plan.md § How it attaches"
        },
        {
          "id": "limit-per-engine",
          "name": "A limit for each reliable engine",
          "why": "Every connection would write its own full line and its own counts.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "Each engine builds and closes a limit of its own.",
          "source": "plan.md § Options that do not fit"
        }
      ]
    },
    {
      "id": "other-repeatable-warnings",
      "group": "Code",
      "name": "The other warnings a sender can repeat",
      "system": "webtools-udp",
      "where": "CommonChannel.kt, MultiConnectionUDPServer.kt, UDPSendReceiveServer.kt",
      "gap": {
        "kind": "risk",
        "summary": "Five more WARN lines can be repeated as often as a sender likes, although they report no malformed input. Three say that a datagram filled a lowered receive buffer and may have been truncated, one in each receiver. The other two follow a handshake for which the application's `admit` threw: one names the handshake, the other is the receive loop's general line for whatever failed while a datagram was handled.",
        "detail": "The truncation warnings appear only when the application lowers the receive buffer below the default, and the datagram is then handled as usual. The client writes its own before it checks the source, so a datagram from any address can cause it. The issue names neither group; the interview brought both into scope.",
        "evidence": [
          "`CommonChannel.kt:66`, `MultiConnectionUDPClient.kt:557`, `UDPSendReceiveServer.kt:129` — a datagram that filled a lowered buffer",
          "`HandshakeCoordinator.kt:364`, `MultiConnectionUDPServer.kt:353` — a handshake whose `admit` threw"
        ],
        "source": "research/README.md § Codebase facts"
      },
      "asBuilt": {
        "state": "as-planned",
        "statements": [
          {
            "text": "The truncation warning goes through the limit in the server, the client and `UDPSendReceiveServer`, which has a limit of its own; a truncated datagram is still delivered. On a live server, two oversized datagrams gave one WARN and a count of 1.",
            "state": "as-planned"
          },
          {
            "text": "Both warnings after a throwing `admit` go through the server's limit, each counted on its own logger. A test finds the credential in none of the coordinator's lines about it.",
            "state": "as-planned"
          },
          {
            "text": "The warnings of a throwing message handler were left as they were, written in full every time.",
            "state": "as-planned"
          }
        ]
      },
      "verdict": {
        "kind": "build",
        "statements": [
          {
            "text": "The warning for a truncated datagram goes through the limit in all three receivers.",
            "ref": "plan.md#requirements",
            "excerpt": {
              "ref": "plan.md#requirements",
              "heading": "Requirements",
              "paragraph": "The limit covers 20 warning lines: · the dropped-datagram warnings of the server, the client and the reliable channel; · the three defects of a malformed handshake; · \"may have been truncated\" in all three receivers; · the two warnings the server writes when the application's `admit` throws. · The first warning of a kind keeps today's level (WARN), logger, text and details. · Each further one inside the window is written at DEBUG, with today's text and details, and is counted. · When the window ends, one WARN from the same logger gives the count, whether or not another datagram arrives. It is …",
              "hash": "c05e7defaf69"
            }
          },
          {
            "text": "The two warnings that follow a throwing `admit` go through the server's limit.",
            "ref": "plan.md#requirements",
            "excerpt": {
              "ref": "plan.md#requirements",
              "heading": "Requirements",
              "paragraph": "The limit covers 20 warning lines: · the dropped-datagram warnings of the server, the client and the reliable channel; · the three defects of a malformed handshake; · \"may have been truncated\" in all three receivers; · the two warnings the server writes when the application's `admit` throws. · The first warning of a kind keeps today's level (WARN), logger, text and details. · Each further one inside the window is written at DEBUG, with today's text and details, and is counted. · When the window ends, one WARN from the same logger gives the count, whether or not another datagram arrives. It is …",
              "hash": "c05e7defaf69"
            }
          },
          {
            "text": "The warnings of a throwing message handler stay as they are.",
            "ref": "plan.md#non-goals",
            "excerpt": {
              "ref": "plan.md#non-goals",
              "heading": "Non-goals",
              "paragraph": "The warnings for a throwing application handler: `HandshakeCoordinator.kt:433`, `:437`, `:486`; `MultiConnectionUDPClient.kt:468`; `UDPSendReceiveServer.kt:145`. · The client's warning for a failed receive (`MultiConnectionUDPClient.kt:662`). It reports the socket, not a datagram. · Every other WARN that File-by-file changes does not list. · INFO and ERROR lines. A sender can also repeat some INFO lines (#130). · Counts per sender, or a sender's address in the count line. · Limiting the server's handshake replies (#57). · The move to kotlin-logging (#106). · The unsynchronised log list of …",
              "hash": "76571d11e4af"
            }
          }
        ],
        "defense": "A sender sets the pace of these five as much as that of the drops, so the same limit takes them. The receive loop's line reports any failure while a datagram was handled, so its count names that and not `admit`. A truncated datagram is still delivered, which is why the count line never says \"dropped\".",
        "steps": [
          {
            "id": "S2.1",
            "what": "Write the server's truncation warning and its two warnings after a throwing `admit` through the server's limit.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/CommonChannel.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/HandshakeCoordinator.kt",
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/MultiConnectionUDPServer.kt"
            ],
            "check": "`CommonChannelTest` and `MultiConnectionUDPServerRepeatedWarningTest` read the counts",
            "link": "plan.md#commonchannelkt"
          },
          {
            "id": "S2.2",
            "what": "Write the client's truncation warning through its limit.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/MultiConnectionUDPClient.kt"
            ],
            "check": "`MultiConnectionUDPClientTest`: two truncated datagrams give one WARN and a count of 1",
            "link": "plan.md#multiconnectionudpclientkt"
          },
          {
            "id": "S2.3",
            "what": "Give `UDPSendReceiveServer` a limit of its own for its one truncation warning.",
            "files": [
              "webtools-udp/src/main/kotlin/com/spartanlabs/webtools/udp/UDPSendReceiveServer.kt"
            ],
            "check": "`UDPSendReceiveServerTest`: `stopListening()` writes the count",
            "link": "plan.md#udpsendreceiveserverkt"
          }
        ],
        "tests": [
          "integration — `CommonChannelTest`, `MultiConnectionUDPClientTest` and `UDPSendReceiveServerTest` (edited): a truncation test each; `MultiConnectionUDPServerRepeatedWarningTest` (new): a throwing `admit` counted on both loggers",
          "component — `HandshakeCoordinatorRepeatedWarningTest` (new): the coordinator's own `admit` warning"
        ],
        "risks": [
          "A different exception from `admit` inside the window shows only in the count at WARN; its stack trace is at DEBUG"
        ],
        "source": "plan.md § File-by-file changes, § Non-goals and § Test plan",
        "link": "plan.md#commonchannelkt"
      },
      "options": [
        {
          "id": "all-repeatable",
          "name": "Limit these five as well as the drops",
          "why": "They fill the log at the sender's pace in the same way.",
          "verdict": "accepted",
          "link": "plan.md#requirements",
          "summary": "The three truncation warnings and the two that follow a throwing `admit` take the same limit as the drops.",
          "source": "plan.md § Requirements"
        },
        {
          "id": "drops-only",
          "name": "Limit only the dropped-datagram warnings",
          "why": "A sender can repeat the truncation warnings, and those of a throwing `admit`, just as easily.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "Leave these five at one WARN per datagram.",
          "source": "plan.md § Options that do not fit"
        },
        {
          "id": "handlers-too",
          "name": "Limit the warnings of a throwing message handler too",
          "why": "They report the application's own fault, and each can carry another exception, which the limit would hold back.",
          "verdict": "declined",
          "link": "plan.md#options-that-do-not-fit",
          "summary": "Also hold back the repeats of the warnings written when the application's message handler throws.",
          "source": "plan.md § Options that do not fit"
        }
      ]
    },
    {
      "id": "flood-tests",
      "group": "Tests",
      "name": "Flood tests of the drop warnings",
      "system": "webtools-udp",
      "where": "webtools-udp/src/test",
      "gap": {
        "kind": "missing",
        "summary": "No test shows a drop warning being held back. Two nonfunctional tests assert the opposite for the client's channel-byte drops: a flood must produce exactly one WARN for every dropped frame. The manual acceptance check asks the same of the server's log, so an operator can see how often a peer sends such frames. All three stop holding once the warnings are bounded.",
        "evidence": [
          "`MultiConnectionUDPClientNonFunctionalTest.kt:303-307` — one WARN for every `0x90` on a non-zero channel in a flood",
          "`MultiConnectionUDPClientNonFunctionalTest.kt:356-360`, `:379-383` — the same for the reliable frames, before and after an engine exists",
          "`MultiConnectionUDPServerUatTest.kt:226-229` — the manual check: exactly one WARN per such frame"
        ],
        "source": "research/README.md § Known gaps"
      },
      "asBuilt": {
        "state": "amended",
        "summary": null,
        "statements": [
          {
            "text": "Both client flood tests of 10,000 frames run on a real limit with the 10-second window. Each found exactly one full warning, and counts that add up to every other dropped frame.",
            "state": "as-planned"
          },
          {
            "text": "The 19 tests of `RepeatedWarningLimitTest` drive the limit with a hand-driven clock and timer: the window, the count, a repeat that comes before a late count, a clock that overflows, a timer that fails, a log target that throws, a window of `0` and `close()`.",
            "state": "amended",
            "ref": "final-implementation.md#d4-more-tests-than-the-plan-lists",
            "excerpt": {
              "ref": "final-implementation.md#d4-more-tests-than-the-plan-lists",
              "heading": "D4. More tests than the plan lists",
              "paragraph": "*Plan: Test plan. Based on: known gaps of the research, which say that the edges between the limit and its timer need tests.*",
              "hash": "28d0be239577"
            }
          },
          {
            "text": "Six tests run the limit on a live server with its real timer, one of them with a 500 ms window whose count came with no stop, and one for the truncation warning. A flood from 200 sockets gave one full warning and counts that add up to 199.",
            "state": "amended",
            "ref": "final-implementation.md#d4-more-tests-than-the-plan-lists",
            "excerpt": {
              "ref": "final-implementation.md#d4-more-tests-than-the-plan-lists",
              "heading": "D4. More tests than the plan lists",
              "paragraph": "*Plan: Test plan. Based on: known gaps of the research, which say that the edges between the limit and its timer need tests.*",
              "hash": "28d0be239577"
            }
          },
          {
            "text": "Step 4 of the manual acceptance check now reads the number of frames from the count line. The check is run by hand, and was not run during implementation.",
            "state": "as-planned"
          }
        ],
        "changes": [
          {
            "what": "More tests than the plan lists: 13 new test classes in place of 11, and more cases in the planned ones.",
            "why": "They prove behaviour the plan left unproven: late and failed timers, a blocked or throwing log target, closing while callers are still calling, the limit shared by two clients' engines, and the server's truncation warning.",
            "when": "Quality Review 1's fixes",
            "ref": "final-implementation.md#d4-more-tests-than-the-plan-lists"
          },
          {
            "what": "The client's test of a rejected window claims the rejection alone, not that no port was bound.",
            "why": "A second rejected value shows that the first bound nothing only where the port is fixed, as the server's common port and the listen port of `UDPSendReceiveServer` are. The client's port is ephemeral.",
            "when": "Quality Review 1's fixes",
            "ref": "final-implementation.md#d5-the-clients-test-of-a-rejected-window-claims-the-rejection-alone"
          },
          {
            "what": "A new test covers a timer task that throws, and the test of the timer's one thread checks that every task ran on that same thread.",
            "why": "No test covered a throwing task, and the thread test seldom failed with the order in the plan's code. It now fails every time with that order.",
            "when": "Quality Review 2's fixes",
            "ref": "final-implementation.md#d4-more-tests-than-the-plan-lists"
          }
        ]
      },
      "verdict": {
        "kind": "build",
        "statements": [
          {
            "text": "The two flood tests expect one full warning, and counts that add up to every other dropped frame.",
            "ref": "plan.md#nonfunctional",
            "excerpt": {
              "ref": "plan.md#nonfunctional",
              "heading": "nonfunctional",
              "paragraph": "`nonfunctional/webtools/udp/RepeatedWarningLimitNonFunctionalTest.kt` (new, S1)",
              "hash": "65f4755ecb3c"
            }
          },
          {
            "text": "New tests drive the limit with a hand-driven clock.",
            "ref": "plan.md#component",
            "excerpt": {
              "ref": "plan.md#component",
              "heading": "component",
              "paragraph": "`component/webtools/udp/RepeatedWarningLimitTest.kt` (new, S1). Fake schedule, a hand-driven clock, `captureLogsOf` at DEBUG.",
              "hash": "ff9d1354223e"
            }
          },
          {
            "text": "New tests run the limit on live servers with its real timer.",
            "ref": "plan.md#integration",
            "excerpt": {
              "ref": "plan.md#integration",
              "heading": "integration",
              "paragraph": "`OneShotSchedulerTest`:",
              "hash": "da6ba88edcba"
            }
          },
          {
            "text": "The manual acceptance check reads the number of frames from the count line.",
            "ref": "plan.md#uat-stage-s2",
            "excerpt": {
              "ref": "plan.md#uat-stage-s2",
              "heading": "uat (stage S2)",
              "paragraph": "`uat/webtools/udp/MultiConnectionUDPServerUatTest.kt:226-232`, step 4. Replace PASS (e) and FAIL (e) with:",
              "hash": "694dd04fd7d5"
            }
          }
        ],
        "defense": "The full warnings and the counts have to add up to every datagram dropped, which holds whenever a window happens to end, so the flood tests do not depend on timing. A test that reads another thread's lines uses a new thread-safe log collector, and the existing tests that build these classes directly take a limit that is switched off.",
        "steps": [
          {
            "id": "S1.4",
            "what": "Add the test support: a hand-driven timer, a limit that is switched off, and a thread-safe log collector.",
            "files": [
              "webtools-udp/src/test/kotlin/com/spartanlabs/testing/support/webtools/udp/FakeOneShotSchedule.kt",
              "webtools-udp/src/test/kotlin/com/spartanlabs/testing/support/webtools/udp/LogCollector.kt"
            ],
            "check": "the new tests of the limit use them",
            "link": "plan.md#support-supportwebtoolsudp-stage-s1"
          },
          {
            "id": "S2.4",
            "what": "Change the two flood tests to expect one full WARN and counts for the rest, reword the manual check's step 4, and pass the new argument in the 48 constructions of the existing tests.",
            "files": [
              "webtools-udp/src/test/kotlin/com/spartanlabs/testing/nonfunctional/webtools/udp/MultiConnectionUDPClientNonFunctionalTest.kt",
              "webtools-udp/src/test/kotlin/com/spartanlabs/testing/uat/webtools/udp/MultiConnectionUDPServerUatTest.kt"
            ],
            "check": "the full WARNs and the counts equal the frames dropped",
            "link": "plan.md#nonfunctional"
          },
          {
            "id": "S1.5, S2.5, S3.3",
            "what": "Add the tests of the limit, of its wiring on both sides and of the parameter: 11 new classes.",
            "files": [
              "webtools-udp/src/test/kotlin/com/spartanlabs/testing/"
            ],
            "check": "the module's gating, component, deterministic, integration, e2e and nonfunctional sets pass",
            "link": "plan.md#test-plan"
          },
          {
            "id": "S5.1",
            "what": "Run the module's six automated test sets.",
            "files": [],
            "check": "every set passes; no other module's tests are run",
            "link": "plan.md#commands-stage-s5"
          }
        ],
        "tests": [
          "nonfunctional — `MultiConnectionUDPClientNonFunctionalTest` (edited): both flood tests on a real limit",
          "uat — `MultiConnectionUDPServerUatTest` (edited): step 4 reads the number of frames from the count line, run by hand"
        ],
        "risks": [
          "The flood tests assume that loopback delivers every datagram, as the existing ones do; if it does not, the counts fall short",
          "No automated test covers a flood on a real network; the manual check covers a handful of dropped frames on real machines"
        ],
        "source": "plan.md § Test plan and § Assumptions; consequences.md § 6",
        "link": "plan.md#test-plan"
      },
      "options": [
        {
          "id": "real-limit",
          "name": "Flood tests on a real limit",
          "why": "They then show that a flood is held back and that no datagram goes uncounted.",
          "verdict": "accepted",
          "link": "plan.md#nonfunctional",
          "summary": "Both flood tests run with the default window and the real timer, and compare the full lines and the counts with the frames sent.",
          "source": "plan.md § nonfunctional"
        },
        {
          "id": "limit-off",
          "name": "Flood tests with the limit off",
          "why": "They would pass almost unchanged and show nothing of the limit.",
          "verdict": "declined",
          "link": "plan.md#nonfunctional",
          "summary": "Both flood tests run with a limit that writes every warning in full, as the other existing tests do.",
          "source": "plan.md § nonfunctional"
        }
      ]
    },
    {
      "id": "drop-logging-docs",
      "group": "Documents",
      "name": "Protocol, architecture and changelog",
      "system": "webtools-udp",
      "where": "docs/, CHANGELOG.md",
      "gap": {
        "kind": "missing",
        "summary": "The protocol document's table of malformed input gives a plain WARN for each of these drops, and the architecture document's dispatch chart does the same. Neither says how often the line appears, and the changelog has no entry for this change yet.",
        "evidence": [
          "`docs/webtools-udp-protocol.md:396-414` — the malformed-input table, server and client",
          "`docs/webtools-udp-architecture.md:113-127` — the server's dispatch chart, \"WARN, drop\" on each branch"
        ],
        "source": "research/README.md § The work"
      },
      "asBuilt": {
        "state": "amended",
        "summary": null,
        "statements": [
          {
            "text": "The protocol document has one paragraph under its table of malformed input. It says how often a WARN is written, and that this is the library's own logging and not part of the wire contract.",
            "state": "as-planned"
          },
          {
            "text": "The architecture document has the limit's components, its threads in an inventory that grew from 11 to 13, its place in both shutdown orders, its lock order, and `UDPSendReceiveServer`'s own limit.",
            "state": "as-planned"
          },
          {
            "text": "The README has a section on repeated warnings, linked from the two places that mention a WARN. It says what each class limits and shows the constructor that takes the window.",
            "state": "amended",
            "ref": "final-implementation.md#d6-the-texts-describe-a-constructor-that-takes-the-window-not-an-optional-parameter",
            "excerpt": {
              "ref": "final-implementation.md#d6-the-texts-describe-a-constructor-that-takes-the-window-not-an-optional-parameter",
              "heading": "D6. The texts describe a constructor that takes the window, not an optional parameter",
              "paragraph": "*Plan: KDoc of the public classes, `README.md` and `CHANGELOG.md`. Based on: the constructor parameter.*",
              "hash": "56925c1524a9"
            }
          },
          {
            "text": "The CHANGELOG's `webtools-udp 2.1.0` section has the new constructors under Added, and the smaller number of WARN lines under Changed.",
            "state": "amended",
            "ref": "final-implementation.md#d6-the-texts-describe-a-constructor-that-takes-the-window-not-an-optional-parameter",
            "excerpt": {
              "ref": "final-implementation.md#d6-the-texts-describe-a-constructor-that-takes-the-window-not-an-optional-parameter",
              "heading": "D6. The texts describe a constructor that takes the window, not an optional parameter",
              "paragraph": "*Plan: KDoc of the public classes, `README.md` and `CHANGELOG.md`. Based on: the constructor parameter.*",
              "hash": "56925c1524a9"
            }
          }
        ],
        "changes": [
          {
            "what": "The texts describe one constructor that takes the window, not an optional parameter with a default.",
            "why": "No constructor has that default: one form requires the window, and the others use 10 seconds.",
            "when": "The Document step",
            "ref": "final-implementation.md#d6-the-texts-describe-a-constructor-that-takes-the-window-not-an-optional-parameter"
          },
          {
            "what": "Why the module's repeating timer does not serve here, and why senders are not kept apart, stands in the architecture document and not in the code's documentation.",
            "why": "The documentation of a declaration states what it does.",
            "when": "The Document step",
            "ref": "final-implementation.md#d7-two-reasons-stand-in-the-architecture-document-not-in-the-kdoc"
          },
          {
            "what": "Every line reference that moved in the protocol and architecture documents is updated, where the plan names three.",
            "why": "The change moves other lines that these documents cite.",
            "when": "The Document step",
            "ref": "final-implementation.md#d9-every-line-reference-that-moved-is-updated"
          }
        ]
      },
      "verdict": {
        "kind": "build",
        "statements": [
          {
            "text": "One paragraph under the protocol document's table of malformed input says how often a WARN is written.",
            "ref": "plan.md#docswebtools-udp-protocolmd-stage-s4",
            "excerpt": {
              "ref": "plan.md#docswebtools-udp-protocolmd-stage-s4",
              "heading": "`docs/webtools-udp-protocol.md` (stage S4)",
              "paragraph": "In §8, add below the table, before \"Which drop wins\", one paragraph for every row. A note in each row would repeat one rule. How often a WARN is written. A server or client writes the first warning of a kind in full. Further ones of that kind inside its window (`repeatedWarningWindowMillis`, 10 seconds by default; `0` writes every one) are written at DEBUG, and one WARN then gives their count. After a window in which nothing was held back, the next one is written in full again. This applies wherever this document says a datagram is logged at WARN, the truncation warning included. It is the …",
              "hash": "be376c1ff03d"
            }
          },
          {
            "text": "The architecture document gains the limit, its threads and its place in the shutdown order.",
            "ref": "plan.md#docswebtools-udp-architecturemd-stage-s4",
            "excerpt": {
              "ref": "plan.md#docswebtools-udp-architecturemd-stage-s4",
              "heading": "`docs/webtools-udp-architecture.md` (stage S4)",
              "paragraph": "§2, component map. Add three rows:",
              "hash": "81a833949362"
            }
          },
          {
            "text": "The README gains a section on repeated warnings.",
            "ref": "plan.md#readmemd-stage-s4",
            "excerpt": {
              "ref": "plan.md#readmemd-stage-s4",
              "heading": "`README.md` (stage S4)",
              "paragraph": "Receive-buffer paragraph (`:446-447`): \"the configured size is truncated and a WARN is logged\" becomes \"the configured size is truncated and a WARN is logged (see Repeated warnings)\". · `:617`: \"is dropped with a WARN and creates nothing.)\" becomes \"is dropped with a WARN, subject to Repeated warnings, and creates nothing.)\" · Add this subsection before `### Connection liveness`:",
              "hash": "d9a54da42377"
            }
          },
          {
            "text": "The CHANGELOG records the new parameter and the smaller number of WARN lines.",
            "ref": "plan.md#changelogmd-stage-s4",
            "excerpt": {
              "ref": "plan.md#changelogmd-stage-s4",
              "heading": "`CHANGELOG.md` (stage S4)",
              "paragraph": "Under `## [Unreleased]`, add an `### Added` section above the existing `### Changed`:",
              "hash": "512d98fd7ed2"
            }
          }
        ],
        "defense": "The reference documents keep saying which datagrams draw a WARN; one paragraph adds how often it is written, and that this is the library's own logging and not part of the wire contract. The change is on by default, so the CHANGELOG records the smaller number of WARN lines beside the new parameter.",
        "steps": [
          {
            "id": "S4.1",
            "what": "Add the paragraph below the protocol document's table, before \"Which drop wins\".",
            "files": [
              "docs/webtools-udp-protocol.md"
            ],
            "check": "the source lines the table cites are set after the source edits",
            "link": "plan.md#docswebtools-udp-protocolmd-stage-s4"
          },
          {
            "id": "S4.2",
            "what": "Bring the architecture document up to date: the components, the thread inventory, the dispatch chart's note, both shutdown orders, the lock order and `UDPSendReceiveServer`'s own limit.",
            "files": [
              "docs/webtools-udp-architecture.md"
            ],
            "check": "13 threads in the inventory, at most 7 on the server and 6 on the client",
            "link": "plan.md#docswebtools-udp-architecturemd-stage-s4"
          },
          {
            "id": "S4.3",
            "what": "Add the README's section on repeated warnings, with the parameter's example, and link it from the two places that mention a WARN.",
            "files": [
              "README.md"
            ],
            "check": "both links open the new section",
            "link": "plan.md#readmemd-stage-s4"
          },
          {
            "id": "S4.4",
            "what": "Add the parameter under Added and the smaller number of WARN lines under Changed, in the CHANGELOG's unreleased section.",
            "files": [
              "CHANGELOG.md"
            ],
            "check": "the landing that sets the version moves both entries under it",
            "link": "plan.md#changelogmd-stage-s4"
          },
          {
            "id": "S5.2",
            "what": "Build the API reference.",
            "files": [],
            "check": "`./gradlew dokkaGeneratePublicationHtml` passes",
            "link": "plan.md#commands-stage-s5"
          }
        ],
        "tests": [],
        "risks": [
          "The two reference documents cite source lines that move with this change; each is set again after the source edits"
        ],
        "source": "plan.md § Documentation impact",
        "link": "plan.md#documentation-impact"
      },
      "options": [
        {
          "id": "one-paragraph",
          "name": "One paragraph under the table",
          "why": "It states the rule once for every row.",
          "verdict": "accepted",
          "link": "plan.md#docswebtools-udp-protocolmd-stage-s4",
          "summary": "A paragraph below the table of malformed input, for every place that says a datagram is logged at WARN.",
          "source": "plan.md § docs/webtools-udp-protocol.md"
        },
        {
          "id": "note-per-row",
          "name": "A note in each row of the table",
          "why": "It would repeat one rule in every row.",
          "verdict": "declined",
          "link": "plan.md#docswebtools-udp-protocolmd-stage-s4",
          "summary": "Each row of the table says for itself how often its WARN appears.",
          "source": "plan.md § docs/webtools-udp-protocol.md"
        }
      ]
    }
  ],
  "impact": {
    "basis": "plan",
    "summary": "An additive change to `webtools-udp`, on by default. A warning that incoming datagrams repeat is written in full once, then as at most one count per 10 seconds, with the repeats at DEBUG. The three public classes gain one optional constructor parameter for the window, and `0` brings back one WARN per datagram. Every earlier constructor form stays, and nothing changes on the wire.",
    "none": null,
    "release": {
      "bump": "feat",
      "note": "a feature change to `webtools-udp` alone: 2.0.1a to 2.1.0"
    },
    "downstream": [
      {
        "who": "Applications using `MultiConnectionUDPServer`, `MultiConnectionUDPClient` or `UDPSendReceiveServer`",
        "kind": "consumer",
        "system": "webtools-udp",
        "effect": "behaviour",
        "summary": "Fewer WARN lines with no code changed, and the details of a held-back warning only at DEBUG. One more daemon thread exists while a count is open. Compiled callers link and existing sources compile; drops, replies and delivery are unchanged.",
        "link": "consequences.md#1-published-artifacts"
      },
      {
        "who": "Operators who count these WARN lines or alert on their number",
        "kind": "operator",
        "system": null,
        "effect": "behaviour",
        "summary": "They see fewer: one full line for a kind, then at most one count per window, which carries the number of repeats.",
        "link": "consequences.md#1-published-artifacts"
      },
      {
        "who": "`io.github.spartanlaboratories:webtools-udp`",
        "kind": "artifact",
        "system": "webtools-udp",
        "effect": "additive",
        "summary": "One optional constructor parameter on three classes and two constants on the server. No constructor form goes, and there is no new dependency.",
        "link": "consequences.md#1-published-artifacts"
      },
      {
        "who": "The other modules of this repository",
        "kind": "repository",
        "system": null,
        "effect": "none",
        "summary": "Nothing changes: none of them depends on `webtools-udp`.",
        "link": "consequences.md#1-published-artifacts"
      }
    ],
    "adaptation": [
      {
        "who": "Applications using the three classes",
        "system": "webtools-udp",
        "need": "none",
        "summary": "Nothing to adopt. `repeatedWarningWindowMillis` sets another window, and `0` writes every warning in full.",
        "link": "consequences.md#1-published-artifacts"
      },
      {
        "who": "Alerts and log searches that count these WARN lines",
        "system": null,
        "need": "optional",
        "summary": "Read the number from the count line, `Repeated warning \"…\": n more in the last …`, or set the window to `0`.",
        "link": "consequences.md#1-published-artifacts"
      },
      {
        "who": "Operators who trace every sender",
        "system": null,
        "need": "optional",
        "summary": "Turn DEBUG on for the module: each held-back warning is there with its sender and values.",
        "link": "consequences.md#1-published-artifacts"
      }
    ],
    "api": [
      {
        "surface": "`MultiConnectionUDPServer` constructor with `repeatedWarningWindowMillis`",
        "system": "webtools-udp",
        "change": "added",
        "tier": "stable-core",
        "extendTier": "stable-core",
        "summary": "A protected constructor for subclasses that takes the window as its required last parameter. A negative window is an `IllegalArgumentException`, thrown before the port is bound. The constructors there today stay.",
        "link": "plan.md#constructors"
      },
      {
        "surface": "`MultiConnectionUDPClient` constructor with `repeatedWarningWindowMillis`",
        "system": "webtools-udp",
        "change": "added",
        "tier": "stable-core",
        "extendTier": "closed",
        "summary": "A public constructor that takes the window as its required last parameter, beside the four public ones there today.",
        "link": "plan.md#constructors"
      },
      {
        "surface": "`UDPSendReceiveServer` constructor with `repeatedWarningWindowMillis`",
        "system": "webtools-udp",
        "change": "added",
        "tier": "stable-core",
        "extendTier": "closed",
        "summary": "A public constructor that takes the window as its required last parameter, beside the two there today.",
        "link": "plan.md#constructors"
      },
      {
        "surface": "`DEFAULT_REPEATED_WARNING_WINDOW_MILLIS`, `DISABLED_REPEATED_WARNING_WINDOW`",
        "system": "webtools-udp",
        "change": "added",
        "tier": "stable-core",
        "extendTier": "closed",
        "summary": "Two constants on `MultiConnectionUDPServer`, which the other two classes use too: the 10-second default, and `0`, which turns the limit off.",
        "link": "plan.md#multiconnectionudpserverkt"
      },
      {
        "surface": "`RepeatedWarningLimit`, `WarningKind`, `OneShotSchedule`",
        "system": "webtools-udp",
        "change": "added",
        "tier": "internal",
        "extendTier": "internal",
        "summary": "The limit, its fixed list of kinds and its timer. No consumer can reach them.",
        "link": "plan.md#the-system"
      }
    ],
    "conversion": [],
    "changes": [],
    "source": "consequences.md §1 to §6; plan.md § The system and § Constructors",
    "link": "consequences.md#1-published-artifacts"
  },
  "tests": {
    "updated": "2026-12-25T18:32:49Z",
    "added": [
      {
        "class": "WarningKindTest",
        "module": "webtools-udp",
        "testSet": "deterministic",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/deterministic/webtools/udp/WarningKindTest.kt",
        "tests": 4,
        "stage": "Quality Review 1 fixes",
        "rows": [
          "drop-log-bound"
        ],
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "RepeatedWarningLimitTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/RepeatedWarningLimitTest.kt",
        "tests": 19,
        "stage": "Quality Review 1 fixes",
        "rows": [
          "drop-log-bound"
        ],
        "result": {
          "state": "passed",
          "passed": 19,
          "failed": 0,
          "skipped": 0,
          "pass": 3,
          "at": "2026-12-25T18:32:49Z"
        }
      },
      {
        "class": "OneShotSchedulerTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/OneShotSchedulerTest.kt",
        "tests": 9,
        "stage": "Quality Review 2 fixes",
        "rows": [
          "drop-log-bound"
        ],
        "result": {
          "state": "passed",
          "passed": 9,
          "failed": 0,
          "skipped": 0,
          "pass": 3,
          "at": "2026-12-25T18:32:49Z"
        }
      },
      {
        "class": "RepeatedWarningLimitNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/nonfunctional/webtools/udp/RepeatedWarningLimitNonFunctionalTest.kt",
        "tests": 2,
        "stage": "Quality Review 1 fixes",
        "rows": [
          "drop-log-bound"
        ],
        "result": {
          "state": "passed",
          "passed": 2,
          "failed": 0,
          "skipped": 0,
          "pass": 3,
          "at": "2026-12-25T18:32:49Z"
        }
      },
      {
        "class": "HandshakeCoordinatorRepeatedWarningTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/HandshakeCoordinatorRepeatedWarningTest.kt",
        "tests": 4,
        "stage": "Quality Review 1 fixes",
        "rows": [
          "server-drop-sites",
          "other-repeatable-warnings",
          "engine-drop-sites"
        ],
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableChannelEngineRepeatedWarningTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/ReliableChannelEngineRepeatedWarningTest.kt",
        "tests": 2,
        "stage": "S2",
        "rows": [
          "engine-drop-sites"
        ],
        "result": {
          "state": "passed",
          "passed": 2,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPClientRepeatedWarningTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/MultiConnectionUDPClientRepeatedWarningTest.kt",
        "tests": 1,
        "stage": "S2",
        "rows": [
          "client-drop-sites",
          "engine-drop-sites"
        ],
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerRepeatedWarningTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPServerRepeatedWarningTest.kt",
        "tests": 6,
        "stage": "Quality Review 1 fixes",
        "rows": [
          "drop-log-bound",
          "server-drop-sites",
          "other-repeatable-warnings"
        ],
        "result": {
          "state": "passed",
          "passed": 6,
          "failed": 0,
          "skipped": 0,
          "pass": 3,
          "at": "2026-12-25T18:32:49Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerRepeatedWarningNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/nonfunctional/webtools/udp/MultiConnectionUDPServerRepeatedWarningNonFunctionalTest.kt",
        "tests": 1,
        "stage": "S2",
        "rows": [
          "server-drop-sites"
        ],
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "UDPSendReceiveServerConstructorGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/UDPSendReceiveServerConstructorGatingTest.kt",
        "tests": 1,
        "stage": "Quality Review 1 fixes",
        "rows": [
          "drop-log-bound"
        ],
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "RepeatedWarningWindowValidationGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/RepeatedWarningWindowValidationGatingTest.kt",
        "tests": 5,
        "stage": "Quality Review 1 fixes",
        "rows": [
          "drop-log-bound"
        ],
        "result": {
          "state": "passed",
          "passed": 5,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "RepeatedWarningLimitGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/RepeatedWarningLimitGatingTest.kt",
        "tests": 1,
        "rows": [
          "drop-log-bound"
        ],
        "stage": "Quality Review 1 fixes",
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "OneShotSchedulerNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/nonfunctional/webtools/udp/OneShotSchedulerNonFunctionalTest.kt",
        "tests": 1,
        "rows": [
          "drop-log-bound"
        ],
        "stage": "Quality Review 1 fixes",
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 3,
          "at": "2026-12-25T18:32:49Z"
        }
      }
    ],
    "amended": [
      {
        "class": "FramingComponentTest",
        "module": "webtools-udp",
        "testSet": "component",
        "tests": 11,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 11,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "HandshakeCoordinatorReliableTest",
        "module": "webtools-udp",
        "testSet": "component",
        "tests": 18,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 18,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "HandshakeCoordinatorTest",
        "module": "webtools-udp",
        "testSet": "component",
        "tests": 80,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 80,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPClientFramingTest",
        "module": "webtools-udp",
        "testSet": "component",
        "tests": 7,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 7,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPClientKeepAliveTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/MultiConnectionUDPClientKeepAliveTest.kt",
        "tests": 7,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 7,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPClientOriginScreenTest",
        "module": "webtools-udp",
        "testSet": "component",
        "tests": 10,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 10,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPClientProbeTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/MultiConnectionUDPClientProbeTest.kt",
        "tests": 8,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 8,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPClientReliableTest",
        "module": "webtools-udp",
        "testSet": "component",
        "tests": 14,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 14,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableChannelEngineAckPendingTest",
        "module": "webtools-udp",
        "testSet": "component",
        "tests": 5,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 5,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableChannelEngineTest",
        "module": "webtools-udp",
        "testSet": "component",
        "tests": 9,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 9,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ChannelByteGuardGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "tests": 1,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ClientOriginScreenGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "tests": 1,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "HandshakeCoordinatorGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "tests": 14,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 14,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPClientConstructorGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "tests": 1,
        "stage": "Quality Review 1 fixes",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/MultiConnectionUDPClientConstructorGatingTest.kt",
        "rows": [
          "drop-log-bound",
          "client-drop-sites"
        ],
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "CommonChannelTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "tests": 10,
        "stage": "S2",
        "rows": [
          "other-repeatable-warnings"
        ],
        "result": {
          "state": "passed",
          "passed": 10,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPClientTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "tests": 21,
        "stage": "S2",
        "rows": [
          "other-repeatable-warnings"
        ],
        "result": {
          "state": "passed",
          "passed": 21,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableChannelEngineRetransmitSchedulingTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "tests": 2,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 2,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "UDPSendReceiveServerTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "tests": 6,
        "stage": "S2",
        "rows": [
          "other-repeatable-warnings"
        ],
        "result": {
          "state": "passed",
          "passed": 6,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "FramingNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "tests": 7,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 7,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "HandshakeNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "tests": 6,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 6,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPClientNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "tests": 10,
        "stage": "S2",
        "rows": [
          "client-drop-sites",
          "flood-tests"
        ],
        "result": {
          "state": "passed",
          "passed": 10,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableChannelNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "tests": 9,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 9,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableEngineNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "tests": 5,
        "stage": "S2",
        "result": {
          "state": "passed",
          "passed": 5,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerUatTest",
        "module": "webtools-udp",
        "testSet": "uat",
        "tests": 13,
        "stage": "S2",
        "rows": [
          "flood-tests"
        ]
      },
      {
        "class": "IdleTimeoutValidationGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/IdleTimeoutValidationGatingTest.kt",
        "tests": 2,
        "stage": "Quality Review 1 fixes",
        "rows": [
          "drop-log-bound"
        ],
        "result": {
          "state": "passed",
          "passed": 2,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      }
    ],
    "relevant": [
      {
        "class": "KeepAliveValidationGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/KeepAliveValidationGatingTest.kt",
        "tests": 3,
        "result": {
          "state": "passed",
          "passed": 3,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ProbeValidationGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/ProbeValidationGatingTest.kt",
        "tests": 3,
        "result": {
          "state": "passed",
          "passed": 3,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "HandshakeProtocolGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/HandshakeProtocolGatingTest.kt",
        "tests": 9,
        "result": {
          "state": "passed",
          "passed": 9,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReceiveBufferValidationGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/ReceiveBufferValidationGatingTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "KeepAliveGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/KeepAliveGatingTest.kt",
        "tests": 3,
        "result": {
          "state": "passed",
          "passed": 3,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "UdpChannelGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/UdpChannelGatingTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "UDPConnectionGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/UDPConnectionGatingTest.kt",
        "tests": 7,
        "result": {
          "state": "passed",
          "passed": 7,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "HandshakeWireFormatGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/HandshakeWireFormatGatingTest.kt",
        "tests": 6,
        "result": {
          "state": "passed",
          "passed": 6,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableChannelExceptionsGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/ReliableChannelExceptionsGatingTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "RttGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/RttGatingTest.kt",
        "tests": 5,
        "result": {
          "state": "passed",
          "passed": 5,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "TransportWireFormatGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/TransportWireFormatGatingTest.kt",
        "tests": 5,
        "result": {
          "state": "passed",
          "passed": 5,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "DatagramTypeGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/DatagramTypeGatingTest.kt",
        "tests": 3,
        "result": {
          "state": "passed",
          "passed": 3,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "DeliveryModeGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/DeliveryModeGatingTest.kt",
        "tests": 2,
        "result": {
          "state": "passed",
          "passed": 2,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableWireFormatGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/ReliableWireFormatGatingTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "SerialSequenceGatingTest",
        "module": "webtools-udp",
        "testSet": "gating",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/gating/webtools/udp/SerialSequenceGatingTest.kt",
        "tests": 3,
        "result": {
          "state": "passed",
          "passed": 3,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ConnectionChannelDefaultTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/ConnectionChannelDefaultTest.kt",
        "tests": 5,
        "result": {
          "state": "passed",
          "passed": 5,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "LinkQualityTrackerTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/LinkQualityTrackerTest.kt",
        "tests": 7,
        "result": {
          "state": "passed",
          "passed": 7,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "RegistrationsTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/RegistrationsTest.kt",
        "tests": 14,
        "result": {
          "state": "passed",
          "passed": 14,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableRetransmitBufferTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/ReliableRetransmitBufferTest.kt",
        "tests": 8,
        "result": {
          "state": "passed",
          "passed": 8,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "UDPConnectionTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/UDPConnectionTest.kt",
        "tests": 10,
        "result": {
          "state": "passed",
          "passed": 10,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "PeriodicSchedulerValidationTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/PeriodicSchedulerValidationTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableReorderBufferTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/ReliableReorderBufferTest.kt",
        "tests": 8,
        "result": {
          "state": "passed",
          "passed": 8,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "UDPConnectionKeepAliveTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/UDPConnectionKeepAliveTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "UDPConnectionProbeTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/UDPConnectionProbeTest.kt",
        "tests": 5,
        "result": {
          "state": "passed",
          "passed": 5,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "UDPConnectionReliableChannelTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/UDPConnectionReliableChannelTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableRetransmitBufferLimitTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/ReliableRetransmitBufferLimitTest.kt",
        "tests": 2,
        "result": {
          "state": "passed",
          "passed": 2,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableRtoEstimatorTest",
        "module": "webtools-udp",
        "testSet": "component",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/component/webtools/udp/ReliableRtoEstimatorTest.kt",
        "tests": 5,
        "result": {
          "state": "passed",
          "passed": 5,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerKeepAliveTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPServerKeepAliveTest.kt",
        "tests": 6,
        "result": {
          "state": "passed",
          "passed": 6,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "com.spartanlabs.testing.integration.webtools.udp.MultiConnectionUDPClientProbeTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPClientProbeTest.kt",
        "tests": 7,
        "result": {
          "state": "passed",
          "passed": 7,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerAdmissionTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPServerAdmissionTest.kt",
        "tests": 10,
        "result": {
          "state": "passed",
          "passed": 10,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "com.spartanlabs.testing.integration.webtools.udp.MultiConnectionUDPClientKeepAliveTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPClientKeepAliveTest.kt",
        "tests": 6,
        "result": {
          "state": "passed",
          "passed": 6,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerLivenessTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPServerLivenessTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerProbeTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPServerProbeTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPServerTest.kt",
        "tests": 17,
        "result": {
          "state": "passed",
          "passed": 17,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPReliableChannelTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPReliableChannelTest.kt",
        "tests": 3,
        "result": {
          "state": "passed",
          "passed": 3,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "PeriodicSchedulerTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/PeriodicSchedulerTest.kt",
        "tests": 6,
        "result": {
          "state": "passed",
          "passed": 6,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ProbeCadenceIntegrationTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/ProbeCadenceIntegrationTest.kt",
        "tests": 1,
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPReliableLivenessTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPReliableLivenessTest.kt",
        "tests": 2,
        "result": {
          "state": "passed",
          "passed": 2,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPReliableBroadcastTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPReliableBroadcastTest.kt",
        "tests": 2,
        "result": {
          "state": "passed",
          "passed": 2,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ChannelByteGuardIntegrationTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/ChannelByteGuardIntegrationTest.kt",
        "tests": 2,
        "result": {
          "state": "passed",
          "passed": 2,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "PeriodicSchedulerTickTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/PeriodicSchedulerTickTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerReceiveBufferTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPServerReceiveBufferTest.kt",
        "tests": 1,
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPProtocolVersionTest",
        "module": "webtools-udp",
        "testSet": "integration",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/integration/webtools/udp/MultiConnectionUDPProtocolVersionTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "DatagramTypeTest",
        "module": "webtools-udp",
        "testSet": "deterministic",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/deterministic/webtools/udp/DatagramTypeTest.kt",
        "tests": 5,
        "result": {
          "state": "passed",
          "passed": 5,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "HandshakeProtocolTest",
        "module": "webtools-udp",
        "testSet": "deterministic",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/deterministic/webtools/udp/HandshakeProtocolTest.kt",
        "tests": 20,
        "result": {
          "state": "passed",
          "passed": 20,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "ReliableWireFormatTest",
        "module": "webtools-udp",
        "testSet": "deterministic",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/deterministic/webtools/udp/ReliableWireFormatTest.kt",
        "tests": 14,
        "result": {
          "state": "passed",
          "passed": 14,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "RttTest",
        "module": "webtools-udp",
        "testSet": "deterministic",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/deterministic/webtools/udp/RttTest.kt",
        "tests": 12,
        "result": {
          "state": "passed",
          "passed": 12,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "HandshakeWireFormatTest",
        "module": "webtools-udp",
        "testSet": "deterministic",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/deterministic/webtools/udp/HandshakeWireFormatTest.kt",
        "tests": 11,
        "result": {
          "state": "passed",
          "passed": 11,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "SerialSequenceTest",
        "module": "webtools-udp",
        "testSet": "deterministic",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/deterministic/webtools/udp/SerialSequenceTest.kt",
        "tests": 11,
        "result": {
          "state": "passed",
          "passed": 11,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "KeepAliveTest",
        "module": "webtools-udp",
        "testSet": "deterministic",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/deterministic/webtools/udp/KeepAliveTest.kt",
        "tests": 6,
        "result": {
          "state": "passed",
          "passed": 6,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "TransportWireFormatTest",
        "module": "webtools-udp",
        "testSet": "deterministic",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/deterministic/webtools/udp/TransportWireFormatTest.kt",
        "tests": 11,
        "result": {
          "state": "passed",
          "passed": 11,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "LivenessTest",
        "module": "webtools-udp",
        "testSet": "deterministic",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/deterministic/webtools/udp/LivenessTest.kt",
        "tests": 6,
        "result": {
          "state": "passed",
          "passed": 6,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPKeepAliveE2ETest",
        "module": "webtools-udp",
        "testSet": "e2e",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/e2e/webtools/udp/MultiConnectionUDPKeepAliveE2ETest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPProbeE2ETest",
        "module": "webtools-udp",
        "testSet": "e2e",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/e2e/webtools/udp/MultiConnectionUDPProbeE2ETest.kt",
        "tests": 3,
        "result": {
          "state": "passed",
          "passed": 3,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPBinaryE2ETest",
        "module": "webtools-udp",
        "testSet": "e2e",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/e2e/webtools/udp/MultiConnectionUDPBinaryE2ETest.kt",
        "tests": 6,
        "result": {
          "state": "passed",
          "passed": 6,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPHandshakeRefusalE2ETest",
        "module": "webtools-udp",
        "testSet": "e2e",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/e2e/webtools/udp/MultiConnectionUDPHandshakeRefusalE2ETest.kt",
        "tests": 6,
        "result": {
          "state": "passed",
          "passed": 6,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPLivenessE2ETest",
        "module": "webtools-udp",
        "testSet": "e2e",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/e2e/webtools/udp/MultiConnectionUDPLivenessE2ETest.kt",
        "tests": 3,
        "result": {
          "state": "passed",
          "passed": 3,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPReliableBroadcastE2ETest",
        "module": "webtools-udp",
        "testSet": "e2e",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/e2e/webtools/udp/MultiConnectionUDPReliableBroadcastE2ETest.kt",
        "tests": 3,
        "result": {
          "state": "passed",
          "passed": 3,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPClientServerE2ETest",
        "module": "webtools-udp",
        "testSet": "e2e",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/e2e/webtools/udp/MultiConnectionUDPClientServerE2ETest.kt",
        "tests": 2,
        "result": {
          "state": "passed",
          "passed": 2,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPReliableE2ETest",
        "module": "webtools-udp",
        "testSet": "e2e",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/e2e/webtools/udp/MultiConnectionUDPReliableE2ETest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerE2ETest",
        "module": "webtools-udp",
        "testSet": "e2e",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/e2e/webtools/udp/MultiConnectionUDPServerE2ETest.kt",
        "tests": 1,
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPFramingE2ETest",
        "module": "webtools-udp",
        "testSet": "e2e",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/e2e/webtools/udp/MultiConnectionUDPFramingE2ETest.kt",
        "tests": 1,
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPChannelGuardE2ETest",
        "module": "webtools-udp",
        "testSet": "e2e",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/e2e/webtools/udp/MultiConnectionUDPChannelGuardE2ETest.kt",
        "tests": 1,
        "result": {
          "state": "passed",
          "passed": 1,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerAdmissionNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/nonfunctional/webtools/udp/MultiConnectionUDPServerAdmissionNonFunctionalTest.kt",
        "tests": 7,
        "result": {
          "state": "passed",
          "passed": 7,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerLivenessNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/nonfunctional/webtools/udp/MultiConnectionUDPServerLivenessNonFunctionalTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPClientKeepAliveNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/nonfunctional/webtools/udp/MultiConnectionUDPClientKeepAliveNonFunctionalTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPClientProbeNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/nonfunctional/webtools/udp/MultiConnectionUDPClientProbeNonFunctionalTest.kt",
        "tests": 5,
        "result": {
          "state": "passed",
          "passed": 5,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerKeepAliveNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/nonfunctional/webtools/udp/MultiConnectionUDPServerKeepAliveNonFunctionalTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      },
      {
        "class": "MultiConnectionUDPServerProbeNonFunctionalTest",
        "module": "webtools-udp",
        "testSet": "nonfunctional",
        "path": "webtools-udp/src/test/kotlin/com/spartanlabs/testing/nonfunctional/webtools/udp/MultiConnectionUDPServerProbeNonFunctionalTest.kt",
        "tests": 4,
        "result": {
          "state": "passed",
          "passed": 4,
          "failed": 0,
          "skipped": 0,
          "pass": 2,
          "at": "2026-12-25T18:15:33Z"
        }
      }
    ]
  },
  "roadmap": null,
  "followUps": [
    {
      "issue": 130,
      "note": "The server also writes INFO lines for handshakes, which a sender can repeat too. This change limits warnings only."
    },
    {
      "issue": 106,
      "note": "The move to kotlin-logging also has to change `RepeatedWarningLimit`, which takes an slf4j logger and a format string, and the calls to it."
    }
  ],
  "documents": [
    {
      "label": "Issue #41",
      "path": "https://github.com/SpartanLaboratories/WebTools/issues/41",
      "note": "the report: one WARN per dropped datagram on both sides, with no bound, and the bound it proposes"
    },
    {
      "label": "Research",
      "path": "research/README.md",
      "note": "what is limited and what the log shows, the one question, its verification, the measurements and the summary"
    },
    {
      "label": "Findings: repeated warning limits",
      "path": "research/repeated-warning-limits.md",
      "note": "how established loggers bound a repeated message: their default windows, count lines, triggers and reported defects"
    },
    {
      "label": "plan.md",
      "path": "plan.md",
      "note": "the 20 warnings in scope, the limit's design, the options that do not fit, the five stages, the edits file by file and the tests"
    },
    {
      "label": "consequences.md",
      "path": "consequences.md",
      "note": "what the published module, this repository and the neighbouring issues gain or lose, the known gap and the follow-up"
    },
    {
      "label": "final-implementation.md",
      "path": "final-implementation.md",
      "note": "what was built, the ten deviations from the plan with their reasons, the measurements, and how each requirement is met"
    },
    {
      "label": "Channel-byte guard architecture (#40)",
      "path": "../40-channel-byte-guard/architecture.md",
      "note": "where the unbounded warnings were recorded as a risk and a bound per call site proposed (§10, §11)"
    },
    {
      "label": "webtools-udp-protocol.md",
      "path": "../../webtools-udp-protocol.md",
      "note": "the wire protocol; §8 lists each malformed input, how each side logs it and how often"
    },
    {
      "label": "webtools-udp-architecture.md",
      "path": "../../webtools-udp-architecture.md",
      "note": "the architecture; the dispatch chart with each drop and its log level, and the limit's threads and place in each teardown"
    }
  ],
  "notes": {
    "corrections": [
      {
        "what": "The research's start was recorded at 2026-12-25 08:48:38 UTC: The clock read 08:31:22Z when the question went out; the event could only be sent once the findings were back, so the record took its arrival time. It is recorded at 08:31:22 UTC; the questions' times move with it.",
        "when": "2026-12-25",
        "retime": {
          "event": "research-started",
          "from": "2026-12-25T08:48:38Z",
          "to": "2026-12-25T08:31:22Z"
        }
      },
      {
        "what": "A substage's completion was recorded at 2026-12-25 17:35:32 UTC: The time was read from the clock when the changelog was finished. The event was sent about three minutes later because the module's test run was started first. It is recorded at 17:32:17 UTC.",
        "when": "2026-12-25",
        "retime": {
          "event": "step-complete",
          "from": "2026-12-25T17:35:32Z",
          "to": "2026-12-25T17:32:17Z"
        }
      }
    ]
  },
  "links": {
    "workBoard": "../index.html",
    "repoBoard": "../../dashboards/index.html",
    "boards": {
      "webtools-udp": "../../dashboards/webtools-udp/index.html"
    }
  },
  "issueBoards": {
    "39": "../39-client-origin-screening/dashboard.html"
  }
}
);
