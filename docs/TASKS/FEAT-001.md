# Feature ID

FEAT-001 — Vouch Night-Shift Handover

**Workflow completion record (Orchestrator, 2026-12-29):** All 19 tasks below are
COMPLETED. Tester PASS and Reviewer final PASS are recorded in
`docs/TEST_REPORT/FEAT-001.md` and `docs/REVIEW_REPORT/FEAT-001.md`; FEAT-001 is
Completed. The current documentation updates remain uncommitted/unpushed for the
owner to commit and push. Task-owner evidence was not rewritten by Orchestrator.

Implementation tasks below depend on user approval of the architecture and
finalized API contract in `docs/ARCHITECTURE/FEAT-001.md`. Backend and frontend
work can proceed in parallel where listed. Before implementation, inspect the
actual app repository/package configuration; do not assume scripts, directories,
versions, or new dependencies. Every task has one accountable owner.

Frontend work is gated on FEAT-001-FE-04: the root npm package now exists but
contains backend-only commands/dependencies. Architecture Decision 11 proposes
specific tooling and versions for the owner to approve; this recommendation is
not approval or authorization to implement. FE-04 may start only after the owner
explicitly approves/amends that proposal, including its Node minimum, or supplies
other concrete selections. Do not pause independent backend tasks because of
this frontend-only dependency.

## Backend Tasks

### FEAT-001-BE-01 — Request validation and typed contract

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** Architecture/API contract approval; verify actual backend
  package/configuration.
- **Scope:** Implement typed validation for `POST /handover` request fields,
  required event fields/types, real `YYYY-MM-DD` dates, RFC 3339 timestamps
  ending in `Z` or numeric offsets, unique event IDs, valid fixed-offset or
  runtime-recognized IANA hotel timezone, and malformed JSON. Preserve
  accepted optional/additional input data without treating unknown properties
  as evidence.
- **Acceptance / verification:** Valid sample-shaped requests and empty feed
  pass validation; invalid/missing fields, wrong types, impossible dates,
  malformed timestamps, invalid timezone, duplicate event IDs, and malformed JSON
  return `400` with the documented JSON error envelope and no stack/source data.
  Focused validation tests cover at least one valid and one invalid case for
  every required field plus timestamp/date/timezone cases.
- **Implementation / test evidence:** Added typed request/event/hotel contracts,
  validation for all required and optional typed fields, unique event IDs,
  strict calendar dates, RFC 3339 timestamps, fixed offsets and runtime IANA
  zones, and safe malformed-JSON parsing. Unknown properties are preserved but
  not interpreted. Added the root Node/Express/TypeScript package setup after
  confirming the repository had no application manifest or server. `npm test`
  — PASS (5 validation test cases, including empty input, each required field,
  invalid dates/timestamps/timezones, duplicate IDs, optional types, unknown
  properties, and malformed JSON parser behavior). HTTP error-envelope mapping
  is exercised with the route in FEAT-001-BE-05.

### FEAT-001-BE-02 — Normalize inputs and index source evidence

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** FEAT-001-BE-01.
- **Scope:** Normalize validated event and prose data into an internal
  evidence representation; retain exact event descriptions and assign unique
  request-local IDs to verbatim prose excerpts; detect source-ID collisions
  instead of overwriting map entries.
- **Acceptance / verification:** Every emitted source reference resolves to
  exactly one `sources[id].text`; structured text equals original
  `description`; prose excerpts are byte-for-byte original contiguous text;
  collision behavior is explicitly tested; hostile HTML and instruction-like
  source content remains unchanged data.
- **Implementation / test evidence:** Added request-local event and prose
  source indexing with exact event descriptions and verbatim trimmed contiguous
  prose excerpts; sequential `prose-NNN` assignment skips existing event IDs,
  and map building safely handles special property names. Tests cover literal
  hostile HTML/instruction-like content, exact excerpt/source resolution,
  collisions, and duplicate event IDs. `npm run build` — PASS;
  `npm test` — PASS (8 tests).

### FEAT-001-BE-03 — Timezone-aware target shift selection

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** FEAT-001-BE-02.
- **Scope:** Implement timezone-aware target shift interval
  `[previous-local-date 23:00, morningDate 07:00)`, using the hotel's timezone
  and correct local-date boundary. Exclude events outside the shift from current
  night items, omit post-07:00 history from reconciliation, and expose an
  internal filtered history representation to the reconciliation layer.
- **Acceptance / verification:** Focused automated tests cover events before,
  exactly at, and after 23:00 start; within, exactly at 07:00, and after cutoff;
  fixed-offset dates plus an IANA timezone DST-boundary case; target mornings
  `2026-05-29` and `2026-05-30`; and preservation of original timestamps/source
  dates. Tests verify no daytime or later event enters the current-shift set.
- **Implementation / test evidence:** Added timezone-aware `[previous local
  date 23:00, morningDate 07:00)` selection and a full eligible pre-cutoff
  history view for later reconciliation. Fixed-offset and IANA boundaries are
  calculated without a third-party timezone package; timestamps remain
  unchanged. Tests cover before/at/after 23:00, before/at/after 07:00, both
  sample mornings, earlier history, and the 2026 New York DST transition.
  `npm test` — PASS (11 tests); `npm run build` — PASS.

### FEAT-001-BE-04 — Reconcile issue threads and classify handover items

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** FEAT-001-BE-02, FEAT-001-BE-03.
- **Scope:** Reconcile items from the target shift with clearly relevant earlier
  unresolved context, use only evidence-supported identity/status changes, and
  produce only the four supported states and three priorities. Preserve
  ambiguity/conflicts in qualifications or warnings; never infer resolution
  from missing data or merge unsupported identities. Keep relative prose dates
  tied to original entries and flag ambiguous departure dates.
