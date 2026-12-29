# Feature ID

FEAT-001 — Vouch Night-Shift Handover

# Test Decision

**FAIL — BE-R1 is fixed in the current local implementation but is still present in the deployed canonical API.** The owner-authorized QA sequencing exception permits this application retest; it does not waive remaining deliverables. INT-06 remains **Not Implemented / DEFERRED / NOT VERIFIED**. Overall feature completion is **NOT COMPLETE** pending the deployed BE-09 behavior and all remaining required handoff deliverables, including INT-06.

- Passed tests/checks in this retest: **15**.
- Failed application checks in this retest: **1** (deployed BE-R1 HTTP/API reproduction).
- Defects: **1**.
- Tasks validated Completed: **17 of 19**.
- Tasks validated Failed: **1 of 19** (INT-04 current deployment verification).
- Tasks Not Implemented / DEFERRED / NOT VERIFIED: **1 of 19** (INT-06).
- Backend and frontend developer suites/builds were not rerun by Tester; their existing readiness evidence is identified as prior evidence below.

# Passed Tests

## Current local reconciliation and HTTP/API boundaries

The local checks were run against the current working-tree application. The exact BE-R1 pair was:

- `review-kitchen-leak` — `Water leak by the kitchen remains unresolved.` — pending.
- `review-laundry-leak` — `Water leak in the laundry was resolved.` — resolved.

| Check | Result |
|---|---|
| Pure reconciliation targeted test | PASS — one independent kitchen item and one independent laundry item; each is `new_tonight`, with kitchen `pending` and laundry `fyi`; each has only its own event ref and exact original source text. |
| HTTP/API targeted test against local `createApp` | PASS — HTTP 200; same two independent items, expected states/priorities, own-only refs, and exact source text. |
| Missing-identity fallback reconciliation test | PASS — unlocated no-show, safe, damage, occupancy, and aircon pairs stayed independent, source-specific, and grounded. |
| Missing-identity deposit HTTP/API test | PASS — unrelated unlocated booking A pending deposit and booking B resolved deposit remained separate, with own-only refs/text and expected priority/state. |
| Local API supplied sample, 2026-05-29 | PASS — HTTP 200, 11 items, 18 sources, 1 warning, valid response fields, zero unresolved refs. |
| Local API supplied sample, 2026-05-30 | PASS — HTTP 200, 16 items, 24 sources, 2 warnings, valid response fields, zero unresolved refs. |

Commands run for the focused tests:

```sh
npx tsx --test --test-name-pattern='sample May 29/30 reconciliation|keeps unlocated no-show, safe, damage, occupancy, and aircon fallbacks source-specific|BE-R1 keeps unlocated kitchen and laundry leaks independent and grounded' test/reconcile.test.ts
npx tsx --test --test-name-pattern='B-01 deposit API reproduction keeps unlocated pending and resolved bookings independent|BE-R1 POST /handover keeps unlocated kitchen and laundry leaks independent' test/app.test.ts
```

Results: **3 pure reconciliation cases passed; 2 HTTP/API cases passed**. An inline Node/tsx HTTP smoke harness posted the unchanged sample hotel, events, and prose to the local API for both dates; both returned HTTP 200 and all refs resolved. The backend's full suite/build were not rerun by Tester; FEAT-001-BE-09 readiness evidence records the developer's focused checks, 25-test backend suite, and build as passing.

## MCP Playwright browser checks

MCP Playwright was executed against both the local Vite application (`http://127.0.0.1:43174/`, proxied to local API port 43173) and the canonical deployed browser (`https://vouch.bataksi.web.id/`).

1. Local browser loaded the Night-shift handover view.
2. Local browser submitted 2026-05-30 and rendered 16 items and 2 warnings; its same-origin API request returned 200.
3. Local browser submitted 2026-05-29 and rendered 11 items and 1 warning; its same-origin API request returned 200.
4. Local May 29 corridor-leak disclosure exposed `evt_0008`, `prose-005`, and `evt_0013` with their original text.
5. Deployed browser loaded the Night-shift handover view.
6. Deployed browser submitted 2026-05-30 and rendered 16 items and 2 warnings; the POST went to the canonical API and returned 200.
7. Deployed browser submitted 2026-05-29 and rendered 11 items and 1 warning; the POST went to the canonical API and returned 200.
8. Deployed May 29 corridor-leak disclosure exposed `evt_0008`, `prose-005`, and `evt_0013` with their original text.

These are sample-driven browser checks. The synthetic BE-R1 fixture was not inserted into the sample-driven UI; it was tested directly at both local and deployed HTTP/API boundaries. An earlier local browser attempt returned 502 while the temporary API process was unavailable; after the local API and Vite processes were started persistently, both local Playwright sample flows passed. The transient harness attempt is not counted as an application failure.

# Failed Tests

## Deployed canonical API does not include BE-09

