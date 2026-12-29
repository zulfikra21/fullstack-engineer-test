# Vouch Night-Shift Handover — Decisions and Limits

## What was built

- A stateless Node.js/TypeScript/Express `POST /handover` service with strict
  request validation, timezone-aware shift filtering, source indexing,
  conservative reconciliation, safe error responses, and structured logs.
- A React browser workflow with an editable morning date, action-priority
  sections, state labels, source inspection using text nodes, loading/error/retry
  handling, and the supplied hotel/events/prose data as explicit request input.
- A Vite development proxy routes same-origin `/handover` calls to the local
  Express server. The local browser/API integration was rechecked after the
  Frontend-owned dependencies completed; no production origin was selected.

## Deliberately skipped

- No model/LLM, database, cross-request persistence, authentication, or
  cross-request issue memory was added. The architecture selects a model-free,
  request-scoped implementation and the brief does not require these services.
- No deployment or public URL was attempted because the owner has not confirmed
  an allowed hosting platform and authorized access.
- No broad multilingual semantic understanding is claimed. Prose matching is
  conservative and pattern-based; uncertain, unmatched, contradictory, or
  undated input is kept distinct or surfaced with warnings instead of guessed.
- No real-browser/E2E check has been reported. Frontend's recorded jsdom tests,
  typecheck, build, and local proxy smoke check are not represented as browser
  automation.

## Cross-night reconciliation and evidence grounding

The API uses the supplied history in each request as the only reconciliation
context. It selects the local `[23:00 previous date, 07:00 morning date)` shift,
excludes events at or after the cutoff, and retains eligible prior history for
clearly identifiable unresolved threads. It uses only supported states and
priorities. It does not infer resolution from missing history or merge uncertain
identities. Relative dates stay tied to their source entry, and ambiguous or
conflicting evidence is qualified or warned about.

Event refs point to original descriptions; prose refs point to verbatim excerpts.
Each item ref is checked against the response source map. The model-free pipeline
does not generate unsupported model claims; incomplete evidence remains
qualified or warned about. The browser renders source text as React text rather
than HTML.

## AI assistance and one verified AI-produced claim

In this resumed implementation session, AI assistance was used to recheck the
backend-owned integration path, formulate the validation command, and record
evidence. The concrete claim checked was: the approved local Vite proxy can
forward the supplied full-history request to Express and return a contract-shaped
handover with resolvable source refs. It was checked by running:

```text
npm run build
npm test
PORT=39875 npm start
PORT=39875 npm run dev:frontend -- --host 127.0.0.1 --port 4173
```

With both local processes running, a `curl` POST to
`http://127.0.0.1:4173/handover` sent `hotel`, `events`, verbatim `proseText`,
and `morningDate: "2026-05-30"` built from `data/events.json` and
`data/night-logs.md`. The proxy returned HTTP 200; the response check found 16
items, 25 sources, 2 warnings, and confirmed every item ref resolved. API output
showed structured `handover_processing` and `handover_completed` records for
hotel `lumen-sg` and morning `2026-05-30`, without source text. `npm run build`
passed and `npm test` passed all 19 backend tests. No code change or correction
commit resulted from this resumed check.

The earlier implementation evidence is recorded by its respective owners in
`docs/TASKS/FEAT-001.md`; this record does not claim the Backend Developer
independently reran Frontend's reported 14 tests, typecheck, build, or prior
proxy smoke check.

## What I would do in hours 3–6

1. Obtain owner-confirmed hosting platform and authorized deployment access,
   inspect that platform's supported runtime/build configuration, deploy, and
   run an external browser/API check plus the required deployed `curl` request.
2. Expand adversarial tests for timezone boundaries, larger and incomplete
   histories, issue identity ambiguity, and unseen prose patterns; evaluate
   multilingual handling without overstating coverage.
3. Run real-browser accessibility and rendering checks, including source text
   containing HTML-like content, and verify production browser-to-API behavior.
4. Review the final artifacts and remote permissions with the owner, then
   assemble submission references only after deployment and genuine AI export
   prerequisites are satisfied.

## Surprising finding

The approved local browser/API integration is a two-process setup: Vite provides
the browser development origin and proxies `/handover` to the separate Express
process. This supports local same-origin requests but does not choose or establish
a production serving/origin arrangement. The checked supplied request produced
16 items and 25 referenced sources, rather than a tiny one-item smoke fixture.

## Time, unfinished work, and limitations

- The original focused build session's actual start/stop times are not present in
  the supplied records. They cannot be reconstructed honestly and are therefore
  marked **not recorded**, not estimated or invented. The duration of the
  original session cannot be verified from this repository evidence.
- Unfinished: INT-04 deployment and live URLs await owner-confirmed hosting
  platform/access. INT-05's decision record is present, but its genuine AI
  conversation export is missing; the exact required input is a participant-
  supplied readable paste or screenshot from an actual work session, with secrets
  removed. No transcript or screenshot was fabricated. INT-06 remains dependent
  on INT-04, INT-05, and owner access for repository/remote verification.
- Backend reconciliation remains conservative/pattern-based and is not evidence
  of broad multilingual performance or production-scale readiness. There is no
  deployment or real-browser/E2E verification evidence yet.
- `docs/PROJECT_STATE.md` reports an earlier ancestor `/PROJECT/package.json`
  side effect from an initial install. It was not modified or restored during
  this resumed work and requires owner review.
