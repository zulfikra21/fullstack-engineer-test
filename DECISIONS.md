# Vouch Night-Shift Handover — Decisions and Limits

## What was built

- A stateless Node.js/TypeScript/Express `POST /handover` service with strict
  request validation, timezone-aware shift filtering, source indexing,
  conservative reconciliation, safe error responses, and structured logs.
- A React browser workflow with an editable morning date, action-priority
  sections, state labels, source inspection using text nodes, loading/error/retry
  handling, and the supplied hotel/events/prose data as explicit request input.
- A Vite development proxy routes same-origin `/handover` calls to the local
  Express server. Browser/API integration was checked on the prior deployment
  at the exact owner-supplied public URLs: browser
  `https://vouch.bataksi.web.id` and API
  `https://api.vouch.bataksi.web.id/handover`. The current deployed behavior is
  separately recorded below and fails BE-R1.

## Deliberately skipped

- No model/LLM, database, cross-request persistence, authentication, or
  cross-request issue memory was added. The architecture selects a model-free,
  request-scoped implementation and the brief does not require these services.
- No full Tester-owned integration/E2E run is claimed here; the live checks below
  are the deployment smoke evidence required by Backend-owned INT-04.
- No broad multilingual semantic understanding is claimed. Prose matching is
  conservative and pattern-based; uncertain, unmatched, contradictory, or
  undated input is kept distinct or surfaced with warnings instead of guessed.
- A real public-browser smoke check was performed on the prior deployment for
  both target mornings, the deployed API call/CORS response, and source
  disclosure. This limited manual smoke check is not a full browser E2E suite,
  current BE-09 verification, or Tester verification.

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

## Historical deployment verification before BE-09 (2026-12-29; now stale)

- The owner-confirmed canonical browser URL was
  `https://vouch.bataksi.web.id`.
  Browser retest loaded the Night-shift handover view. Generating May 30 rendered
  16 items and two warnings; changing the date to May 29 rendered 11 items and
  one warning. Source inspection displayed original evidence for item refs. Both
  browser POSTs returned HTTP 200; no browser console errors were observed.
- The owner-confirmed canonical API URL was
  `https://api.vouch.bataksi.web.id/handover`. The browser's network request log
  confirmed it sends POST requests to this exact URL and both returned HTTP 200.
  The API response allows browser origin `https://vouch.bataksi.web.id`; a
  rechecked OPTIONS preflight returned HTTP 204 and allows POST with
  `Content-Type`.
- A separate exploratory check of the mistyped host
  `https://api.bataksi.web.id/handover` returned HTTP 500 / `SERVER_ERROR` /
  `NOT_FOUND` for the earlier sample POSTs. That host was not supplied by the
  owner and is not canonical; its result is unrelated to INT-04 acceptance.
- The recorded and rerun sample curl checks used that deployment's canonical API
  for both dates. May 30 returned HTTP 200, 16 items, 24 sources, two warnings; May 29
  returned HTTP 200, 11 items, 18 sources, one warning. Both responses passed
  the contract schema check and all source refs resolved. Rechecked malformed
  JSON (`--data-binary '{'`) returned HTTP 400 with `INVALID_JSON`; valid empty
  input returned HTTP 200 with `No input received; verify the feed.`
- At the time of that prior-deployment verification, backend checks were rerun:
  `npm test` — PASS (23 tests); `npm run build` — PASS. These counts/results are
  historical and precede the current 25-test BE-09 local verification below. No
  application source or supplied data was changed in that verification.
- The backend retest command built each request from the unchanged sample files
  and posted it through `curl` to the canonical API:

  ```sh
  for morning in 2026-05-30 2026-05-29; do export MORNING_DATE="$morning"; node --input-type=module -e 'import fs from "node:fs"; const d=JSON.parse(fs.readFileSync("data/events.json","utf8")); process.stdout.write(JSON.stringify({hotel:d.hotel,events:d.events,proseText:fs.readFileSync("data/night-logs.md","utf8"),morningDate:process.env.MORNING_DATE}));' | curl --silent --show-error --write-out '\nHTTP_STATUS:%{http_code}\n' --header 'Content-Type: application/json' --data-binary @- 'https://api.vouch.bataksi.web.id/handover' | node -e 'let s=""; process.stdin.on("data",d=>s+=d); process.stdin.on("end",()=>{const m=s.match(/\nHTTP_STATUS:(\d{3})\s*$/); if(!m){console.log("missing HTTP status marker"); process.exitCode=1; return;} const status=Number(m[1]); try {const r=JSON.parse(s.slice(0,m.index)); const schema=!!r&&r.morningDate===process.env.MORNING_DATE&&Array.isArray(r.items)&&r.sources&&typeof r.sources==="object"&&!Array.isArray(r.sources)&&Array.isArray(r.warnings)&&r.items.every(i=>typeof i.text==="string"&&["act","pending","fyi"].includes(i.priority)&&["still_open","newly_resolved","new_tonight","resolved_earlier"].includes(i.state)&&Array.isArray(i.refs)&&i.refs.length>0); const unresolved=(r.items??[]).flatMap(i=>(i.refs??[]).filter(ref=>typeof r.sources?.[ref]?.text!=="string")); console.log(JSON.stringify({httpStatus:status,morningDate:r.morningDate,itemCount:r.items?.length,sourceCount:Object.keys(r.sources??{}).length,warningCount:r.warnings?.length,contractSchema:schema,unresolvedRefCount:unresolved.length})); if(status!==200||!schema||unresolved.length) process.exitCode=1;}catch(e){console.log(JSON.stringify({httpStatus:status,parseError:String(e)}));process.exitCode=1;}});'; done
  ```
