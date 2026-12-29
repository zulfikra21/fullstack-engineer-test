import type { EventInput } from "./types.js";

export interface SelectedShift {
  startMs: number;
  cutoffMs: number;
  currentShiftEvents: EventInput[];
  historyEvents: EventInput[];
}

function parseOffsetMinutes(timezone: string): number | undefined {
  const match = /^([+-])(\d{2}):(\d{2})$/.exec(timezone);
  if (!match) return undefined;
  const [, sign, hourText, minuteText] = match;
  if (!sign || !hourText || !minuteText) return undefined;
  const minutes = Number(hourText) * 60 + Number(minuteText);
  return sign === "+" ? minutes : -minutes;
}

function dateAsUtc(date: string, hour: number): number {
  const [year, month, day] = date.split("-").map(Number);
  return Date.UTC(year!, month! - 1, day!, hour, 0, 0, 0);
}

function previousCalendarDate(date: string): string {
  const prior = new Date(Date.parse(`${date}T00:00:00Z`) - 86_400_000);
  return `${prior.getUTCFullYear().toString().padStart(4, "0")}-${String(prior.getUTCMonth() + 1).padStart(2, "0")}-${String(prior.getUTCDate()).padStart(2, "0")}`;
}

function offsetAt(epochMs: number, timezone: string): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(epochMs));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value;
  const year = Number(part("year"));
  const month = Number(part("month"));
  const day = Number(part("day"));
  const hour = Number(part("hour"));
  const minute = Number(part("minute"));
  const second = Number(part("second"));
  return Date.UTC(year, month - 1, day, hour, minute, second) - Math.floor(epochMs / 1000) * 1000;
}

function localBoundary(date: string, hour: number, timezone: string): number {
  const asUtc = dateAsUtc(date, hour);
  const fixedOffset = parseOffsetMinutes(timezone);
  if (fixedOffset !== undefined) return asUtc - fixedOffset * 60_000;

  let guess = asUtc;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const adjusted = asUtc - offsetAt(guess, timezone);
    if (adjusted === guess) break;
    guess = adjusted;
  }
  return guess;
}

/**
 * Selects the half-open target shift and the full eligible history. The latter
 * deliberately retains records before the shift so reconciliation can carry
 * forward evidence-supported open issues.
 */
export function selectTargetShift(
  events: EventInput[],
  morningDate: string,
  timezone: string,
): SelectedShift {
  const startMs = localBoundary(previousCalendarDate(morningDate), 23, timezone);
  const cutoffMs = localBoundary(morningDate, 7, timezone);
  const historyEvents = events.filter((event) => Date.parse(event.timestamp) < cutoffMs);
  const currentShiftEvents = historyEvents.filter((event) => {
    const timestamp = Date.parse(event.timestamp);
    return timestamp >= startMs && timestamp < cutoffMs;
  });
  return { startMs, cutoffMs, currentShiftEvents, historyEvents };
}
