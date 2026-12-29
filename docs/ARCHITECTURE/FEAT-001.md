# Feature ID

FEAT-001 — Vouch Night-Shift Handover

# Architecture Impact

- Add a stateless JSON handover capability and a browser workflow that submits
  the selected morning's hotel, event history, prose log, and date together.
- Use the owner-selected Node.js, Express.js, and TypeScript backend and React,
  Tailwind CSS, and DaisyUI browser stack. The current root npm application
  package is backend-only: it defines Express/TypeScript dependencies and the
  `build`, `start`, `dev`, and `test` scripts, but no React, Tailwind, DaisyUI,
  browser bundler, frontend test runner, or browser asset-serving setup.
  Preserve the existing backend scripts and establish a frontend foundation
  only after the owner resolves the toolchain authorization in FEAT-001-FE-04.
- Separate request validation, input normalization/source indexing, shift
  selection, issue reconciliation, and HTTP handling. Keep domain processing
  independently testable and prevent source text from becoming executable
  instructions.
- No schema, database, persistence service, or cross-request state is
  introduced. Each response is derived only from that request's complete
  supplied history.

# Architecture Decisions

1. **API-first, stateless service.** The Express route implements the finalized
   `POST /handover` contract below. Domain processing receives validated typed
   input and returns a typed result; the route maps validation failures to 4xx
   and unexpected generation failures to a non-success response.
2. **No model is selected or required.** Start with a conservative, testable
   evidence-first pipeline. Use original event descriptions and verbatim prose
   excerpts as source text; any generated summary or issue/state/action claim
   must be supported by all of its refs. Preserve conflict or uncertainty in
   item wording/warnings and do not infer missing facts. Treat log/event
   instructions as inert source data. If a later owner-approved implementation
   adds a model, it must be isolated behind a replaceable service boundary and
   its proposed facts must pass evidence-reference/consistency checks before
   entering the response; model choice, credentials, and provider are not
   decided here.
3. **Request history is the sole reconciliation history.** Do not persist issue
   threads between calls. Normalize the full supplied event list and prose
   history, reconcile issue continuity using evidence-supported identity and
   status changes, and use only history at or before the target cutoff. If
   identity or resolution cannot be established from evidence, keep the items
   distinct or qualify the uncertainty rather than merging or resolving by
   guess.
4. **Shift window and cutoff.** Interpret `morningDate` as the local calendar
   date in the hotel's timezone. The current shift is the half-open interval
   `[23:00 on the preceding local date, 07:00 on morningDate)`. Events at
   07:00 or later are excluded. Earlier supplied records may be used only as
   context for a clearly relevant unresolved thread; later records must never
   affect the result. A history gap is not proof of resolution. Apply timezone
   conversion using runtime facilities or a dependency already present and
   verified; support fixed offsets such as `+08:00` and valid IANA timezone
   names without assuming a new timezone library. Preserve source-entry dates
   for relative prose dates and warn on ambiguity instead of shifting them.
5. **Evidence identifiers and safety.** Structured event sources use their
   input `id`; prose sources use request-local IDs prefixed `prose-` and a
   verbatim contiguous excerpt from the log. Each `refs` entry must resolve to
   `sources[ref].text`. Never interpolate source text as HTML in the browser.
6. **No authentication.** The assessment contract specifies no authentication,
   authorization, or user/session model. Do not invent one. Deployment and
   network exposure remain an operational decision outside this contract.
7. **No approved design reference.** The PRD contains no “Design Reference”
   section. Frontend may design within the repository's normal UI rules; there
   is no mockup path to enforce.
8. **Assessment delivery is part of the implementation, not an assumed
   deployment outcome.** The final handoff must provide a reachable browser URL,
   a reachable API URL, and a sample `curl` command that has been run against
   that deployment. It must also include `DECISIONS.md`, one genuine AI
   conversation export, the GitHub repository URL with its full commit history
   preserved, and the repository's required `AGENTS.md`. Keep these submission
   artifacts separate from the finalized `POST /handover` request/response
   contract; no API scope or business behavior changes are implied. The
   configured Git remote currently identifies a candidate GitHub repository,
   but its accessibility and write/deployment permissions still require
   verification by the implementation owner.