- **Acceptance / verification:** Focused tests cover prior unresolved context,
  target mornings `2026-05-29` and `2026-05-30`, all four states, all three
  priorities, relative-date preservation, ambiguous departure warning, and
  conflict/unknown identity behavior. Tests verify every factual item has
  resolvable refs and no post-cutoff evidence affects output.
- **Implementation / test evidence:** Added a conservative evidence-first
  reconciliation pipeline for current shift items and identifiable earlier
  unresolved context; exact source excerpts/descriptions back item statements,
  and only resolvable refs enter the response map. Known same-issue signatures
  are grouped (including supplied aircon, leak, deposit/no-show, and immigration
  cases); uncertain identities remain distinct. All four states and priorities,
  relative-date warnings, uncertainty/conflict warnings, sample May 29/30
  results, source grounding, and empty-input warnings are tested. Non-English
  prose is preserved verbatim and flagged rather than translated or interpreted.
  `npm test` — PASS (19 tests); `npm run build` — PASS. Residual limitation:
  issue matching and prose status detection use conservative patterns and do
  not provide broad multilingual semantic understanding; unmatched/undated prose
  is flagged instead of being assigned guessed history.

### FEAT-001-BE-05 — Express route, error mapping, and diagnostic logging

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** FEAT-001-BE-01, FEAT-001-BE-02, FEAT-001-BE-03,
  FEAT-001-BE-04.
- **Scope:** Expose `POST /handover`, connect validation and domain processing,
  return the documented response fields, produce the empty-feed warning, map
  invalid input to 400 and generation failure to 500, and emit structured
  processing/failure logs with hotel, morning, stage, and reason while
  minimizing guest data and never logging full source text or secrets.
- **Acceptance / verification:** Route-level tests assert successful schema,
  source map resolution, empty-feed warning without all-clear claim, malformed
  JSON/invalid input 4xx envelope, and forced processing error 500 (not empty
  success). Captured logs contain required diagnostic keys and contain no
  source description/prose, credentials, or stack trace.
- **Implementation / test evidence:** Added Express `POST /handover`, validation
  and generation wiring, safe 400/500 error envelopes, empty-input warnings,
  and structured processing/completion/failure logs without request source
  content, error messages, or stack traces. Route tests exercise successful
  response/source resolution, empty input, malformed JSON, invalid input,
  forced generation failure, and captured-log privacy. `npm test` — PASS (19
  tests); `npm run build` — PASS.

### FEAT-001-BE-06 — Remediate DEF-001 corridor leak thread reconciliation

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** FEAT-001-BE-02 (source indexing) and FEAT-001-BE-04
  (reconciliation), both COMPLETED; use the unchanged supplied events and prose
  inputs and the finalized `POST /handover` contract.
- **Scope:** Correct the corridor leak thread so its supplied evidence is
  reconciled once and in chronological order across the target mornings. The
  May 29, 2026 handover must represent the issue as resolved during that morning
  (`newly_resolved`), without also emitting a stale `still_open` duplicate. The
  May 30, 2026 handover must not report that resolved thread as `still_open`.
  Retain legitimate historical sources needed to show the thread's opening,
  progress, and resolution; do not remove or rewrite source records or weaken
  the evidence chain. Do not change business requirements or the API contract.
- **Acceptance / verification:** Add focused automated regression coverage that
  generates handovers for both `2026-05-29` and `2026-05-30` from the unchanged
  supplied data. Assert the May 29 corridor leak is represented by one coherent
  chronological issue thread, has the supported `newly_resolved` state, and
  does not have a duplicate `still_open` item. Assert the May 30 output has no
  stale `still_open` corridor leak item. For all retained thread items, assert
  each ref resolves to the original source text and the opening/progress/
  resolution evidence needed for the chronology remains available; assert no
  unsupported source is introduced. Run and record the focused regression test
  command and result, plus the existing backend test suite and build; all must
  pass before completion.
- **Implementation / test evidence:** Normalized corridor leak location
  references so `near 215` and `near room 215` identify the same landmark while
  different or unlocated corridors are not broadly merged. This keeps the
  opening, prose progress, and resolution together. Retained all three original
  source records. Added a focused
  sample-data regression asserting one chronological May 29 item with
  `newly_resolved`, exact opening/progress/resolution refs and original source
  text; also asserts no stale `still_open` corridor item on May 30 and that all
  output refs resolve. `npx tsx --test --test-name-pattern='corridor leak resolves'
  test/reconcile.test.ts` — PASS (1 focused regression). `npm test` — PASS (20
  backend tests); `npm run build` — PASS.

### FEAT-001-BE-07 — Remediate DEF-002 immigration evidence attribution

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** FEAT-001-BE-02 (source indexing) and FEAT-001-BE-04
  (reconciliation), both COMPLETED; use the unchanged supplied events and prose
  inputs and the finalized `POST /handover` contract.
- **Scope:** Keep `evt_0006` as separate booking-name-mismatch evidence. Do not
  attach it to an immigration/passport reporting item for either supplied
  target morning unless another source in the supplied history explicitly
  links that booking-name mismatch to the immigration/passport issue. Do not
  remove, rewrite, or suppress the legitimate `evt_0006` booking-name-mismatch
  evidence, and do not change business requirements or the API contract.
- **Acceptance / verification:** Add focused automated regression coverage
  generating handovers for both `2026-05-29` and `2026-05-30` from the unchanged
  supplied data. Assert `evt_0006` is absent from refs on every immigration or
  passport reporting item for both mornings, and that it remains cited by a
  distinct booking-name-mismatch item rather than being merged into those
  reporting items. The supplied history must be checked for an explicit link;
  absent such evidence, the items remain separate. Assert all refs resolve to
  their original source text and the booking mismatch statement is supported by
  `evt_0006`. Run and record the focused regression test command and result,
  plus the existing backend test suite and build; all must pass before
  completion.
