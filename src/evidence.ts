import type { EventInput, HandoverRequest } from "./types.js";
import { isRealCalendarDate } from "./validation.js";

export interface EvidenceSource {
  id: string;
  text: string;
  kind: "event" | "prose";
  event?: EventInput;
  proseText?: string;
  proseMorningDate?: string;
}

export interface EvidenceIndex {
  byId: Map<string, EvidenceSource>;
  eventSources: EvidenceSource[];
  proseSources: EvidenceSource[];
}

/** Index only evidence present in the request; source text is kept verbatim. */
export function indexEvidence(request: HandoverRequest): EvidenceIndex {
  const byId = new Map<string, EvidenceSource>();
  const eventSources: EvidenceSource[] = [];
  const proseSources: EvidenceSource[] = [];

  for (const event of request.events) {
    if (byId.has(event.id)) throw new Error("Duplicate source ID encountered after request validation");
    const source: EvidenceSource = {
      id: event.id,
      text: event.description,
      kind: "event",
      event,
    };
    byId.set(source.id, source);
    eventSources.push(source);
  }

  let sequence = 1;
  let proseMorningDate: string | undefined;
  const year = request.morningDate.slice(0, 4);
  for (const originalLine of request.proseText.split(/\r?\n/)) {
    const excerpt = originalLine.trim();
    if (/^#{1,6}\s/.test(excerpt)) proseMorningDate = undefined;
    const headingDate = /morning\s+\w+\s+(\d{1,2})\s+([A-Za-z]+)/i.exec(excerpt);
    if (headingDate) {
      const month = monthNumber(headingDate[2] ?? "");
      if (month !== undefined) {
        const candidate = `${year}-${String(month).padStart(2, "0")}-${String(Number(headingDate[1])).padStart(2, "0")}`;
        proseMorningDate = isRealCalendarDate(candidate) ? candidate : undefined;
      } else {
        proseMorningDate = undefined;
      }
    }
    if (!excerpt || /^#{1,6}\s/.test(excerpt) || /^-{3,}$/.test(excerpt) || /^>/.test(excerpt)) continue;

    let id: string;
    do {
      id = `prose-${String(sequence).padStart(3, "0")}`;
      sequence += 1;
    } while (byId.has(id));

    const source: EvidenceSource = {
      id,
      text: excerpt,
      kind: "prose",
      proseText: excerpt.replace(/^[-*]\s+/, ""),
      ...(proseMorningDate ? { proseMorningDate } : {}),
    };
    byId.set(id, source);
    proseSources.push(source);
  }

  return { byId, eventSources, proseSources };
}

function monthNumber(monthName: string): number | undefined {
  const month = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"]
    .findIndex((shortName) => monthName.toLowerCase().startsWith(shortName));
  return month < 0 ? undefined : month + 1;
}

export function toSourceMap(index: EvidenceIndex): Record<string, { text: string }> {
  const result: Record<string, { text: string }> = Object.create(null) as Record<string, { text: string }>;
  for (const [id, source] of index.byId) {
    if (Object.hasOwn(result, id)) throw new Error("Source ID collision while building source map");
    result[id] = { text: source.text };
  }
  return result;
}