Tester POSTed the exact BE-R1 two-event reproduction to `https://api.vouch.bataksi.web.id/handover` for `2026-05-30`. The API returned HTTP 200 but emitted **one combined item** with refs `review-kitchen-leak` and `review-laundry-leak`, text `Water leak in the laundry was resolved.`, and priority `act`. It did not emit the required independent kitchen `pending` item and laundry `fyi` item. Both IDs existed in the `sources` map with their exact input descriptions, but the item refs and output grouping were incorrect.

The public browser's ordinary sample flows succeeded, but the sample does not contain this synthetic kitchen/laundry pair and therefore does not demonstrate BE-09. Local implementation passing does not establish that the public deployment has the remediation.

# Defects

| DEFECT_ID | Severity | Owner | Category | Description |
|---|---|---|---|---|
| DEF-BE-R1-LIVE-01 | High | Backend Developer | Integration | The canonical deployed `POST /handover` combines the unrelated kitchen pending leak and laundry resolved leak into one item (`refs: [review-kitchen-leak, review-laundry-leak]`, laundry text, `act` priority). This contradicts BE-09 and differs from the current local implementation, which returns two independent own-source items. Related tasks: FEAT-001-BE-09 behavior is locally verified; FEAT-001-INT-04's deployment evidence is stale for the post-BE-09 build. |

# Backend Validation

- Current local pure reconciliation and HTTP/API focused tests passed for the exact BE-R1 fixture, including own-only refs, expected `pending`/`fyi` priorities, `new_tonight` states, and exact source text.
- Missing-identity fallback coverage passed locally for the five additional no-show, safe, damage, occupancy, and aircon categories, and at the HTTP/API boundary for the B-01 deposit reproduction.
- Current local API sample requests passed for both supplied mornings (2026-05-29 and 2026-05-30), with valid shape and all refs resolving.
- The canonical deployed API failed the BE-R1 behavior assertion despite returning HTTP 200. Its response combined both refs and had the wrong priority for the kitchen evidence. This demonstrates that the live deployment does not reflect BE-09.
- Tester did not rerun `npm test`, `npm run build`, or other developer-owned suites/builds. Backend readiness records those as passing after BE-09; this evidence applies to local code, not to the public deployed build.

# Frontend Validation

- Playwright was executed against both local Vite and the deployed canonical browser.
- Both supplied mornings rendered successfully in both browser contexts with matching selected dates and sample item/warning counts. Local requests reached the current local API and returned 200; deployed requests went to `https://api.vouch.bataksi.web.id/handover` and returned 200.
- The May 29 corridor-leak source disclosure exposed the opening event, prose progress excerpt, and resolution event verbatim in local and deployed browsers.
- The synthetic BE-R1 issue pair is not part of the sample-driven UI input and was therefore tested at the HTTP/API boundary, not represented as a browser fixture test.
- Tester did not rerun frontend component tests, typecheck, or build. Existing Frontend Ready evidence records 14 frontend tests, typecheck, and build passing after BE-09.

# Integration Validation

- Local reconciliation → local HTTP/API integration passed for BE-R1. Current local application also returned successful, fully referenced sample responses for both target mornings.
- Deployed browser → deployed canonical API integration passed for the normal supplied sample workflow on both mornings. However, the direct deployed API BE-R1 reproduction failed the required grouping, priority, and own-only reference assertions.
- INT-04 was verified for the prior deployment before BE-09. That prior evidence is now **stale for post-BE-09 behavior**: the tested public endpoint does not include the local remediation. INT-04 is reported Failed for this retest; owner: Backend Developer, task: FEAT-001-INT-04. No live fix or deployment of BE-09 is claimed.
- INT-06 remains **Not Implemented / DEFERRED / NOT VERIFIED**. No repository handoff, commit/push, reviewer-accessibility, history, or final-reference verification was done by Tester.

# End-to-End Validation

MCP Playwright was available and executed. The 8 browser checks listed under Passed Tests succeeded across local and deployed browser contexts: load, both sample mornings per context, successful API integration, and May 29 source inspection. The deployed sample UI does not accept a custom synthetic BE-R1 fixture; that exact regression was separately exercised through direct local and deployed API POSTs. The local API passed and the deployed API failed. No overall PASS is claimed.

# Manual Testing Checklist

- **Check ID:** MTC-BE-09-LIVE
  - **What the user should verify:** The canonical API deployment returns BE-09's independent, source-grounded result for the kitchen/laundry reproduction.
  - **Steps to perform:** After the owner-authorized deployment update, POST the two exact events from the BE-R1 fixture in this report to `https://api.vouch.bataksi.web.id/handover` with hotel timezone `+08:00`, empty `proseText`, and morning date `2026-05-30`; inspect item refs, text, priority, state, and source map.
  - **Expected result:** HTTP 200 and exactly two independent items: kitchen only `review-kitchen-leak`, `pending`, `new_tonight`; laundry only `review-laundry-leak`, `fyi`, `new_tonight`; each source text matches its event description.
  - **Notes/context:** Current deployed result fails this check. Local result passed. INT-04 deployment evidence is stale for BE-09.
