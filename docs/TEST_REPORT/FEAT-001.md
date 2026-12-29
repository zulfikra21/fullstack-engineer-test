# Feature ID

FEAT-001 — Vouch Night-Shift Handover

# Test Decision

**PASS**

- Passed acceptance checks: **21**.
- Failed checks: **0**.
- Defects: **0**.
- Tasks validated Completed: **19 of 19**.
- Tasks validated Failed: **0 of 19**.
- Tasks Not Implemented: **0 of 19**.
- Tester did not rerun Backend or Frontend unit/component suites or builds; existing developer-owned evidence is cited in the task validation table. Fresh live, browser, and repository evidence below was independently checked for this retest.
- No feature completion or workflow-state transition is made by this report. Orchestrator owns the next transition.

# Passed Tests

All 21 checks below passed. Browser evidence used MCP Playwright against the canonical deployed URL and API, not the localhost tab. API responses were independently exercised against the canonical API.

| Check ID | Executed check and evidence | Result |
|---|---|---|
| PT-01 | MCP Playwright opened `https://vouch.bataksi.web.id/`; page title was `Night-shift handover`, and the required editable `Morning date` and `Generate handover` controls were present. | PASS |
| PT-02 | Deployed browser generated morning `2026-05-30`; it rendered 16 items and 2 warnings. The corresponding browser POST to the canonical API returned HTTP 200. | PASS |
| PT-03 | Deployed browser selected and generated `2026-05-29`; it rendered 11 items and 1 warning. The corresponding browser POST to the canonical API returned HTTP 200. | PASS |
| PT-04 | Inspected the May 30 browser network request body: it contained `hotel`, all supplied `events`, verbatim `proseText`, and `morningDate: "2026-05-30"`; no wrapper `note` field was sent. | PASS |
| PT-05 | Inspected the May 29 browser network request body: it contained the same complete supplied input and `morningDate: "2026-05-29"`; no wrapper `note` field was sent. | PASS |
| PT-06 | Expanded the May 29 corridor-leak disclosure in the deployed browser. The item was `act` / `newly_resolved` and exposed `evt_0008`, `prose-005`, and `evt_0013` with their original event descriptions and verbatim prose excerpt. The API response confirmed those refs resolve. | PASS |
| PT-07 | POSTed the exact BE-R1 kitchen/laundry fixture to the deployed API. HTTP 200 returned exactly two independent `new_tonight` items: kitchen `pending` with only `review-kitchen-leak`, and laundry `fyi` with only `review-laundry-leak`. Each item and each `sources[ref].text` exactly matched its own event description. | PASS |
| PT-08 | Ran the recorded supplied-sample curl pipeline against the canonical API for `2026-05-30`. HTTP 200; 16 items, 24 sources, 2 warnings; contract schema valid and 0 unresolved refs. | PASS |
| PT-09 | Ran the same supplied-sample curl pipeline for `2026-05-29`. HTTP 200; 11 items, 18 sources, 1 warning; contract schema valid and 0 unresolved refs. | PASS |
| PT-10 | POSTed malformed JSON (`--data-binary '{'`) to the canonical API. Returned HTTP 400 with error code `INVALID_JSON`. | PASS |
| PT-11 | POSTed valid empty input to the canonical API. Returned HTTP 200 with empty `items` and `sources`, and warning `No input received; verify the feed.`; no all-clear claim was returned. | PASS |
| PT-12 | Sent canonical browser-origin CORS preflight (`OPTIONS`, origin `https://vouch.bataksi.web.id`, requested method `POST`, requested header `Content-Type`). Returned HTTP 204 and allowed the exact origin, `POST, OPTIONS`, and `Content-Type`. | PASS |
| PT-13 | In the deployed browser, installed a controlled delayed response and observed `Generating handover…` loading feedback while the request was pending. | PASS |
| PT-14 | With the deployed browser context set offline, submitted a request. The UI showed the non-sensitive connection failure and `Retry handover` control rather than an empty success state. | PASS |
| PT-15 | Restored connectivity and selected `Retry handover`. The request returned HTTP 200 and the supplied May 29 handover rendered again. | PASS |
| PT-16 | Intercepted a controlled successful API response containing `<img ... onerror=...>` and `<script>...</script>` source text. The expanded source showed the exact literal text; the rendered main view contained 0 image nodes and 0 script nodes, and the handler marker remained false. | PASS |
| PT-17 | Opened `docs/AI_CONVERSATION_EXPORT_1.png` and `docs/AI_CONVERSATION_EXPORT_2.png` as readable images. Both showed readable session content; no credential or secret was visible. `DECISIONS.md` explicitly leaves original focused-session start/stop times not recorded, without invented times. | PASS |
| PT-18 | `git fetch --no-tags origin main` succeeded. The public GitHub repository page was reachable and labeled `Public`; remote URL was the requested repository, and `HEAD` plus freshly fetched `origin/main` both equaled `49688a7ca2340b54e851d208d0879ff535b905b6`. | PASS |
| PT-19 | `git ls-files --error-unmatch` and `git ls-tree -r --name-only 49688a7` both confirmed `AGENTS.md`, `DECISIONS.md`, and both conversation-export PNG paths are tracked in the owner-pushed commit. | PASS |
| PT-20 | `git rev-list --count origin/main` returned 5. The public branch history was linear from `b176efc` through the implementation/remediation commits to `49688a7`; no squash or history rewrite was observed. | PASS |
| PT-21 | Read the committed `DECISIONS.md` final handoff section. It contains the canonical browser/API URLs and the copyable sample curl pipeline referenced below; this same pipeline was executed for both mornings and passed the schema/ref checks above. | PASS |

