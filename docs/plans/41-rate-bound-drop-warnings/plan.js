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
  "status": "planned",
  "sized": "2026-12-25T02:14:13Z",
  "parent": null,
  "fixOf": null,
  "branch": null,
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
    "step": "research",
    "since": "2026-12-25T08:23:44Z",
    "updated": "2026-12-25T08:23:44Z",
    "detail": "Writing the questions that need evidence from outside this codebase.",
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
      "considered"
    ],
    "questions": [],
    "research": {
      "phase": "planning",
      "drafted": 0,
      "since": {
        "planning": "2026-12-25T08:23:44Z"
      }
    },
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
    "stages": [],
    "remediation": null,
    "open": [],
    "event": {
      "name": "research-planning",
      "at": "2026-12-25T08:23:44Z"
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
      ]
    },
    "next": null,
    "qa": [],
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
    ]
  },
  "milestones": [],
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
        "summary": "Nothing in `webtools-udp` limits how often a log line repeats. Every drop site calls `log.warn` directly, with no window, no count of what was held back and no summary line, so there is nothing for the sites to share.",
        "detail": "The channel-byte guard's architecture (#40) names this as a follow-up for the whole module: one small bound per call site, designed once for every drop site. It also says why not per origin: on a path that does not check the source, a sender can vary a forged address and defeat a key made from it.",
        "evidence": [
          "`docs/plans/40-channel-byte-guard/architecture.md:506-528` — a WARN per datagram on both sides, unbounded, recorded as a risk",
          "`docs/plans/40-channel-byte-guard/architecture.md:581-590` — the follow-up: bound the drop logging per call site, not per origin"
        ],
        "source": "#41"
      },
      "asBuilt": {
        "state": "pending"
      }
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
        "detail": "The malformed `Iam` is refused with a reply rather than silently dropped, and the issue does not name it. The WARN for a datagram that fills a lowered receive buffer (`CommonChannel.kt:66`) also repeats per datagram, but that datagram is delivered, not dropped.",
        "evidence": [
          "`HandshakeCoordinator.kt:206`, `:243`, `:284`, `:317` — malformed `0x90`, reserved tag, unframed datagram, malformed `Iam`: logged for any sender",
          "`HandshakeCoordinator.kt:190`, `:226`, `:418` — malformed `0x81`, and the channel-byte drops: logged for a registered origin"
        ],
        "source": "#41"
      },
      "asBuilt": {
        "state": "pending"
      }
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
        "source": "#41"
      },
      "asBuilt": {
        "state": "pending"
      }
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
        "source": "#41"
      },
      "asBuilt": {
        "state": "pending"
      }
    },
    {
      "id": "other-repeatable-warnings",
      "group": "Code",
      "name": "The other warnings a sender can repeat",
      "system": "webtools-udp",
      "where": "CommonChannel.kt, MultiConnectionUDPServer.kt, UDPSendReceiveServer.kt",
      "gap": {
        "kind": "risk",
        "summary": "Five more WARN lines can be repeated as often as a sender likes, although they report no malformed input. Three say that a datagram filled a lowered receive buffer and may have been truncated, one in each receiver. The other two follow a handshake for which the application's `admit` threw: one names the handshake, one reports the failure in the receive loop.",
        "detail": "The truncation warnings appear only when the application lowers the receive buffer below the default, and the datagram is then handled as usual. The `admit` warnings appear only when that callback throws. The issue names neither group; the interview brought both into scope.",
        "evidence": [
          "`CommonChannel.kt:66`, `MultiConnectionUDPClient.kt:557`, `UDPSendReceiveServer.kt:129` — a datagram that filled a lowered buffer",
          "`HandshakeCoordinator.kt:364`, `MultiConnectionUDPServer.kt:353` — a handshake whose `admit` threw"
        ],
        "source": "#41"
      },
      "asBuilt": {
        "state": "pending"
      }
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
        "source": "#41"
      },
      "asBuilt": {
        "state": "pending"
      }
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
        "source": "#41"
      },
      "asBuilt": {
        "state": "pending"
      }
    }
  ],
  "impact": null,
  "tests": null,
  "roadmap": null,
  "followUps": [],
  "documents": [
    {
      "label": "Issue #41",
      "path": "https://github.com/SpartanLaboratories/WebTools/issues/41",
      "note": "the report: one WARN per dropped datagram on both sides, with no bound, and the bound it proposes"
    },
    {
      "label": "Channel-byte guard architecture (#40)",
      "path": "../40-channel-byte-guard/architecture.md",
      "note": "where the unbounded warnings were recorded as a risk and a bound per call site proposed (§10, §11)"
    },
    {
      "label": "webtools-udp-protocol.md",
      "path": "../../webtools-udp-protocol.md",
      "note": "the wire protocol; §8 lists each malformed input and how each side logs it"
    },
    {
      "label": "webtools-udp-architecture.md",
      "path": "../../webtools-udp-architecture.md",
      "note": "the architecture; the dispatch chart with each drop and its log level"
    }
  ],
  "notes": {},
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
