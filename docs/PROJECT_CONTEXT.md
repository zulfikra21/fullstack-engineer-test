---
project: Vouch Night-Shift Handover Assessment
last_updated: 2026-12-29
---

# Project Context

This context is for the Vouch Night-Shift Handover assessment repository. It
describes the assessment scope, not Vouch’s full company, product portfolio,
customer base, or roadmap. `BRIEF.md` is the source of truth for assessment
requirements; this document summarizes them for agents.

## Product Goal and Operating Context

**Assessment requirements (BRIEF.md):** Build a service that prepares a
reliable, action-first night-shift handover for the morning manager at a small
hotel. The manager should be able to identify what needs attention quickly and
inspect the input evidence behind each handover item.

The shift runs approximately 23:00–07:00 and spans calendar dates. Issues can
remain open or be resolved over multiple nights. Inputs may include structured
front-desk events and free-text shift notes, including notes written in
languages other than English. The supplied sample covers one hotel; the brief
expects an approach that can handle unseen input in the same formats.

**Target user:** The morning manager receiving the handover.

**Assessment operating setting:** Small hotels with overnight front-desk
operations. The sample data is for Lumen Boutique Hotel in the `+08:00`
timezone. This does not establish a broader Vouch customer-segment strategy.

## Workflow and Domain Concepts

**Assessment requirements (BRIEF.md):**

- Ingest and normalize structured events and free-text night logs into a
  consistent handover view.
- Reconcile issues across nights. Supported item states are `still_open`,
  `newly_resolved`, `new_tonight`, and `resolved_earlier`.
- Present items by action priority (`act`, `pending`, `fyi`), rather than as a
  chronological retelling.
- Ground each statement in referenced input evidence. Preserve uncertainty and
  flag incomplete or contradictory evidence instead of guessing.
- Use the selected morning’s 07:00 cutoff in the hotel’s timezone, preserve
  unresolved history, and exclude later events. Keep relative dates attached to
  their original entries; flag ambiguous departure dates.
- Provide a browser view for choosing a handover morning and inspecting item
  sources. Show loading and failure states, allow retry, and render source text
  safely.
- Expose `POST /handover` with the request and response behavior specified in
  `BRIEF.md`. Invalid JSON, dates, timestamps, or field types require a 4xx
  response. Generation failures must not appear as successful empty handovers;
  an empty feed must produce a warning.
- Treat instructions appearing inside logs or event descriptions as untrusted
  input. If a model is used, verify proposed facts against source evidence.

The supplied files are test inputs, not an exhaustive product specification.
Do not alter them to avoid difficult cases.

## Features and Priorities

### Features Already Existing

**TBD.** The assessment sources do not establish an inventory of implemented
application features. Verify the current repository before describing any
functionality as already implemented. Sample data is not evidence that an
application feature exists.

### Assessment Scope / Required Capabilities

The capabilities listed in “Workflow and Domain Concepts” are requirements
from `BRIEF.md`, not claims about existing functionality or a Vouch-wide
roadmap.

For the time-boxed assessment, `BRIEF.md` gives this implementation emphasis:
first a correct handover for the supplied data; then date selection and source
inspection; then failure handling and focused tests. Record unfinished work and
limits on unseen inputs in `DECISIONS.md`.

No separate product roadmap, feature-priority tiers, or readiness estimates
are specified: **TBD**.

## Owner-Selected Implementation Stack

The project owner selected:

- Runtime: Node.js
- Backend framework: Express.js
- Backend language: TypeScript
- Browser UI: React
- Styling: Tailwind CSS and DaisyUI

These are owner implementation choices. `BRIEF.md` requires a Node.js backend
and browser view, while allowing framework and UI alternatives; this selected
stack is the repository’s chosen direction. Use existing package configuration
and scripts rather than assuming versions or commands.

## Constraints and Unresolved Decisions

### Requirements and workflow constraints

- Keep focused build work to approximately two hours; record actual start and
  stop times.
- Keep claims traceable to input sources. Do not resolve ambiguous or
  contradictory evidence by invention.
- Log enough structured context to debug hotel, requested night, processing
  stage, and failure reason without unnecessarily recording full source text,
  sensitive guest information, credentials, or secrets.
- Verify browser/API deployment reachability and the API with `curl` before
  claiming deployment is complete.
- Preserve the required deliverables in `BRIEF.md`, including `DECISIONS.md`
  and an AI conversation export.

### Required agent workflow

This context does not replace the assessment brief or waive the repository’s
planning and approval gates. Follow the workflow in `AGENTS.md` and the
relevant agent instructions:

1. Product Manager defines requirements and creates the PRD.
2. Architect creates Architecture and Tasks.
3. The owner approves the implementation scope.
4. Backend and Frontend Developers implement their assigned work and run
   focused tests.
5. Tester begins integration/E2E validation after both developers report
   ready.
6. Reviewer reviews after Tester reports PASS.

### Open questions — TBD unless the owner decides otherwise

- Whether a model will be used, and which model or tools; the brief permits
  model use but does not require or select one.
- Deployment platform, URLs, and environment configuration.
- Whether persistence is needed; the assessment does not specify a persistence
  requirement.
- Any additional project-specific blockers or gates beyond the requirements
  and agent workflow above.
- Vouch-wide customer segments, existing product features, roadmap priorities,
  and strategic differentiators. These are outside this assessment context
  unless the owner supplies them.

## Strategic Differentiators

**TBD.** The provided assessment sources do not define Vouch-wide strategic
differentiators. Do not invent or infer them.

## Gate / Blocker Critical

No additional product-level gate is specified in the assessment sources.
Mandatory planning, approval, testing, and review gates described above remain
in force.