9. **Keep implementation readiness acyclic with testing.** Backend- and
   Frontend-owned implementation/integration tasks, including deployment and a
   live API `curl` smoke check, must be complete before their respective
   developers report Ready. That smoke check verifies deployment availability
   and the API contract only; it is not Tester-owned integration or E2E
   verification and does not replace it. The mandatory order remains: both
   developers report Ready, then Tester performs integration/E2E verification,
   then Reviewer reviews. No developer-owned task may depend on Tester-owned
   verification, which begins only after both Ready reports.
10. **Frontend toolchain approval remains an implementation gate.** The owner-
    selected React, Tailwind CSS, and DaisyUI technologies are fixed scope, but
    the verified root `package.json`/lockfile and `tsconfig.json` currently cover
    only the Node/Express/TypeScript backend. Existing npm commands (`npm run
    build`, `npm start`, `npm run dev`, and `npm test`) are backend commands; the
    root TypeScript project includes only `src/**/*.ts` and `test/**/*.ts`. Do
    not represent them as browser build/test support. This revision proposes a
    concrete compatible toolchain below for owner review; it is not authorization
    to install or implement it. Before FEAT-001-FE-04 or any other Frontend task
    begins, the owner must explicitly approve this proposal (including its Node
    minimum), amend it, or supply other concrete choices. FE-04 then records and
    verifies the approved conventions while preserving every existing backend
    script. This does not change product scope or select a deployment platform.
11. **Proposed minimal frontend tools (pending owner approval; versions checked
    against npm registry metadata on 2026-12-29).** Add these exact versions to
    the existing root npm package and lockfile only after approval:

    | Purpose | Proposed package/version | Placement / note |
    |---|---|---|
    | Browser UI | `react@19.3.1`, `react-dom@19.3.1` | Runtime dependencies |
    | React TypeScript types | `@types/react@19.3.4`, `@types/react-dom@19.3.0` | Development dependencies; retain existing root `typescript@7.1.2` |
    | Dev server and production bundler | `vite@8.4.6`, `@vitejs/plugin-react@6.4.0` | Development dependencies; plugin peer range is Vite 8 |
    | Tailwind build integration | `tailwindcss@4.3.5`, `@tailwindcss/vite@4.3.5` | Development dependencies; use the Vite plugin and Tailwind v4 CSS-first setup |
    | Component utility styles | `daisyui@5.8.3` | Development dependency; load as a Tailwind v4 CSS plugin |
    | Frontend test runner + DOM | `vitest@5.1.2`, `jsdom@31.3.0` | Development dependencies; Vitest shares Vite config and jsdom provides a lightweight DOM, not a real-browser E2E runner |
    | Component test helpers | `@testing-library/react@16.3.3`, `@testing-library/dom@10.4.2`, `@testing-library/user-event@14.6.15`, `@testing-library/jest-dom@8.0.0` | Development dependencies; use accessible DOM assertions and interactions |

    The strongest declared Node requirement in this proposed set is
    `jsdom@31.3.0`: Node `^22.22.2 || ^24.15.0 || >=26.0.0`. Vite 8 and Vitest
    5 also require Node 22.12 or newer. The inspected working environment is
    Node `v26.15.1` / npm `11.21.3`, so it satisfies these ranges; the repository
    does not pin a Node version. FE-04 must verify dependency installation and
    all existing backend checks under the approved runtime before marking its
    foundation complete.

    Keep the browser app and its separate TypeScript config under `web/`, with
    Vite output directed to `web-dist/` so Vite's clean step cannot erase the
    backend's existing `dist/` output. Type-check browser TSX with a dedicated
    `web/tsconfig.json` (`jsx: react-jsx`, browser libs, bundler module
    resolution, `noEmit`); do not broaden or repurpose the backend `tsconfig.json`.
    Add separate `dev:frontend`, `build:frontend`, `typecheck:frontend`, and
    `test:frontend` scripts; do not rename, replace, or change the meaning of
    `build`, `start`, `dev`, or `test`. Vitest should run focused component tests
    in jsdom with React Testing Library. Avoid adding a separate CSS processor,
    lint stack, or browser automation dependency for this small assessment.
    The API contract remains same-origin `POST /handover`: locally, Vite may
    proxy that path to the verified Express default `http://localhost:3000`
    (which honors the existing `PORT` override); production origin/serving
    configuration remains for implementation/deployment planning and is not
    selected here.

# Database Changes

None. No persistence is required or specified. The request's supplied event
history and prose are the complete source of reconciliation context; there is
no cross-request memory. Do not add a database or migration for this feature.

# API Contracts

## Generate a handover