- The two supplied export paths were opened as readable PNG images (1905×975
  each) and visually checked. They show an actual AI conversation; no credentials
  or secrets were visible. Exact paths: `docs/AI_CONVERSATION_EXPORT_1.png` and
  `docs/AI_CONVERSATION_EXPORT_2.png`. These local files are not yet committed;
  repository handoff remains INT-06/owner work.
- These sample, browser, CORS, and contract checks verified the prior deployment
  only; they did not include BE-09's synthetic kitchen/laundry regression and
  must not be used as evidence that the current deployed code includes BE-09.
  INT-05's readable exports were separately verified as recorded. INT-06 remains
  PENDING until owner push and repository handoff verification.

## Current deployed BE-R1 retest and INT-04 status (2026-12-29)

- Tester reproduced the exact BE-R1 fixture at the canonical
  `POST https://api.vouch.bataksi.web.id/handover`, with `morningDate` set to
  `2026-05-30`, hotel timezone `+08:00`, and empty `proseText`. The two events
  were `review-kitchen-leak` (`2026-05-30T01:10:00+08:00`, maintenance,
  `Water leak by the kitchen remains unresolved.`, pending) and
  `review-laundry-leak` (`2026-05-30T02:10:00+08:00`, maintenance,
  `Water leak in the laundry was resolved.`, resolved). The Tester-observed
  deployed response was HTTP 200 with one `new_tonight` item, text
  `Water leak in the laundry was resolved.`, priority `act`, and refs to both
  event IDs. Both source texts were present in `sources`, but the issues were
  incorrectly combined; expected separate kitchen `pending` and laundry `fyi`
  items. This records the Tester observation and is not a new live request by
  this documentation update.
- Current local code was rerun on this update: local reconciliation regression
  `npx tsx --test --test-name-pattern='BE-R1 keeps unlocated kitchen and laundry leaks independent and grounded' test/reconcile.test.ts`
  — PASS (1); local HTTP/API regression
  `npx tsx --test --test-name-pattern='BE-R1 POST /handover keeps unlocated kitchen and laundry leaks independent' test/app.test.ts`
  — PASS (1); `npm test` — PASS (25 backend tests); `npm run build` — PASS.
  These checks establish local behavior only and do not alter the failed live
  result.
- INT-04 is BLOCKED: its prior deployment evidence is stale after BE-09, and the
  canonical server remains inconsistent with current local code. The owner has
  not supplied the secure deployment access method in this conversation. The
  owner must arrange/authorize an updated deployment through the secure method;
  after it is live, the exact BE-R1 fixture and the required live browser/API
  delivery checks must pass before INT-04 can be completed. No deployment or
  credential access was attempted here; no secrets are requested or recorded.
- INT-06 remains PENDING until the owner pushes final artifacts and repository
  handoff/reviewer accessibility/full-history verification succeeds. INT-05's
  previous readable-export evidence remains recorded above; it does not satisfy
  INT-06.

## What I would do in hours 3–6

1. After the owner-authorized updated deployment is live and INT-04 is reverified,
   have Tester rerun the deployed BE-R1 case and affected browser flow, then
   address any findings.
2. Expand adversarial tests for timezone boundaries, larger and incomplete
   histories, issue identity ambiguity, and unseen prose patterns; evaluate
   multilingual handling without overstating coverage.
3. Run real-browser accessibility and rendering checks, including source text
   containing HTML-like content, and verify production browser-to-API behavior.
4. Review the final artifacts and remote permissions with the owner, then
   assemble submission references only after deployment and genuine AI export
   prerequisites are satisfied.

## Surprising finding

The API host in the owner's exact URL includes the `vouch.` subdomain. A prior
transcription omitted it, leading to an irrelevant exploratory check of the
wrong host. The prior deployment's sample responses contained 11 items for May
29 and 16 for May 30, rather than a tiny one-item smoke fixture; the current
deployment still requires BE-09 verification and currently fails its synthetic
reproduction.

## Time, unfinished work, and limitations

- The original focused build session's actual start/stop times are not present in
  the supplied records. They cannot be reconstructed honestly and are therefore
  marked **not recorded**, not estimated or invented. The duration of the
  original session cannot be verified from this repository evidence.
- Unfinished: INT-04 is BLOCKED because the canonical deployed API still fails
  BE-R1 while current local BE-09 regressions pass; the owner must arrange an
  updated deployment through the secure deployment-access method and it must be
  reverified. INT-05's genuine export is present and visually verified at the
  two paths above; original focused-session start/stop times remain unrecorded.
  INT-06 remains PENDING until owner push and repository handoff verification.
- Backend reconciliation remains conservative/pattern-based and is not evidence
  of broad multilingual performance or production-scale readiness. The public
  browser/API checks are smoke verification, not full Tester E2E evidence.
- `docs/PROJECT_STATE.md` reports an earlier ancestor `/PROJECT/package.json`
  side effect from an initial install. It was not modified or restored during
  this resumed work and requires owner review.
