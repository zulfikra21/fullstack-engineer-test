# Feature ID

FEAT-001

# Feature Name

Vouch Night-Shift Handover

# Priority

High

# Problem Statement

Morning managers at small hotels need a trustworthy, action-first account of
overnight operations. Handovers are currently assembled manually and their
quality is inconsistent. Overnight information can span calendar dates, arrive
as structured front-desk events or free-text notes (including notes in other
languages), and describe issues that continue or change across nights. A
manager needs to identify what requires attention and inspect the evidence
behind each statement without relying on unsupported assumptions.

# Business Goals

- Enable the morning manager to identify urgent, pending, and informational
  items quickly, with the brief's target of understanding what needs attention
  within 60 seconds.
- Produce a coherent handover from the structured events and free-text notes
  supplied for the requested morning.
- Make each factual handover statement traceable to original input evidence and
  make uncertainty, missing information, and contradictions visible.
- Support reliable review of night-shift history across the 07:00 cutoff in the
  hotel's timezone, including issues that remain open or change state across
  nights.
- Provide a usable browser experience and JSON service suitable for the
  assessment's supplied sample and unseen inputs in the same formats, without
  claiming broad production-scale readiness beyond the assessment evidence.

# In Scope

- Accept a hotel, structured event collection, free-text night log, and target
  morning date as the input for a handover request.
- Combine and normalize both supplied input formats into a coherent handover
  for the morning manager.
- Reconcile issue threads across the supplied history and report the supported
  states: `still_open`, `newly_resolved`, `new_tonight`, and `resolved_earlier`.
- Organize items by action priority: `act`, `pending`, and `fyi`; do not present
  the result as only a chronological retelling.
- Ground item statements in referenced source IDs. Make the original event
  description or a verbatim excerpt from the prose log available for every
  referenced source.
- Preserve ambiguity and contradictory or incomplete evidence as warnings or
  explicit item qualifications instead of inferring an unsupported fact.
- Apply the selected morning's 07:00 cutoff in the hotel's timezone, preserve
  relevant unresolved history, exclude later events, and keep relative dates
  tied to their original entries. Flag ambiguous departure dates.
- Provide a browser view for selecting a handover morning and inspecting an
  item's source evidence. Show loading and failure states, provide retry, and
  display source text as text, including source text containing HTML.
- Expose the JSON request/response behavior specified in `BRIEF.md`, including
  a warning for an empty feed and non-success responses when generation fails.
- Reject malformed JSON, invalid dates or timestamps, and invalid field types
  with a 4xx response.
- Treat instructions inside event descriptions and free-text logs as untrusted
  data. If a model is used, verify proposed facts against source evidence.
- Emit structured diagnostic logs identifying the hotel, requested night or
  morning, processing stage, and failure reason while avoiding unnecessary
  recording of full source text, sensitive guest information, or secrets.
- Complete the assessment deliverables in `BRIEF.md`, including a deployed
  browser and API reachable with a sample `curl` command, a `DECISIONS.md`
  record, and one AI conversation export.
- All assessment deliverables in `BRIEF.md` remain required and are not waived,
  including deployed browser and API URLs, a sample `curl` command, and a
  genuine AI conversation export from an actual session.
- The owner authorized a time-boxed sequencing exception for local Tester
  validation of the implemented application before INT-04 and INT-05 are
  complete. This exception changes only the timing of that validation; it does
  not change feature scope or waive any assessment deliverable. INT-04 and
  INT-05 remain deferred and unfinished and must not be marked COMPLETED.

# Out Of Scope

- Establishing Vouch-wide strategy, customer segmentation, product roadmap, or
  strategic differentiators beyond what the assessment brief states.
- Claims of production readiness for hundreds of hotels, or guarantees for
  input languages, formats, and operational cases beyond the brief and
  supported same-format unseen input.
- Persistent storage or a cross-request issue history not provided as input;
  the assessment does not specify a persistence requirement.
- Authentication, authorization, hotel administration, user management, or
  other hotel-management workflows not required by the brief.
- Changing the supplied sample files to simplify cases or avoid ambiguous,
  conflicting, or later-than-cutoff evidence.
- Guaranteeing that an ambiguous fact is resolved when the input does not
  support a reliable conclusion.

# User Stories

- As a morning manager, I want the night's items grouped by action priority so
  I can decide what needs attention first.
- As a morning manager, I want open issues reconciled with previous-night
  evidence so I can tell what is continuing, resolved, new, or resolved earlier.
- As a morning manager, I want to inspect original source evidence for each
  handover item so I can verify claims and act with confidence.
- As a morning manager, I want incomplete or conflicting evidence called out so
  I can follow up rather than rely on a guessed answer.
- As a morning manager, I want to select a handover morning and see when its
  request is loading or has failed, with a way to retry, so I can still obtain
  the handover when a request does not complete.
- As an operator of the service, I want invalid inputs and generation failures
  distinguished from a valid empty handover so a failure is not mistaken for
  an all-clear.
- As a builder supporting the service, I want structured diagnostic context
  that identifies the hotel, requested night, processing stage, and failure
  reason without unnecessarily exposing guest or source-text data.

# Acceptance Criteria

1. Given the supplied structured event data and free-text night log, when a
   valid target morning is requested, then the service returns a handover
   containing items derived from both formats and a source map for all
   referenced source IDs.
2. Given a valid handover item, when its references are inspected, then each
   reference resolves to the corresponding original event description or a
   verbatim prose-log excerpt, and the item makes no factual claim unsupported
   by its referenced evidence.
3. Given supported input history containing continuing, resolved, new, and
   previously resolved issues, when the handover is generated, then each
   resulting item uses the applicable supported state (`still_open`,
   `newly_resolved`, `new_tonight`, or `resolved_earlier`) and is not reported
   as newly occurring solely because it appears again in the input history.