## Executed API/repository commands and handoff references

- The exact safe supplied-sample curl pipeline and its check logic are recorded in `DECISIONS.md`, section **“Current live acceptance and repository handoff verification (2026-12-29)”**. That is the copyable command executed in this retest for both dates; results are PT-08 and PT-09. It reads the unchanged supplied files, sends only JSON to the canonical API, and prints status, schema, item/source/warning counts, and unresolved-ref count.
- Exact BE-R1 reproduction command executed:

  ```sh
  curl --silent --show-error --write-out '\nHTTP_STATUS:%{http_code}\n' --header 'Content-Type: application/json' --data-raw '{"hotel":{"id":"lumen-sg","name":"Lumen Hotel","timezone":"+08:00"},"events":[{"id":"review-kitchen-leak","timestamp":"2026-05-30T01:10:00+08:00","type":"maintenance","description":"Water leak by the kitchen remains unresolved.","status":"pending"},{"id":"review-laundry-leak","timestamp":"2026-05-30T02:10:00+08:00","type":"maintenance","description":"Water leak in the laundry was resolved.","status":"resolved"}],"proseText":"","morningDate":"2026-05-30"}' 'https://api.vouch.bataksi.web.id/handover'
  ```

- Repository checks actually executed: `git fetch --no-tags origin main`; `git remote get-url origin`; `git rev-parse HEAD`; `git rev-parse origin/main`; `git show -s --format='%H%n%P%n%s' 49688a7`; `git ls-files --error-unmatch AGENTS.md DECISIONS.md docs/AI_CONVERSATION_EXPORT_1.png docs/AI_CONVERSATION_EXPORT_2.png`; `git ls-tree -r --name-only 49688a7 -- AGENTS.md DECISIONS.md docs/AI_CONVERSATION_EXPORT_1.png docs/AI_CONVERSATION_EXPORT_2.png`; `git rev-list --count origin/main`; and `git log --oneline --decorate --graph origin/main`. All passed with the results above. No commit, push, or history modification was performed.

# Failed Tests

None. **0 failed checks.**

# Defects

None found. **0 defects.**

# Backend Validation