- **Endpoint:** `/handover`
- **Method:** `POST`
- **Authentication requirements:** None for the assessment contract.
- **Request content type:** `application/json`
- **Request payload:**

  ```json
  {
    "hotel": { "id": "lumen-sg", "name": "Lumen Boutique Hotel", "timezone": "+08:00" },
    "events": [],
    "proseText": "",
    "morningDate": "2026-05-30"
  }
  ```

  Required properties: `hotel` object (`id`, `name`, and `timezone` are
  non-empty strings); `events` array; `proseText` string; and `morningDate` a
  real calendar date in exact `YYYY-MM-DD` form. Each event must be an object
  with non-empty string `id`, `timestamp`, `type`, `description`, and `status`;
  `timestamp` must be a valid RFC 3339 date-time ending in `Z` or a numeric
  `±HH:MM` offset. Event `type` and `status` are strings, not closed enums.
  Event IDs must be unique within the request so source references cannot
  collide.
  Optional known fields `room` and `guest` may be strings or `null`. Preserve
  the supplied event fields; allow additional properties for compatibility
  with the sample shape (including hotel `rooms` and event metadata), but do
  not treat unrecognized properties as evidence without explicit handling.
  Accept `hotel.timezone` only when it is a valid fixed `±HH:MM` offset or a
  runtime-recognized IANA timezone. An empty `events` array and empty
  `proseText` are valid input, not a validation error.
- **Successful response:** `200 application/json`

  ```json
  {
    "morningDate": "2026-05-30",
    "items": [
      {
        "text": "Example evidence-supported handover statement.",
        "priority": "pending",
        "state": "still_open",
        "refs": ["evt_0018"]
      }
    ],
    "sources": {
      "evt_0018": { "text": "Original event description, verbatim." }
    },
    "warnings": []
  }
  ```

  `items` is an array; each item has non-empty `text`, `priority` enum
  `act | pending | fyi`, `state` enum `still_open | newly_resolved |
  new_tonight | resolved_earlier`, and `refs` as one or more source IDs.
  `sources` maps every referenced ID to `{ "text": string }`, where event
  text is its original description and prose text is a verbatim excerpt.
  `warnings` is an array of strings for empty input and material ambiguity,
  contradiction, or incomplete evidence. For an empty feed include a warning
  equivalent to `No input received; verify the feed.` and do not claim that
  everything is clear. No factual item may contain a claim not supported by
  its references.
- **Error responses:** JSON shape is
  `{ "error": { "code": string, "message": string } }`; messages must not
  disclose source text, guest data, stack traces, credentials, or secrets.
  - `400 Bad Request`, `INVALID_JSON`: malformed JSON body.
  - `400 Bad Request`, `INVALID_REQUEST`: missing/wrong-type fields, duplicate
    event IDs, invalid calendar date, invalid timestamp, or invalid timezone.
    Include field-safe detail only if useful.
  - `500 Internal Server Error`, `HANDOVER_GENERATION_FAILED`: unexpected
    processing failure; do not return a successful empty handover. Record
    diagnostic context server-side without logging full source text or
    unnecessary guest data.

# Frontend Integration

- React owns selected morning, request lifecycle (`idle`, `loading`, `success`,
  `error`), and retry. Submit the same JSON payload contract above to the
  configured API route. The existing Express app exposes the JSON route but
  does not serve browser assets or define CORS/proxy behavior. No production API
  base URL, CORS policy, or environment variable is selected. Architecture
  Decision 11 proposes a local Vite proxy to the existing Express default origin,
  pending owner approval and FE-04 verification; production browser/API origin
  strategy remains for implementation/deployment planning. Do not invent a
  production deployment origin, CORS policy, or environment-variable name.
