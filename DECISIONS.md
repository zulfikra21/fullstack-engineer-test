# Vouch Night-Shift Handover — Decisions and Limits

## What I built

- A small Node.js/TypeScript/Express service with one endpoint, `POST /handover`.
  It validates the request, selects the shift ending at 07:00 in the hotel's
  timezone, indexes the source evidence, reconciles issues across nights, and
  returns an action-first handover with warnings when the evidence is unclear.
- A React, Tailwind, and DaisyUI page for choosing the handover morning, reading
  items by priority, and opening the source behind each item. Loading, failure,
  retry, and empty-feed states are visible, and source text is rendered as text.
- The page uses the same API and sends the supplied hotel, events, and prose log
  with the selected morning. It is running at
  `https://vouch.bataksi.web.id`, with the API at
  `https://api.vouch.bataksi.web.id/handover`.

## What I deliberately skipped

- No model, database, authentication, or cross-request issue memory. The service
  is request-scoped: the caller sends the history it wants reconciled. That keeps
  the result deterministic and easy to inspect, though each request must carry
  enough context.
- No broad multilingual semantic engine. Prose handling is deliberately
  conservative: clear patterns are used, non-English text is preserved verbatim,
  and uncertain or undated text stays separate or produces a warning.
- No CRUD or admin screens. The brief only asks for handover generation and a
  browser view for inspecting evidence.

## Tracking issues across nights

Everything needed for reconciliation comes from the history in the request. A
shift is the local interval from 23:00 on the previous date to 07:00 on the
selected morning; events at or after that cutoff are left out.

An issue keeps the same thread only when the evidence supports it. A shared room
or location and topic is treated as the same thread only when a source explicitly
supports that link; otherwise items stay separate rather than being merged. Prior
open issues remain `still_open` until a later source resolves them. The four
states are `still_open`, `newly_resolved`, `new_tonight`, and `resolved_earlier`.

Relative dates stay tied to the entry that mentioned them. If a checkout or
departure date is ambiguous, it is flagged for the manager instead of being
moved to the selected morning.

## Keeping every statement grounded

Each item points to source IDs in `refs`. Those IDs must exist in `sources`.
Structured items use the original event description; prose items use a verbatim
excerpt from the log. A claim without a source is not emitted.

There is no model in the response path, so there is no model free-writing text.
Incomplete or contradictory evidence is surfaced with warnings. Text in a log
that sounds like an instruction is treated as data for the manager to read, not
as a command for the service. In the browser, source text is rendered as React
text rather than HTML, so HTML-like content does not execute.

## Where AI helped, and one thing I verified

AI was most useful while turning the requirements into test cases, tracing odd
reconciliation behaviour, and checking the local and deployed flows.

One AI-assisted change I verified was the leak-grouping fix in commit `706dbe9`.
Before the fix, a pending kitchen leak and a resolved laundry leak were merged
into one item because both were unlocated leaks. AI helped trace the merge to the
generic leak key; the fix gives each unlocated leak a source-specific identity.
I verified it with `npm test` (25 backend tests passing), `npm run build`, and a
direct POST to the deployed API using only those two events. Before the redeploy
the live response still merged them; after the redeploy it returned two separate
items: kitchen leak `pending` with only its own ref, and laundry leak `fyi` with
only its own ref. I repeated the request after the server update and got the same
result. The supplied 29 and 30 May requests also pass schema and source-ref
checks on the live API.

## If I had hours 3–6

- Broaden prose handling and test it against unseen notes in other languages,
  while still requiring every output claim to carry a source.
- Add harder histories: long gaps between nights, conflicting updates, ambiguous
  room or guest identities, DST boundaries, and partial prose logs.
- Run more browser accessibility and cross-browser checks, and review structured
  logs against realistic failure scenarios.
- For use across many hotels, revisit how much history each request carries and
  how operators can inspect or correct a bad reconciliation.

## One thing that surprised me

A deployment can pass the supplied sample checks and still behave differently
from the local build. The stale deployed API only showed the leak-grouping bug
when I sent a small fixture with two unrelated leaks. Checking the live service
with the actual new behaviour mattered as much as the unit tests.

## Trying the API

Build a request from the supplied sample, then post it with `curl`:

```sh
node --input-type=module -e 'import fs from "node:fs"; const d=JSON.parse(fs.readFileSync("data/events.json","utf8")); process.stdout.write(JSON.stringify({hotel:d.hotel,events:d.events,proseText:fs.readFileSync("data/night-logs.md","utf8"),morningDate:"2026-05-30"}));' > request.json

curl -sS -X POST https://api.vouch.bataksi.web.id/handover \
  -H 'Content-Type: application/json' --data-binary @request.json
```

A handover for 30 May returns 16 items, 24 sources, and 2 warnings. The same
command with `2026-05-29` returns 11 items, 18 sources, and 1 warning.

## Time and limits

- I worked from 08:48 to 10:30 in one focused sitting (1 hour 42 minutes).
  Deployment setup took a larger share of that time than expected while I
  adjusted the server configuration. I also hit a few workflow stalls when agent
  state lagged behind the live deployment; I resolved them by checking the
  deployed API directly.
- Prose matching is pattern-based and conservative. It is not a claim of broad
  multilingual understanding or production-scale accuracy.
- The service has no persistence; it relies on the caller sending the relevant
  history. If a request contains only the latest night, older open threads
  cannot be recovered.
- The deployment host does not expose a build SHA. Live behaviour was verified,
  but the exact commit served cannot be independently attested from the URL.
- No secrets or credentials are committed to the repository.