- Fresh canonical API sample calls for both requested mornings returned HTTP 200, the required response fields and enum values, and 0 unresolved refs. The May 29 output retained one corridor-leak item in `newly_resolved` state with ordered evidence refs `evt_0008`, `prose-005`, and `evt_0013`. The May 30 response did not contain a stale open corridor-leak item; the booking-name mismatch remained separate from immigration-reporting refs.
- The exact deployed BE-R1 API fixture passed with the required independent item grouping, priorities, states, own-only refs, and exact original source text.
- Malformed JSON returned HTTP 400 / `INVALID_JSON`; empty input returned HTTP 200 with the required no-input warning. CORS preflight passed.
- Tester did not rerun backend unit suites or builds. The recorded Backend task evidence reports focused validation, shift-boundary, reconciliation, route/error/logging, BE-R1 and prior regression tests, the 25-test backend suite, and backend build as passing. This report does not represent those developer runs as Tester-executed checks.

# Frontend Validation

- MCP Playwright was available and executed against the canonical deployed browser. Both supplied mornings were generated and rendered, with the expected item/warning counts and successful POSTs to `https://api.vouch.bataksi.web.id/handover`.
- Browser request bodies for both dates contained the supplied hotel, full events, raw prose text, and selected date. May 29 source disclosure showed the three expected corridor refs and exact source text.
- A controlled response with HTML/script-like source text rendered literally and created no executable image/script nodes. Controlled delay showed the loading status. An offline request displayed the retryable error; after reconnection, retry succeeded.
- Tester did not rerun frontend component tests, typecheck, or build. Existing Frontend task evidence reports the component/workflow tests, frontend typecheck, and frontend production build as passing; those remain developer-owned results.
- The intentional offline simulation caused the expected browser network error. It is the evidence for the UI error/retry path, not a canonical deployment failure.

# Integration Validation

- **Browser-to-API:** Both real browser requests reached the canonical API and returned HTTP 200. Network request-body inspection confirmed complete sample input and the selected date for each morning.
- **API contract and source resolution:** Both supplied-morning API responses passed the recorded schema check; all refs resolved to source text. BE-R1 direct API behavior passed independently.
- **Failure and empty behavior:** Malformed JSON and valid empty input returned their documented distinct outcomes.
- **CORS:** Canonical browser-origin preflight returned HTTP 204 and allowed the required method/header/origin.
- **Repository handoff:** Fresh remote fetch matched owner-pushed commit `49688a7ca2340b54e851d208d0879ff535b905b6`; public reviewer access, tracked required artifacts, five-commit linear history, and final references were verified. Export images were readable and original focused-session times remain honestly unrecorded.
- The hosting endpoint did not expose a build SHA, so this test establishes deployed behavior and remote repository state, not cryptographic provenance of the served artifact. Build-SHA exposure is not an INT-04 acceptance requirement; all specified live behavior checks passed.

# End-to-End Validation

MCP Playwright was executed on `https://vouch.bataksi.web.id`. It verified page load, date selection, both supplied-morning flows, real browser-to-API POSTs, rendered item counts/warnings, and source disclosure. Controlled browser checks also verified pending/loading feedback, network failure/retry-success, and safe rendering of hostile HTML-like source text. The exact BE-R1 fixture was tested directly against the deployed API and passed. No localhost result was used to claim deployed E2E coverage.

# Manual Testing Checklist

No additional manual checks identified.

# Tested Tasks

Each task has one of the required statuses. “Completed” may rely on the developer's recorded focused evidence for implementation-owned boundary cases; fresh Tester observations are identified above and developer suites were not rerun or attributed to Tester.

