import type { EvidenceIndex, EvidenceSource } from "./evidence.js";
import { selectTargetShift } from "./shift.js";
import type { EventInput, HandoverItem, HandoverRequest, HandoverResponse, HandoverState } from "./types.js";

type EvidenceStatus = "open" | "resolved" | undefined;

interface IssueGroup {
  key: string;
  sources: EvidenceSource[];
  currentSources: EvidenceSource[];
}

function roomInText(text: string): string | undefined {
  return /\broom\s*(\d{2,4})\b/i.exec(text)?.[1]
    ?? /(?:^|\D)(\d{2,4})(?=\s*(?:房|那|—|–|-))/u.exec(text)?.[1];
}

function identityFor(source: EvidenceSource, room?: string): string {
  if (room) return `room:${room}`;
  const guest = source.event?.guest?.trim();
  if (guest) return `guest:${guest.toLowerCase()}`;
  // A category alone is not evidence that two unlocated reports share a thread.
  return `source:${source.id}`;
}

function topicKey(source: EvidenceSource): string {
  const text = `${source.event?.type ?? ""} ${source.text}`.toLowerCase();
  const room = source.event?.room?.trim() || roomInText(text);
  if (/air.?con|compressor|air conditioning/.test(text)) return `aircon:${identityFor(source, room)}`;
  if (/leak|drip|water leak/.test(text)) {
    // Normalize "near 215" and "near room 215" as the same corridor
    // landmark. Avoid merging separate corridors when no stable location exists.
    if (/corridor|hallway/.test(text)) {
      const nearbyRoom = /\bnear\s+(?:room\s*)?(\d{2,4})\b/i.exec(text)?.[1];
      const location = nearbyRoom ?? room;
      if (location) return `leak:corridor:${location}`;
      const floor = /\b(\d{1,2})(?:st|nd|rd|th)\s+floor\b/i.exec(text)?.[1];
      if (floor) return `leak:corridor:floor-${floor}`;
      return `leak:corridor:${source.id}`;
    }
    // Outside the corridor-specific matching above, a leak category (or even
    // a location word) alone does not establish that reports share a thread.
    return `leak:${identityFor(source, room)}`;
  }
  if (/no.?show/.test(text)) return `no-show:${identityFor(source, room)}`;
  if (/immigration|scanner|passport.{0,80}(?:scan|submit|report|backlog)|(?:scan|submit|report|backlog).{0,80}passport/.test(text)) {
    return "immigration-reporting";
  }
  if (/deposit/.test(text)) return `deposit:${identityFor(source, room)}`;
  if (/safe|lockbox/.test(text)) return `safe:${identityFor(source, room)}`;
  if (/noise|loud/.test(text)) return `noise:${roomInText(text) ?? room ?? source.id}`;
  if (/cracked basin|damage fee|damage report/.test(text)) return `damage:${identityFor(source, room)}`;
  if (/in-house|in house|door ajar|early checkout|checked out early/.test(text)) {
    return `occupancy:${identityFor(source, room)}`;
  }
  if (source.event) {
    const identity = room ?? source.event.guest ?? source.id;
    return `event:${String(source.event.type).toLowerCase()}:${identity}`;
  }
  return `prose:${source.id}`;
}

function statusOf(source: EvidenceSource): EvidenceStatus {
  if (source.event) {
    const status = source.event.status.toLowerCase();
    if (/^(?:unresolved|open|pending|in_progress|in progress)$/.test(status)) return "open";
    if (/^(?:resolved|closed|complete|completed|done)$/.test(status)) return "resolved";
  }
  const text = source.proseText ?? source.text;
  if (/\b(?:not resolved|not settled|not fixed|still open|not yet resolved)\b/i.test(text)) return "open";
  if (/\b(?:resolved|settle(?:d)?|fixed|repaired|paid|closed|cleared|back online)\b/i.test(text)) return "resolved";
  if (/\b(?:unresolved|still|not fixed|needs? follow.?up|must be|out of order|could not|never|pending|not yet|remains|has not)\b/i.test(text)) return "open";
  return undefined;
}

function latestStatus(sources: EvidenceSource[]): EvidenceStatus {
  for (let index = sources.length - 1; index >= 0; index -= 1) {
    const state = statusOf(sources[index]!);
    if (state) return state;
  }
  return undefined;
}

function isResolvedEarlier(source: EvidenceSource): boolean {
  return /\b(?:resolved|fixed|settled|closed)\s+(?:earlier|previously|yesterday|last night|before this shift)\b/i
    .test(source.text);
}