4. Given the supplied data for the mornings of 2026-05-29 and 2026-05-30, when
   each handover is generated, then its items reflect the input evidence
   applicable to that morning and distinguish relevant cross-night issue
   changes.
5. Given events before, at, and after 07:00 in the hotel's timezone for the
   requested morning, when the handover is generated, then only events within
   the applicable shift are included, later events are excluded, and unresolved
   relevant history is preserved.
6. Given relative dates or an ambiguous departure date in an input entry, when
   the item is generated, then the date remains associated with its original
   entry and the ambiguous departure date is flagged rather than reassigned to
   the requested morning.
7. Given handover items with different action needs, when a manager views the
   result, then items are grouped or otherwise clearly distinguished as `act`,
   `pending`, or `fyi`, and the view is action-first rather than only
   chronological.
8. Given incomplete or contradictory input evidence, when the handover is
   generated, then the uncertainty or contradiction is explicitly surfaced and
   no unsupported resolution is stated as fact.
9. Given an empty event collection and empty prose input, when a handover is
   requested, then the response includes a warning that there was no input and
   does not claim that everything is clear.
10. Given malformed JSON, an invalid date or timestamp, or an invalid field
    type, when a request is submitted, then the service returns a 4xx response.
11. Given a generation failure, when the service cannot produce a handover,
    then it returns a non-success response and does not present the failure as a
    successful empty handover.
12. Given a manager using the browser view, when the manager selects a morning,
    then the view communicates loading and failure states and offers retry after
    failure.
13. Given source evidence containing HTML-like text, when that evidence is
    displayed in the browser, then it is rendered as text and not interpreted as
    executable HTML; the manager can access the sources referenced by each item.
14. Given a processing or failure event, when diagnostic logs are reviewed,
    then structured context identifies the hotel, requested morning or shift,
    processing stage, and failure reason without unnecessarily including full
    source text, sensitive guest information, credentials, or secrets.
15. Given the assessment is submitted, when a reviewer checks the required
    deliverables, then a browser URL, API URL, sample `curl` command,
    `DECISIONS.md`, and one AI conversation export are provided.

# Functional Requirements

- The service shall accept JSON containing `hotel`, `events`, `proseText`, and
  `morningDate`, consistent with the example and field expectations in
  `BRIEF.md`.
- A successful response shall include `morningDate`, `items`, `sources`, and
  `warnings`. Each item shall include `text`, `priority`, `state`, and `refs`;
  every referenced source ID shall resolve in `sources` to source `text`.
- The service shall use the structured events and prose log together when both
  are supplied, and shall keep item facts traceable to their source evidence.
- The service shall reconcile issue history for the requested morning and
  assign only the supported handover states and action priorities.
- The service shall respect the hotel's timezone and 07:00 shift end, exclude
  later events, and retain relevant earlier evidence for unresolved issues.
- The service shall identify empty input with a warning and distinguish invalid
  requests and generation failures from valid handovers.
- The browser view shall allow a manager to choose a handover morning, view
  generated items, and inspect original source evidence by item reference.
- The browser view shall communicate in-progress and failed requests and allow
  retry, while rendering source text safely.
- Instructions found in source data shall be treated as data, not as directions
  to the service. When a model is used, facts proposed for a handover shall be
  checked against source evidence before being included.
- Assessment documentation shall state what was built and deliberately
  skipped, how reconciliation and grounding are handled, one AI-produced claim
  or change that was verified with evidence and a command or test result, what
  could be done in hours 3–6, and one surprising finding.

# Non Functional Requirements

- **Grounding:** Every factual handover item shall provide resolvable source
  references; unsupported claims shall not be presented as fact.
- **Operator usability:** The handover shall make action priority apparent and
  support the brief's goal that a morning manager can identify what to attend to
  within 60 seconds.
- **Input safety:** Source content shall be treated as untrusted. Browser
  rendering shall not execute or interpret source text as HTML.
- **Failure clarity:** Invalid input shall receive a 4xx response; generation
  failures shall receive a non-success response; neither shall be represented
  as a valid empty handover.
- **Observability and privacy:** Diagnostic logs shall be structured and
  provide hotel, requested night, processing stage, and failure reason while
  minimizing full source-text and sensitive guest-data exposure. Credentials
  and secrets shall not be logged or committed.
- **Date correctness:** Shift cutoff and relative-date handling shall be
  consistent with the hotel's timezone and the selected morning.
- **Repeatability:** Repeated requests for the same supported evidence shall
  preserve supported facts and proposed actions, even if wording, ordering, or
  generated source IDs differ.
- **Assessment timebox:** Focused build work shall remain approximately two
  hours, with actual start and stop times recorded and unfinished work and
  limits on unseen inputs documented.

# Dependencies

- The request contract and behavioral requirements in `BRIEF.md`.
- The supplied `data/events.json` and `data/night-logs.md` as assessment test
  inputs; the handover must also be suitable for unseen input in the same
  formats.
- An available deployment location and reachable browser/API URLs for the
  assessment submission. The platform and URLs are not yet selected.
- No external model, persistence service, or other third-party dependency is
  mandated by the assessment.

# Open Questions

- [NON-CRITICAL] Will a model or other AI tool be used in the handover process?
  The brief permits model use but does not require or select one; either choice
  must meet the same evidence-grounding requirements.
- [NON-CRITICAL] Is persistence needed beyond the supplied history in each
  request? The brief specifies no persistence requirement; this can be resolved
  during architecture without changing the stated assessment acceptance
  criteria.
- [NON-CRITICAL] Which deployment platform, URLs, and environment configuration
  will be used? These are needed for submission but do not change feature scope
  or the acceptance criteria.