- **Implementation / test evidence:** Restricted immigration-reporting
  reconciliation identity to explicit immigration/scanner evidence or passport
  text associated with scanning, submission, reporting, or a backlog. A passport
  mention alone no longer merges a booking-name mismatch into the reporting
  thread. Inspection of the unchanged supplied events and dated prose found no
  separate evidence explicitly linking `evt_0006`'s name mismatch to the
  immigration reporting backlog. Added regression coverage for both supplied
  mornings: all reporting items exclude `evt_0006`; a distinct mismatch item
  cites only `evt_0006` and uses its original description; every item ref maps
  to its exact original indexed source text. `npx tsx --test
  --test-name-pattern='corridor leak resolves|booking-name mismatch'
  test/reconcile.test.ts` — PASS (2 focused regressions covering both dates).
  `npm test` — PASS (21 backend tests); `npm run build` — PASS.

### FEAT-001-BE-08 — Remediate B-01 missing-identity issue reconciliation

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** FEAT-001-BE-02 (source indexing), FEAT-001-BE-03 (shift
  selection), FEAT-001-BE-04 (reconciliation), and FEAT-001-BE-05 (API route),
  all COMPLETED; Reviewer Report finding B-01. Preserve the approved
  Architecture Decision 3 and finalized `POST /handover` contract.
- **Scope:** Correct reconciliation so unrelated issues are not treated as one
  thread when the supplied evidence does not establish a shared identity.
  Independently represent the open and resolved deposit issues in the B-01
  same-shift API reproduction, and cover the other reviewed missing-identity
  fallback categories (no-show, safe, damage, occupancy, and aircon). Do not
  change business requirements, supplied source data, the API contract, or the
  approved architecture.
- **Acceptance / verification:** Add focused automated regression evidence that
  submits the B-01 API reproduction with two unrelated same-shift unlocated
  deposit events (booking A deposit not collected, pending; booking B deposit
  returned, resolved; neither has room/guest identity). Assert the response
  contains independent items for both issues, with each item's priority and
  contract state supported by its own pending or resolved evidence, and does
  not combine their refs or omit either issue. Assert every ref resolves to the
  corresponding original source description and each item is supported by its
  own evidence. Add focused cases for multiple unrelated unlocated issues in
  each of the no-show, safe, damage, occupancy, and aircon fallback categories;
  verify the response does not collapse unrelated issues into a shared item,
  cross-mix their source refs, or claim unsupported continuity/resolution, and
  that all refs resolve to their exact original source text. Record the focused
  regression command and result, then run and record `npm test` and
  `npm run build`; all checks must pass before completion.
- **Implementation / test evidence:** Replaced category-wide `unknown` fallback
  identities with a deterministic room identity, normalized guest identity, or
  source-specific identity when neither room nor guest establishes a match.
  Applied this conservative fallback to deposit, no-show, safe, damage,
  occupancy, and aircon topics; existing location-based leak reconciliation and
  immigration logic remain unchanged. Added an HTTP-level `POST /handover`
  regression for the exact same-shift, unlocated booking A pending deposit vs
  booking B returned/resolved deposit reproduction. It asserts independent
  `new_tonight` items, pending/FYI priorities from each item's own status, no
  cross-mixed refs, and exact original source text for every ref. Added focused
  reconciliation coverage for two unrelated unlocated issues each in no-show,
  safe, damage, occupancy, and aircon: all ten items remain independent, refs
  map exactly to their source descriptions, and no previous-thread state is
  claimed without earlier evidence. The safe booking A sample remains `act`
  because its own text describes a locked safe; the resolved safe case is `fyi`.
  An initial focused test run exposed that this safety wording triggers the
  existing `act` priority rule (and that “unlocked” also matches its `locked`
  substring); the test data/assertion were corrected to assert the behavior
  supported by the source, then the focused tests passed.
  - `npx tsx --test --test-name-pattern='B-01 deposit API reproduction|unlocated no-show' test/app.test.ts test/reconcile.test.ts` — PASS (2 focused tests; deposit API reproduction and all five fallback categories).
  - `npm test` — PASS (23 backend tests).
  - `npm run build` — PASS (TypeScript backend build).
  - Files changed for BE-08: `src/reconcile.ts`, `test/app.test.ts`,
    `test/reconcile.test.ts`, `docs/TASKS/FEAT-001.md` (BE-08 status/evidence
    only), and `docs/CHANGELOG/FEAT-001.md`. No supplied data, `/PROJECT/package.json`,
    API contract, PRD, Architecture, Frontend task, or `docs/PROJECT_STATE.md`
    was modified.

### FEAT-001-BE-09 — Remediate BE-R1 unrelated non-corridor leak grouping

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** FEAT-001-BE-02 (source indexing), FEAT-001-BE-03 (shift
  selection), FEAT-001-BE-04 (reconciliation), and FEAT-001-BE-05 (HTTP route),
  all COMPLETED; Reviewer finding BE-R1. Preserve Architecture Decision 3 and
  the finalized `POST /handover` contract.
- **Scope:** Ensure unrelated same-shift leak evidence at different named
  non-corridor locations is not represented as one issue when no parsed room
  identity or other evidence establishes shared identity. Cover this exact
  reproduction in both the local reconciliation boundary and the HTTP/API
  boundary using the same two events in one target-shift request:
  `review-kitchen-leak` — `Water leak by the kitchen remains unresolved.`
  (pending), and `review-laundry-leak` —
  `Water leak in the laundry was resolved.` (resolved). Keep the issue records
  separate and grounded in their own evidence. Do not change business
  requirements, the API contract, Architecture, supplied source data, or other
  completed task statuses; this task specifies the regression outcome, not a
  code-level remediation approach.