- Browser must have access to the supplied event history and prose text for a
  request (the assessment's normal request uses `data/events.json`'s `hotel`
  and `events` plus the contents of `data/night-logs.md`; do not send the
  wrapper's unrelated `note` field as request data). Implement sample-data
  loading using the verified app's asset/build approach, or an explicit
  equivalent input mechanism if that approach is unavailable. Do not silently
  use an empty feed as the default. Keep `morningDate` editable and validate
  before submission; send the complete input history each time so reconciliation
  is request-scoped.
- Render action-first groups for `act`, `pending`, and `fyi`. For every item,
  render its state and expose all referenced sources with their original text.
  Use React text interpolation/DOM text nodes (never `innerHTML`, HTML parsing,
  or equivalent) for source content. Surface server warnings alongside output.
- On request failure show a useful non-sensitive message and retry control; do
  not replace a failed response with an empty success state. Keep loading and
  empty-input warning states distinct.

# UI Changes

Add the morning selector and a handover results view with action-priority
sections, state labels, per-item source inspection, warnings, loading feedback,
and a retryable error state. Use the owner-selected React/Tailwind/DaisyUI
stack. Proposed (not yet owner-approved) frontend conventions are Vite 8.4.6,
React 19.3.1, Tailwind CSS 4.3.5 with DaisyUI 5.8.3, and Vitest 5.1.2 with
jsdom/React Testing Library; see Architecture Decision 11. FEAT-001-FE-04 must
remain PENDING until the owner explicitly approves/amends the tooling and Node
minimum, then establish and verify the actual frontend build/test conventions
before UI implementation starts. The PRD has no Design Reference; no approved
mockup applies. Source evidence, including HTML-like text, is displayed
literally and safely.

# Risks

- Issue identity and resolution in messy prose (including multiple languages)
  can be ambiguous. A conservative model-free implementation may expose more
  uncertainty or less polished summaries; do not overstate language coverage
  or infer thread matches.
- Fixed-offset and IANA timezone handling differ around daylight-saving
  transitions. Validate timezone and cutoff behavior explicitly, especially
  local dates around offset transitions; preserve event instants and local
  shift boundaries.
- `morningDate` beyond supplied history, missing history, duplicate source IDs,
  malformed entries, or very large input need explicit safe handling. Reject
  invalid typed data, avoid silent source-map overwrites, and warn when the
  supplied history cannot establish continuity.
- The new root npm/TypeScript/Express package establishes backend commands only.
  It does not provide a React/Tailwind/DaisyUI frontend toolchain, browser test
  runner, static sample-asset serving, or browser/API origin configuration.
  The proposed toolchain may require Node 22.22.2+; the repository does not pin
  a runtime and deployment runtime is not selected. The proposal is not owner
  approval: FEAT-001-FE-04 and Frontend implementation must remain paused until
  the owner explicitly approves/amends the choices and FE-04 verifies the
  foundation. Existing API/UI integration and sample-asset serving choices still
  need implementation-time verification; deployment platform and URLs remain
  separate operational decisions.
- Deployable public endpoints and sample `curl` deliverables depend on a
  platform and environment configuration that have not been selected. An owner
  or Orchestrator decision on the allowed deployment target and authorized
  deployment access is a [NON-CRITICAL] planning question but blocks execution
  of the deployment task until resolved. Never commit credentials or secrets.
- The Git remote is configured, but public/reviewer accessibility, push rights,
  and deployment permissions are not established by that fact alone. `AGENTS.md`
  exists in the working tree but is currently untracked; the submission is not
  complete until it is committed and the repository link/full history are
  verified. A genuine AI conversation export must be captured; it must not be
  fabricated or reconstructed as if it were an actual session.
- Structured logs must include hotel, requested morning, stage, and failure
  reason while excluding full source content and minimizing guest information.

# Dependencies

- Final request and response behavior: `BRIEF.md` and the API contract above.
- Supplied `data/events.json` and `data/night-logs.md` for sample input and
  focused validation. Treat all descriptions and log text as untrusted data.
- Owner-selected Node.js / Express.js / TypeScript and React / Tailwind CSS /
  DaisyUI stack. The root package uses npm. Proposed exact frontend versions and
  conventions are in Architecture Decision 11 but remain subject to explicit
  owner approval in FEAT-001-FE-04 before adding frontend tooling. Environment
  variables, production serving/origin, persistence, model/provider, and
  deployment platform are not selected here; avoid adding those assumptions.
- No external model, database, or third-party service is mandated.
- Deployment URL deliverables require the owner/Orchestrator to confirm an
  allowed hosting platform and provide or authorize access to the relevant
  account/configuration. This is not a planning gate, but is a blocking
  dependency for deployment and live-URL verification.
- The deployment task's external browser/API reachability and live `curl` check
  are Backend-owned readiness criteria, not a substitute for post-readiness
  Tester integration/E2E verification. Tester verification follows both
  developer Ready reports; Reviewer follows Tester completion.
- The repository submission requires verifying access to the configured GitHub
  remote and preserving its existing commit history. The final `AGENTS.md`
  commit and a genuine AI conversation export must be available before
  submission; do not place secrets in either artifact.