- **Check ID:** MTC-INT-06
  - **What the user should verify:** The final repository handoff and submission references are available to the intended reviewer and retain full history.
  - **Steps to perform:** When owner-authorized handoff work is complete, verify required artifacts and `AGENTS.md` are tracked, the intended repository is reviewer-accessible with full history retained, and final handoff references include the exact browser/API URLs, tested sample curl command, `DECISIONS.md`, and both conversation-export paths.
  - **Expected result:** Repository and required handoff references are accessible and verified without a history rewrite or exposure of secrets.
  - **Notes/context:** INT-06 remains **Not Implemented / DEFERRED / NOT VERIFIED**. Tester did not commit, push, or verify repository access.

# Tested Tasks

Statuses use only `Completed`, `Failed`, or `Not Implemented`. A completed task means its scoped acceptance evidence passed; INT-04 is Failed because the deployed endpoint does not reflect BE-09. INT-06 is not complete and remains deferred/unverified.

| TASK_ID | Status | Validation Result |
|---|---|---|
| FEAT-001-BE-01 | Completed | Existing backend-suite evidence passed request validation, invalid-input and malformed-JSON behavior. Tester did not rerun the suite. |
| FEAT-001-BE-02 | Completed | Existing backend-suite evidence passed source indexing, original text preservation, and source resolution. Tester did not rerun the suite. |
| FEAT-001-BE-03 | Completed | Existing backend-suite evidence passed timezone shift selection/cutoff and supplied-morning cases. Fresh local API sample checks passed both mornings with resolved refs. |
| FEAT-001-BE-04 | Completed | Existing backend-suite evidence passed reconciliation states/priorities, ambiguity behavior, and grounded refs; fresh targeted checks confirmed relevant local behavior. |
| FEAT-001-BE-05 | Completed | Existing route/error/logging evidence remains; current local BE-R1 HTTP/API response passed. Full suite was not rerun by Tester. |
| FEAT-001-BE-06 | Completed | Existing focused evidence and current local sample/browser checks support the one May 29 `newly_resolved` corridor thread and no stale open May 30 leak. |
| FEAT-001-BE-07 | Completed | Existing focused evidence and browser/sample checks retain booking mismatch separation; no regression was observed in the supplied mornings. |
| FEAT-001-BE-08 | Completed | Fresh local fallback test passed for no-show, safe, damage, occupancy, and aircon; local HTTP/API deposit reproduction passed with separate own-source items. |
| FEAT-001-BE-09 | Completed | Exact kitchen/laundry fixture passed at current local reconciliation and HTTP/API boundaries with separate own-only refs, expected priorities/states, and exact source text. Developer-recorded full backend suite/build also passed; not rerun by Tester. |
| FEAT-001-FE-04 | Completed | Existing frontend foundation test/typecheck/build evidence passed; not rerun by Tester. |
| FEAT-001-FE-01 | Completed | Local and deployed Playwright sample flows rendered action-priority sections, counts, warnings, and both selected dates. |
| FEAT-001-FE-02 | Completed | Local and deployed May 29 source disclosures exposed the exact three leak sources; existing component safety evidence remains. |
| FEAT-001-FE-03 | Completed | Existing lifecycle/retry test evidence remains. Current browser checks covered successful requests; loading/error/retry suites were not rerun. |
| FEAT-001-INT-01 | Completed | Current local and deployed browser sample flows reached their respective API and rendered successful responses; deployed BE-09-specific behavior is separately tracked under INT-04. |
| FEAT-001-INT-02 | Completed | Both browser contexts used sample input for 2026-05-29 and 2026-05-30; counts and successful API responses matched expected sample evidence. |
| FEAT-001-INT-03 | Completed | Current local Vite/API browser composition passed for both mornings; deployed normal sample integration also passed. |
| FEAT-001-INT-04 | Failed | Previously verified for the prior deployment, but now stale for BE-09: the canonical deployed API returned one combined BE-R1 item and failed expected independent refs/priorities. Backend Developer owns this task. |
| FEAT-001-INT-05 | Completed | Existing report evidence records two readable AI conversation exports reviewed for visible credentials/secrets; not rechecked in this retest. Original session times remain unrecorded. |
| FEAT-001-INT-06 | Not Implemented | **DEFERRED / NOT VERIFIED** — owner commits/pushes, repository accessibility/full-history verification, and final handoff references remain outstanding. Tester performed no commit, push, or repository verification. |

**Final decision: FAIL.** Retest totals: **15 passed, 1 failed, 1 defect**. The local BE-09 behavior passes, but the public canonical API still groups the exact unrelated kitchen/laundry issues. INT-04 prior-deployment evidence is stale for this remediation, and INT-06 remains **Not Implemented / DEFERRED / NOT VERIFIED**. Overall feature completion is **NOT COMPLETE**.