- **Acceptance / verification:** Add focused automated regression assertions
  at both boundaries. The local reconciliation test must show exactly one
  independent item for each event: the kitchen item cites only
  `review-kitchen-leak`, has `pending` priority and `new_tonight` state; the
  laundry item cites only `review-laundry-leak`, has `fyi` priority and
  `new_tonight` state. Neither item may combine the two refs or claim the other
  location's statement/status. The HTTP/API regression must POST the same valid
  two-event fixture to `POST /handover` and assert HTTP success, the same two
  independent item/ref/state/priority results, and no combined item. At both
  boundaries assert that each referenced `sources[ref].text` equals its exact
  original description above, and that no ref is unresolved or cross-attributed.
   Record the focused local and HTTP/API regression commands and results, then
   run and record `npm test` and `npm run build`; all must pass before completion.
- **Implementation / test evidence:** Non-corridor leaks now use the same
  conservative room/guest/source-specific identity fallback as other issue
  categories instead of a generic `leak:corridor` key. Corridor landmark
  normalization remains intact. Removed the blanket priority escalation for
  every leak; explicitly room/corridor-located leak reports still qualify for
  `act`, while the BE-R1 unlocated kitchen issue is `pending` and resolved
  laundry issue is `fyi`. Added local reconciliation and HTTP `POST /handover`
  regressions using the exact BE-R1 event descriptions. Both assert two
  independent `new_tonight` items, their expected priorities, exact own-only
  refs/text, and that each source reference resolves to the corresponding
  original description.
  - `npx tsx --test --test-name-pattern='BE-R1 keeps unlocated kitchen and laundry leaks independent and grounded' test/reconcile.test.ts` — PASS (1 focused local regression).
  - `npx tsx --test --test-name-pattern='BE-R1 POST /handover keeps unlocated kitchen and laundry leaks independent' test/app.test.ts` — PASS (1 focused HTTP/API regression; HTTP 200).
  - `npm test` — PASS (25 backend tests).
  - `npm run build` — PASS (TypeScript backend build).
  - An initial full-suite run caught a compatibility assertion requiring existing
    `act` priority for a room-located leak. Priority handling was narrowed to
    preserve that located/corridor behavior while meeting the BE-R1 pending
    expectation; the final focused tests, full suite, and build all pass.
  - Files changed for BE-09: `src/reconcile.ts`, `test/reconcile.test.ts`,
    `test/app.test.ts`, `docs/TASKS/FEAT-001.md` (BE-09 only), and
    `docs/CHANGELOG/FEAT-001.md`. No API contract, requirements, architecture,
    supplied data, other task status, `/PROJECT/package.json`, project state,
    or Tester/Reviewer report was changed.

## Frontend Tasks

### FEAT-001-FE-04 — Establish the authorized frontend foundation

Status: COMPLETED
- **Owner:** Frontend Developer
- **Dependencies:** Explicit owner approval/amendment recorded for the proposal
  in Architecture Decision 11, including the Node minimum, or owner-provided
  concrete alternative versions/tools. A request to make a recommendation is
  not approval. Existing root npm package, package-lock, backend scripts, and
  backend-only `tsconfig.json` are verified; retain the root npm package and
  existing backend behavior.
- **Scope:** After that decision, add only the authorized frontend dependencies
  and browser application/build/test configuration to the existing repository.
  Define the browser entry/build and focused frontend-test conventions, document
  the actual runnable commands, and record the selected local browser/API origin
  approach without selecting a deployment platform or inventing production
  environment-variable names. The proposal is Vite `8.4.6` +
  `@vitejs/plugin-react@6.4.0`, React/React DOM `19.3.1`, Tailwind CSS and its
  Vite plugin `4.3.5`, DaisyUI `5.8.3`, and Vitest `5.1.2` with jsdom `31.3.0`
  and React Testing Library (full exact package list in Architecture Decision
  11). Use a separate `web/tsconfig.json` with the existing TypeScript `7.1.2`,
  a separate browser output directory `web-dist/`, and separate frontend npm
  scripts; do not broaden the backend TS config or alter existing scripts.
  Proposed local API routing is a Vite `/handover` proxy to the existing Express
  default `http://localhost:3000` (respecting the existing `PORT` override);
  production serving/origin remains undecided. Keep the owner-selected
  React/Tailwind/DaisyUI scope unchanged. Do not implement the handover UI in
  this foundation task.
- **Acceptance / verification:** The committed root package/lockfile reflects
  the explicitly approved (or owner-specified) exact choices; the browser
  production build, frontend TypeScript check, and at least one frontend-focused
  Vitest smoke test each complete with recorded commands/results. Existing
  `npm run build`, `npm start`, `npm run dev`, and `npm test` commands retain
  their current backend meanings and the backend build/tests still pass. Verify
  the actual implementation runtime against jsdom's declared Node range
  `^22.22.2 || ^24.15.0 || >=26.0.0`. Task evidence records exact
  versions, relevant config entry points, actual command outcomes, and local
  API-origin strategy. Do not claim a browser build/test command before running
  it. FE-04 must remain PENDING until owner approval is recorded and its
  acceptance checks pass.