function shouldAct(sources: EvidenceSource[]): boolean {
  return sources.some(({ text }) => /\b(?:urgent|immediately|asap|first thing|before checkout|deadline|can't leave|cannot leave|locked inside)\b/i.test(text))
    || sources.some(({ text }) => /\b(?:passport backlog|safe .*locked)\b/i.test(text))
    || sources.some(({ text, event }) => (Boolean(event?.room?.trim()) || /\b(?:corridor|hallway|room\s*\d{2,4})\b/i.test(text)) && /\b(?:leak|drip)\b/i.test(text))
    || sources.some(({ text }) => /尽快|尽早|马上|赶飞机/.test(text));
}

function priorityFor(sources: EvidenceSource[], status: EvidenceStatus): HandoverItem["priority"] {
  if (shouldAct(sources)) return "act";
  if (status === "open") return "pending";
  return "fyi";
}

function itemState(currentSources: EvidenceSource[], previousSources: EvidenceSource[]): HandoverState {
  const currentStatus = latestStatus(currentSources);
  const previousStatus = latestStatus(previousSources);
  const explicitlyEarlier = currentSources.some(isResolvedEarlier);
  if (currentStatus === "resolved" && explicitlyEarlier) return "resolved_earlier";
  if (currentStatus === "resolved" && previousStatus === "open") return "newly_resolved";
  if (currentStatus === "open" && previousStatus === "open") return "still_open";
  if (currentStatus === undefined && previousStatus === "open") return "still_open";
  if (currentSources.length > 0) return "new_tonight";
  return "still_open";
}

function sourceOrder(source: EvidenceSource): number {
  if (source.event) return Date.parse(source.event.timestamp);
  if (source.proseMorningDate) return Date.parse(`${source.proseMorningDate}T00:00:00Z`);
  return Number.MAX_SAFE_INTEGER;
}

function isRelativeDeparture(source: EvidenceSource): boolean {
  return /\b(?:checkout|checks? out|departure|leaving|staying)\b/i.test(source.text)
    && /\b(?:tomorrow|yesterday|tonight|last night|a day or two|few days)\b/i.test(source.text);
}

function hasUncertainty(source: EvidenceSource): boolean {
  return /\b(?:could not|can't|cannot|unclear|assume|looks like|may have|claims|not verified|no photos|no approval|not recorded)\b/i.test(source.text);
}

function isRelevantEvent(event: EventInput): boolean {
  return Boolean(event.description.trim());
}

/** Evidence-first, model-free reconciliation. Ambiguous source identity stays separate. */
export function generateHandover(request: HandoverRequest, evidence: EvidenceIndex): HandoverResponse {
  const shift = selectTargetShift(request.events, request.morningDate, request.hotel.timezone);
  const eligibleEvents = new Set(shift.historyEvents.map((event) => event.id));
  const currentEvents = new Set(shift.currentShiftEvents.map((event) => event.id));
  const eventSources = evidence.eventSources.filter((source) => eligibleEvents.has(source.id) && isRelevantEvent(source.event!));
  const proseSources = evidence.proseSources.filter((source) => {
    const date = source.proseMorningDate;
    return date !== undefined && date <= request.morningDate;
  });
  const targetSources = [
    ...eventSources.filter((source) => currentEvents.has(source.id)),
    ...proseSources.filter((source) => source.proseMorningDate === request.morningDate),
  ];
  const priorSources = [
    ...eventSources.filter((source) => !currentEvents.has(source.id)),
    ...proseSources.filter((source) => source.proseMorningDate !== request.morningDate),
  ];

  const groups = new Map<string, IssueGroup>();
  for (const source of [...priorSources, ...targetSources]) {
    const key = topicKey(source);
    const group = groups.get(key) ?? { key, sources: [], currentSources: [] };
    group.sources.push(source);
    if (targetSources.includes(source)) group.currentSources.push(source);
    groups.set(key, group);
  }
  for (const group of groups.values()) {
    group.sources.sort((left, right) => sourceOrder(left) - sourceOrder(right));
    group.currentSources.sort((left, right) => sourceOrder(left) - sourceOrder(right));
  }

  const warnings = new Set<string>();
  if (request.events.length === 0 && request.proseText.trim().length === 0) {
    warnings.add("No input received; verify the feed.");
  }
  if (request.proseText.trim().length > 0 && evidence.proseSources.some((source) => !source.proseMorningDate)) {
    warnings.add("Some prose entries have no recognizable morning date and were excluded from date-scoped reconciliation.");
  }

  const items: HandoverItem[] = [];
  for (const group of groups.values()) {
    const currentSources = group.currentSources;
    const previousSources = group.sources.filter((source) => !currentSources.includes(source));
    const previousStatus = latestStatus(previousSources);
    const currentStatus = latestStatus(currentSources);

    if (currentSources.length === 0 && previousStatus !== "open") continue;
    const relevantSources = currentSources.length > 0
      ? [...previousSources, ...currentSources]
      : previousSources;
    if (currentSources.some(isRelativeDeparture)) {
      for (const source of currentSources.filter(isRelativeDeparture)) {
        warnings.add(`Relative departure timing remains tied to source ${source.id}; verify the date against that entry.`);
      }
    }
    for (const source of currentSources.filter(hasUncertainty)) {
      warnings.add(`Incomplete or uncertain evidence in source ${source.id} requires manager review.`);
    }
    for (const source of currentSources.filter(({ text }) => /[\u3400-\u9fff]/u.test(text))) {
      warnings.add(`Non-English evidence in source ${source.id} is retained verbatim; semantic interpretation is not inferred.`);
    }
    const currentStatuses = new Set(currentSources.map(statusOf).filter((status): status is Exclude<EvidenceStatus, undefined> => status !== undefined));
    if (currentStatuses.size > 1) {
      warnings.add(`Current evidence for issue group ${group.key} contains conflicting status signals.`);
    }

    const latestCurrent = currentSources.at(-1);
    const latestRelevant = latestCurrent ?? previousSources.at(-1);
    if (!latestRelevant) continue;
    const statement = latestRelevant.kind === "prose"
      ? latestRelevant.proseText ?? latestRelevant.text
      : latestRelevant.text;
    items.push({
      text: statement,
      priority: priorityFor(relevantSources, currentStatus ?? previousStatus),
      state: itemState(currentSources, previousSources),
      refs: [...new Set(relevantSources.map(({ id }) => id))],
    });
  }

  items.sort((left, right) => {
    const priority = { act: 0, pending: 1, fyi: 2 };
    return priority[left.priority] - priority[right.priority];
  });

  const referencedSources = new Set(items.flatMap(({ refs }) => refs));
  const sources: Record<string, { text: string }> = Object.create(null) as Record<string, { text: string }>;
  for (const id of referencedSources) {
    const source = evidence.byId.get(id);
    if (!source) throw new Error("Generated item references missing source evidence");
    sources[id] = { text: source.text };
  }
  return { morningDate: request.morningDate, items, sources, warnings: [...warnings] };
}