| TASK_ID | Status | Validation Result |
|---|---|---|
| FEAT-001-BE-01 | Completed | Fresh malformed-JSON request returned HTTP 400 / `INVALID_JSON`. Existing backend task evidence records required-field, type, date, timestamp, timezone, duplicate-ID, and parser validation coverage. |
| FEAT-001-BE-02 | Completed | Fresh May 29/30 and BE-R1 responses had resolving refs; inspected source disclosures/text matched the corresponding source. Existing focused evidence covers collision handling, verbatim excerpts, and inert hostile input. |
| FEAT-001-BE-03 | Completed | Fresh API requests passed for both target mornings. Existing backend focused evidence covers the 23:00/07:00 boundaries, fixed offsets, and IANA/DST case; Tester did not rerun those developer-owned boundary tests. |
| FEAT-001-BE-04 | Completed | Fresh May 29 response and browser disclosure showed the corridor issue `newly_resolved` with opening/progress/resolution refs; May 30 had no stale open corridor item. Both live outputs passed enum/ref checks. Existing backend evidence covers all supported states/priorities and ambiguity cases. |
| FEAT-001-BE-05 | Completed | Fresh API checks passed success, malformed JSON, and empty-feed warning behavior. Existing backend task evidence covers generation-failure mapping and structured/privacy-safe logging; Tester did not rerun those developer tests. |
| FEAT-001-BE-06 | Completed | Current live sample behavior retained the one May 29 chronological corridor thread with all three source refs and no stale open May 30 thread; exact source text was inspected. |
| FEAT-001-BE-07 | Completed | Fresh May 30 response kept `evt_0006` as a distinct booking-name item and did not cite it in immigration backlog refs; task evidence covers both mornings and exact source mapping. |
| FEAT-001-BE-08 | Completed | Existing backend evidence records the B-01 deposit HTTP reproduction and source-specific no-show/safe/damage/occupancy/aircon fallback regressions. Fresh sample and BE-R1 responses had complete ref resolution; no claim that these focused suites were rerun by Tester. |
| FEAT-001-BE-09 | Completed | Exact current deployed BE-R1 POST returned two independent items with required own-only refs, exact text, `new_tonight`, and kitchen `pending` / laundry `fyi`. |
| FEAT-001-FE-04 | Completed | Existing Frontend task evidence records the approved frontend foundation, build, typecheck, and smoke test. Fresh deployed browser page and workflow loaded; Tester did not rerun the foundation suite/build. |
| FEAT-001-FE-01 | Completed | Playwright verified the date selector, both target mornings, action-priority grouping, counts, and warnings in the deployed browser. |
| FEAT-001-FE-02 | Completed | Playwright expanded source evidence and confirmed refs/text. A controlled HTML/script-like fixture remained literal with no executable nodes or handler execution. |
| FEAT-001-FE-03 | Completed | Playwright directly observed loading, simulated an offline failure, and observed successful retry after restoring connectivity. |
| FEAT-001-INT-01 | Completed | Both deployed browser requests reached the canonical API and rendered returned results; network evidence confirmed HTTP 200 and complete contract input. |
| FEAT-001-INT-02 | Completed | Inspected both browser request bodies: complete supplied hotel/events/prose and the respective selected dates were submitted, with no wrapper note. Both rendered 16/2 and 11/1 item/warning counts as expected. |
| FEAT-001-INT-03 | Completed | Fresh deployed browser-to-API workflow passed for both supplied mornings, including response rendering and source inspection. Existing owner evidence covers the composed runnable app integration. |
| FEAT-001-INT-04 | Completed | Fresh canonical API and deployed browser checks passed BE-R1, both supplied mornings, schema/ref checks, malformed JSON, empty warning, CORS, and browser-to-API behavior. The exact sample curl pipeline is referenced in `DECISIONS.md` and was executed. |
| FEAT-001-INT-05 | Completed | Both required owner-supplied export paths were readable and visibly contained conversation content; no credential/secret was visible. `DECISIONS.md` truthfully leaves the original focused-session times not recorded. |
| FEAT-001-INT-06 | Completed | Public GitHub repository reachable; fresh fetch matched `49688a7`; required tracked paths present in index and commit tree; five-commit linear history preserved; final browser/API/curl/artifact references verified. No commit or push was made. |

**Final decision: PASS.** **21 passed checks; 0 failed checks; 0 defects.** All **19 of 19** tasks are validated Completed against the recorded owner evidence and fresh scoped live/repository checks. Orchestrator may validate this report and decide the next workflow transition; Tester did not alter feature status.