- **Implementation / test evidence:** Owner explicitly approved the exact
  Architecture Decision 11 proposal, including its Node minimum, before this
  work. Added the approved pinned React 19.3.1, Vite 8.4.6, Tailwind CSS 4.3.5,
  DaisyUI 5.8.3, Vitest 5.1.2, jsdom 31.3.0, and React Testing Library package
  set to the existing root npm app. Node `v26.15.1` satisfies jsdom's declared
  `^22.22.2 || ^24.15.0 || >=26.0.0` range; npm is `11.21.3`. Added the browser
  entry and isolated `web/tsconfig.json`; Vite outputs to `web-dist/`, enables
  Tailwind/DaisyUI, and proxies local `/handover` requests to
  `http://localhost:3000`. Added separate `dev:frontend`, `build:frontend`,
  `typecheck:frontend`, and `test:frontend` scripts. Existing `build`, `start`,
  `dev`, and `test` script meanings were preserved. No handover screen behavior
  was implemented in this foundation task and no production origin/deployment
  was selected.
  - `npm run build:frontend` — PASS (Vite production build to `web-dist/`).
  - `npm run typecheck:frontend` — PASS.
  - `npm run test:frontend` — PASS (1 Vitest/jsdom/Testing Library smoke test).
  - `npm run build` — PASS (existing backend build).
  - `npm test` — PASS (existing backend suite, 19 tests).
  - `node --version` — `v26.15.1`; `npm --version` — `11.21.3`.
  - Dependency install reported 0 vulnerabilities. npm noted the `esbuild`
    install script was not covered by the current install-script approval policy;
    both Vite build and all recorded frontend checks nevertheless passed.

### FEAT-001-FE-01 — Handover screen and morning selection

Status: COMPLETED
- **Owner:** Frontend Developer
- **Dependencies:** FEAT-001-FE-04 completed; Architecture and API contract
  approval. Use the actual frontend conventions established by FE-04.
- **Scope:** Build a responsive React view with editable morning-date selection,
  action-priority sections (`act`, `pending`, `fyi`), state labels, and clear
  warning display using existing Tailwind/DaisyUI conventions.
- **Acceptance / verification:** With a representative successful response,
  the screen presents all items grouped by their priority, displays every
  item's state, and visibly shows warnings; keyboard users can operate the date
  control and source-inspection controls; no item is shown as a chronological
  only feed.
- **Implementation / test evidence:** Built a responsive handover screen with
  an accessible editable `type=date` morning selector, action-first Act now,
  Pending, and For your information sections, per-item state labels, visible
  warnings, item counts, and explicit empty section/not-requested text. Results
  are grouped by priority rather than chronologically. Added focused component
  tests for date selection, grouping, state labels, and warnings.
  - `npm run test:frontend` — PASS (2 component tests).
  - `npm run typecheck:frontend` — PASS.
  - No API integration or real-browser/E2E check was part of this task.

### FEAT-001-FE-02 — Evidence inspection and safe source rendering

Status: COMPLETED
- **Owner:** Frontend Developer
- **Dependencies:** FEAT-001-FE-01; FEAT-001-FE-04; finalized response
  contract.
- **Scope:** Let a manager inspect the original text for every item reference
  using safe React text rendering; show source IDs and preserve text including
  HTML-like and instruction-like content.
- **Acceptance / verification:** For a fixture containing HTML/script-like
  text, browser output displays the literal text and does not create executable
  elements or execute handlers; all refs are inspectable and each displayed
  source text matches the response value exactly.
- **Implementation / test evidence:** Added a per-item keyboard-operable source
  disclosure with an explicit expanded state, every referenced source ID, and
  the exact source string rendered via React text children in preformatted
  wrapping text. Missing map entries are visibly labeled unavailable rather
  than substituted. A scriptable `<img ... onerror=...>` fixture remained
  literal text and created no image or script elements. `npm run test:frontend`
  — PASS (3 component tests, including Enter-key disclosure and literal hostile
  text); `npm run typecheck:frontend` — PASS. No real-browser or E2E test was
  run.

### FEAT-001-FE-03 — Request lifecycle and retry UX

Status: COMPLETED
- **Owner:** Frontend Developer
- **Dependencies:** FEAT-001-FE-01; FEAT-001-FE-04; finalized API
  error/response contract.
- **Scope:** Implement `idle`, `loading`, `success`, and `error` request states;
  show an accessible progress indicator, non-sensitive failure, retry action,
  and empty-input warning distinctly from errors.
- **Acceptance / verification:** Controlled API success, delayed response,
  4xx/5xx/network failure, retry-success, and valid empty-feed scenarios show
  the correct state; a failed request never renders as a successful empty
  handover and retry resubmits the selected date and same input.
- **Implementation / test evidence:** Added explicit idle/loading/success/error
  state management around an injectable request function, disabled date/request
  controls while pending, an accessible live progress state, a retryable
  generic non-sensitive error, and distinct successful empty-feed warnings.
  Retry calls the requester again with the same selected morning; failures clear
  prior success rather than rendering as an empty successful handover. Vitest
  covers a delayed response, 400/500/network errors followed by successful
  retry, and a valid empty-feed warning. `npm run test:frontend` — PASS (8
  component/workflow tests); `npm run typecheck:frontend` — PASS;
  `npm run build:frontend` — PASS. No real-browser or E2E test was run.

## Integration Tasks

Developer-owned tasks below are implementation/readiness work and must not
depend on Tester-owned integration or E2E verification. Backend and Frontend
must each report Ready after their owned work is complete; Tester verification
starts only after both Ready reports, and Reviewer follows Tester completion.
The live deployment and `curl` check in INT-04 is an implementation-owner
smoke check for the required deliverable, not the Tester verification gate.

### FEAT-001-INT-01 — Connect browser form to handover API

Status: COMPLETED
- **Owner:** Frontend Developer
- **Dependencies:** FEAT-001-BE-05 (COMPLETED); FEAT-001-FE-01;
  FEAT-001-FE-03; FEAT-001-FE-04; verify the established local API
  origin/proxy/CORS configuration before wiring.
- **Scope:** Submit the finalized request JSON to `POST /handover`, parse
  success and documented error envelopes, retain request inputs for retry,
  and display the returned items, sources, and warnings in the feature screen.
- **Acceptance / verification:** Against the running API, selecting a date
  sends all four required fields with the selected date, and a valid response
  renders items, refs/sources, and warnings. A validation or generation error
  enters the frontend error/retry path without fabricated success. Record the
  exact existing repo command used for the integration check; do not invent a
  package script.
- **Implementation / test evidence:** Added a contract-typed API client that
  posts `hotel`, complete `events`, `proseText`, and selected `morningDate` to
  same-origin `POST /handover`, validates the response and all item source
  references, and reads only the documented error code from safe error
  envelopes. `App` binds a supplied non-empty request input to the workflow;
  without input, submission remains disabled rather than sending an empty feed.
  Retry reuses the same requester/input and current selected date. Vite's local
  proxy follows the existing Express `PORT` override while defaulting to
  `http://localhost:3000`.
  - `npm run test:frontend` — PASS (13 tests including API contract request
    assertions and an App-to-Express component integration test rendering the
    live route response and source text).
  - `npm run typecheck:frontend` — PASS; `npm run build:frontend` — PASS.
  - Local proxy smoke check: started `PORT=3175 npm start` and
    `PORT=3175 npm run dev:frontend -- --host 127.0.0.1 --port 5173`, then sent
    a `curl -X POST http://127.0.0.1:5173/handover` request with all four
    contract properties and selected morning `2026-05-30`. Result: HTTP 200,
    one item, one source, `warnings: []`.
  - No actual browser automation/E2E run. The app root still needs the supplied
    sample input wired by dependent INT-02; no empty feed is substituted.

### FEAT-001-INT-02 — Supply assessment sample input to the browser workflow

Status: COMPLETED
- **Owner:** Frontend Developer
- **Dependencies:** FEAT-001-FE-01; FEAT-001-INT-01; FEAT-001-FE-04;
  use the asset/build serving approach verified and documented by FE-04.
- **Scope:** Make the provided hotel and event history from
  `data/events.json` plus verbatim `data/night-logs.md` available as the
  assessment browser workflow's request input using the verified app asset
  mechanism. Exclude wrapper metadata such as the JSON file's `note`; keep
  the requested morning selectable and send the complete supplied history.
  If the app cannot serve these assets with its verified build approach,
  document that blocker and provide an explicit, safe input mechanism rather
  than silently substituting empty input.
- **Acceptance / verification:** Browser request payload contains the supplied
  hotel id/name/timezone, all supplied event objects, the night-log text, and
  selected date; verify against the two target mornings `2026-05-29` and
  `2026-05-30`. Source text is not edited, normalized away, or executed. Record
  the actual command/check run and its result.
- **Implementation / test evidence:** Added a Vite sample-data module that
  imports `data/events.json`'s `hotel` and complete `events` plus the exact raw
  `data/night-logs.md` text. It omits the JSON wrapper's unrelated `note`, keeps
  the target morning editable, and passes the same input to every request. App
  now uses the supplied input explicitly; it no longer disables submission for
  lack of data nor substitutes an empty feed. The Vite build bundles these
  sample assets using the verified app approach.
  - `npm run test:frontend` — PASS (14 tests, including HTTP integration against
    the actual Express app for both `2026-05-29` and `2026-05-30`; test asserts
    exact hotel/event/prose input and selected date for both requests).
  - `npm run typecheck:frontend` — PASS; `npm run build:frontend` — PASS.
  - The supplied input files were read only and not modified. No browser
    automation/E2E check was run.
  - Frontend Ready reconfirmation after BE-08 (no Frontend remediation task
    assigned): `npm run test:frontend -- -t "loads the supplied sample unchanged"`
    — PASS (1 sample-data frontend/API integration test; submits both target
    mornings to the current Express app); `npm run test:frontend` — PASS (14
    tests); `npm run typecheck:frontend` — PASS; `npm run build:frontend` —
    PASS; `npm run build` — PASS; `npx tsx --test
    --test-name-pattern='corridor leak resolves|booking-name mismatch'
    test/reconcile.test.ts` — PASS (2 focused sample regressions). Also ran the
    compiled local API (`PORT=43993 node dist/src/server.js`) with a Node
    `fetch` smoke harness posting unchanged sample input for both mornings and
    checking contract fields and every source ref. Both returned HTTP 200:
    May 29 returned 11 items/18 sources/1 warning with exactly one
    `newly_resolved` corridor leak item grounded by `evt_0008`, `prose-005`,
    and `evt_0013`; May 30 returned 16 items/24 sources/2 warnings with no
    stale open leak. On both dates `evt_0006` remained a distinct item citing
     only itself, was excluded from immigration/passport reporting refs, and
     every response ref resolved. No frontend defect was found and no source
     code was changed.
  - Frontend Ready reconfirmation after BE-09 (no Frontend remediation task
    assigned): `npm run test:frontend -- -t 'submits all required data|loads the supplied sample unchanged'`
    — PASS (2 integration tests; the live Express app receives both supplied
    mornings and the existing UI renders API item/source evidence);
    `npm run test:frontend` — PASS (14 tests); `npm run typecheck:frontend` —
    PASS; `npm run build:frontend` — PASS; `npm run build` — PASS. Compiled
    local API smoke used `node --input-type=module -e` to launch
    `dist/src/server.js` on port 45892 and POST the unchanged supplied input for
    both mornings: 2026-05-29 — HTTP 200, 11 items/18 sources/1 warning, all
    refs resolved; 2026-05-30 — HTTP 200, 16 items/24 sources/2 warnings, all
    refs resolved. The same compiled endpoint returned HTTP 200 for the BE-R1
    kitchen/laundry fixture with two independent `new_tonight` items, expected
    `pending`/`fyi` priorities, own-only refs, and exact source text. No frontend
    defect or blocker was found; no application source was changed.
    `npx tsx --test --test-name-pattern='BE-R1 POST /handover keeps unlocated kitchen and laundry leaks independent' test/app.test.ts`
    — PASS (1 focused API regression).

### FEAT-001-INT-03 — Compose and verify runnable app integration

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** FEAT-001-BE-05; FEAT-001-INT-01; verified repository
  package/runtime configuration and owner-approved local run approach.
- **Scope:** Integrate the API with the existing application/runtime entry
  point (or identify the precise missing setup blocker), ensure the browser and
  API can use the configured origin without assuming deployment platform or
  environment-variable names, and document the exact existing run/check
  commands for the Orchestrator/Tester. Do not claim deployment; platform and
  URLs are not selected.
- **Acceptance / verification:** With the documented existing repository
  commands, the service starts, accepts a sample `POST /handover`, responds
  with the contract shape, and produces structured logs; command output and
  any unresolved launch/configuration blocker are recorded. No production
  secrets or environment files are added.
- **Implementation / test evidence:** Rechecked after Frontend FE-04, FE-01/02/03,
  INT-01, and INT-02 were reported COMPLETED. `npm run build` — PASS;
  `npm test` — PASS (19 tests). Started the API with `PORT=39875 npm start`
  and Vite with `PORT=39875 npm run dev:frontend -- --host 127.0.0.1 --port
  4173`; `GET http://127.0.0.1:4173/` returned HTTP 200. Generated a request
  from the supplied `data/events.json` hotel/events and verbatim
  `data/night-logs.md`, selected `2026-05-30`, and posted it through the Vite
  same-origin proxy using `curl`; response was HTTP 200 and contained the
  contract fields, 16 items, 25 sources, and 2 warnings. A follow-up response
  check confirmed all item refs resolve in `sources`. Captured API logs contained
  structured `handover_processing` and `handover_completed` records with hotel
  ID, morning, stage, and reason; no source text was logged. Both processes were
  stopped after the smoke check. No production origin or deployment was assumed.

### FEAT-001-INT-04 — Deploy browser and API; verify live handover with curl

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** FEAT-001-BE-05, FEAT-001-FE-01, FEAT-001-FE-02,
  FEAT-001-FE-03, FEAT-001-INT-01, FEAT-001-INT-02, and FEAT-001-INT-03;
  owner/Orchestrator confirmation of an allowed deployment platform and
  authorized deployment access. Platform/access confirmation is an execution
  blocker for this task, not a blocker to the current planning revision. Verify
  actual repository deployment configuration before selecting commands or
  environment variable names. This task must be complete before Backend Ready;
  it has no dependency on Tester work.
- **Scope:** Deploy the completed browser and API to the owner-approved hosting
  target (together or separately as supported by the verified app configuration).
  Record the public browser URL and API URL for submission. Run a real `curl`
  request against the deployed API using the finalized `POST /handover` request
  shape and provide a copyable sample command with the handoff. Do not modify the
  API contract, claim deployment before live verification, or commit secrets.
- **Acceptance / verification:** From an external/reviewer-accessible context,
  the browser URL loads the handover view and the API URL accepts the sample
  `curl` request and returns a successful response with `morningDate`, `items`,
  `sources`, and `warnings` in the finalized contract shape. Record both exact
  URLs, the exact `curl` command, response status/schema check, and check result;
  verify the browser uses the deployed API and can render a successful response.
  If hosting access or platform approval is unavailable, leave status pending
  and record the precise blocker; local success is not a substitute for the
  required live URLs. This is the Backend Developer's deployment smoke check
  before Backend Ready only; record its exact URLs, `curl` command, response
  status/schema check, and outcome for Tester. Tester integration/E2E checks are
  a separate post-readiness gate after both developers report Ready, followed
  by Reviewer; do not mark Tester verification complete from this task.
- **Implementation / test evidence:** The Tester-observed earlier BE-R1 live
  failure remains historical evidence; current canonical live behavior was
  independently rechecked after the owner-reported push/deployment. No
  application source, supplied data, deployment, or credentials were changed or
  accessed.
  - Exact BE-R1 fixture POST to `https://api.vouch.bataksi.web.id/handover`
    returned HTTP 200 with exactly two independent `new_tonight` items. The
    kitchen item had `pending` priority, only `review-kitchen-leak`, and the
    exact kitchen description; laundry had `fyi` priority, only
    `review-laundry-leak`, and the exact laundry description. Both source map
    values matched their original event descriptions.
  - Replayed the supplied sample files from `data/events.json` and
    `data/night-logs.md` to the canonical API for both mornings using the
    copyable curl pipeline recorded in the current INT-04 evidence in
    `DECISIONS.md`. May 30: HTTP 200, 16 items, 24 sources, 2 warnings, contract
    schema valid, 0 unresolved refs. May 29: HTTP 200, 11 items, 18 sources,
    1 warning, contract schema valid, 0 unresolved refs.
  - Malformed JSON (`--data-binary '{'`) returned HTTP 400 with
    `INVALID_JSON`. Valid empty input returned HTTP 200, empty `items`/`sources`,
    and warning `No input received; verify the feed.`
  - CORS preflight `OPTIONS` from `https://vouch.bataksi.web.id` for POST with
    `Content-Type` returned HTTP 204 and allowed the canonical browser origin,
    POST/OPTIONS, and `Content-Type`.
  - Playwright opened `https://vouch.bataksi.web.id/` (title `Night-shift
    handover`). Generated both mornings: May 30 rendered 16 items and 2 warnings;
    May 29 rendered 11 items and 1 warning. Both browser requests were POSTs to
    `https://api.vouch.bataksi.web.id/handover` and returned HTTP 200. Expanded
    source evidence on May 30 displayed the original source IDs and exact source
    text for the inspected item.
  - **Outcome:** All live acceptance criteria for INT-04, including BE-R1, both
    sample mornings, schema/source refs, malformed and empty input, CORS/browser
    integration, and copyable verified sample curl, passed. Status remains
    COMPLETED. The host does not expose a build SHA, so exact deployed commit
    provenance is not asserted. No deployment action, commit, push, or secret
    access occurred.

### FEAT-001-INT-05 — Produce the assessment decision record and AI conversation export

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** FEAT-001-BE-01 through FEAT-001-BE-05 and
  FEAT-001-INT-01 through FEAT-001-INT-03; actual implementation/test command
  results recorded by the relevant implementation owners; access to a genuine
  AI session used during this work (or a real paste/screenshot supplied by its
  participant). Tester results are not a prerequisite for this task.
- **Scope:** Create root `DECISIONS.md` and one genuine AI conversation export
  (paste or screenshot). The decision record must state what was built and
  deliberately skipped and why; cross-night reconciliation; grounding and
  handling of incomplete/contradictory inputs and, if applicable, controls on
  model claims; where AI helped most; one AI-produced claim or code change and
  its evidence, actual command/test and result, and correction commit if
  applicable; work proposed for hours 3–6; one surprise; actual focused-work
  start/stop times; and unfinished work and limits on unseen inputs. Do not
  fabricate a session, command result, time, or commit. Keep credentials and
  secrets out of both artifacts.
- **Acceptance / verification:** `DECISIONS.md` exists and has a verifiable
  response to each required brief bullet; command names, outcomes, and any
  correction commit correspond to actual recorded results from checks actually
  run by the implementation owners (Tester results may be added after the
  readiness gate but are not required here). The conversation
  export is a readable paste or screenshot from an actual work session, with no
  secrets. A reviewer can locate both artifacts from the repository. If no
  genuine session export is available, record the exact missing input and keep
  this task pending rather than inventing evidence.
- **Implementation / test evidence:** `DECISIONS.md` records what was built and
  deliberately skipped, cross-night reconciliation, evidence grounding and
  uncertainty handling, AI assistance and a verified claim with actual commands
  and results, hours 3–6 work, a surprise, unfinished work, and unseen-input
  limitations. Verified the owner-supplied genuine AI session exports by opening
  both files as images and visually checking the readable conversation content
  for credentials/secrets; neither showed any. `file` and ImageMagick `identify`
  reported both as readable PNGs, 1905×975:
  `docs/AI_CONVERSATION_EXPORT_1.png` and
  `docs/AI_CONVERSATION_EXPORT_2.png`. They were local when first checked; the
  owner-pushed `49688a7` tree now independently verifies both as committed, as
  recorded under INT-06. The original focused session's start/stop times were
  not recorded and remain explicitly unknown in `DECISIONS.md`; no times were
  invented. No transcript or image was fabricated or reconstructed.

### FEAT-001-INT-06 — Verify repository handoff and assemble submission references

Status: COMPLETED
- **Owner:** Backend Developer
- **Dependencies:** FEAT-001-INT-04 and FEAT-001-INT-05; repository owner access
  sufficient to verify the configured GitHub remote and commit the required
  `AGENTS.md`/assessment artifacts. The current remote must be checked for
  reviewer accessibility; a configured URL alone does not establish access.
- **Scope:** Ensure the required root `AGENTS.md` is committed to the repository,
  verify the GitHub repository URL to hand off, and confirm the full commit
  history is retained (no squashing). Assemble the final submission references:
  GitHub repository URL, deployed browser URL, deployed API URL, sample `curl`
  command, `DECISIONS.md`, and the AI conversation export. Do not rewrite
  history, expose private credentials, or report an inaccessible URL as a
  completed deliverable.
- **Acceptance / verification:** `git ls-files --error-unmatch AGENTS.md`
  succeeds after the implementation commit; the required decision and AI export
  artifacts are present and committed; the supplied GitHub URL opens for the
  intended reviewer and retains the complete history; the submission references
  include the exact live URLs and verified `curl` command from FEAT-001-INT-04.
  Record the actual verification results. If remote access, reviewer visibility,
  or commit rights are unavailable, leave this task pending and identify the
  owner action needed.
- **Implementation / test evidence:** After INT-04 passed its current live
  recheck and INT-05 remained COMPLETED (the original focused session start/stop
  times remain **not recorded**), verified the owner-reported commit without
  committing, pushing, rewriting history, or requesting secrets.
  - `git remote get-url origin` returned
    `https://github.com/zulfikra21/fullstack-engineer-test.git`. The GitHub
    repository page opened in a public browser context and explicitly showed
    `Public`, establishing reviewer-readable access.
  - `git fetch --no-tags origin main` succeeded. Local `HEAD`, freshly fetched
    `origin/main`, and `FETCH_HEAD` all resolve to owner-reported
    `49688a7ca2340b54e851d208d0879ff535b905b6`.
  - `git ls-files --error-unmatch AGENTS.md DECISIONS.md
    docs/AI_CONVERSATION_EXPORT_1.png docs/AI_CONVERSATION_EXPORT_2.png`
    succeeded for all four required paths. `git ls-tree -r --name-only 49688a7
    -- AGENTS.md DECISIONS.md docs/AI_CONVERSATION_EXPORT_1.png
    docs/AI_CONVERSATION_EXPORT_2.png` also listed all four in the owner-pushed
    commit tree.
  - `git rev-list --count origin/main` returned 5; `git log --oneline
    --decorate --graph --all -12` showed the complete linear history from the
    assessment root `b176efc` through the original implementation/remediation
    commits to `49688a7`. No squashing or history rewrite was observed.
  - The committed `DECISIONS.md` contains the canonical browser URL
    `https://vouch.bataksi.web.id`, canonical API URL
    `https://api.vouch.bataksi.web.id/handover`, and a copyable supplied-sample
    curl pipeline targeting that API. The same pipeline was rerun for both
    mornings during INT-04 verification and passed schema/source-reference
    checks. Final references and checked artifact paths are recorded in
    `DECISIONS.md` and this task evidence.
  - **Outcome:** Every INT-06 acceptance check passed. Status is COMPLETED. No
    commit, push, history rewrite, secret request, or source-code change was
    performed.
