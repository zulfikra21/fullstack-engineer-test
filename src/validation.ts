import type { EventInput, HandoverRequest, HotelInput } from "./types.js";

export class RequestValidationError extends Error {
  readonly code: "INVALID_JSON" | "INVALID_REQUEST";
  readonly status = 400;

  constructor(code: "INVALID_JSON" | "INVALID_REQUEST", message: string) {
    super(message);
    this.name = "RequestValidationError";
    this.code = code;
  }
}

const fail = (message: string): never => {
  throw new RequestValidationError("INVALID_REQUEST", message);
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredString(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    return fail(`${path} must be a non-empty string`);
  }
  return value;
}

export function isRealCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= daysInMonth;
}

function validOffset(offset: string): boolean {
  const match = /^([+-])(\d{2}):(\d{2})$/.exec(offset);
  if (!match) return false;
  const hours = Number(match[2]);
  const minutes = Number(match[3]);
  return hours <= 14 && minutes <= 59 && (hours < 14 || minutes === 0);
}

export function isValidTimezone(timezone: string): boolean {
  if (/^[+-]\d{2}:\d{2}$/.test(timezone)) return validOffset(timezone);
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone }).format(0);
    return true;
  } catch {
    return false;
  }
}

export function isValidRfc3339Timestamp(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!match) return false;
  const [, year, month, day, hour, minute, second, offset] = match;
  if (!year || !month || !day || !hour || !minute || !second || !offset) return false;
  if (!isRealCalendarDate(`${year}-${month}-${day}`)) return false;
  if (Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return false;
  if (offset !== "Z" && !validOffset(offset)) return false;
  return Number.isFinite(Date.parse(value));
}

function validateHotel(value: unknown): HotelInput {
  if (!isRecord(value)) return fail("hotel must be an object");
  const hotel = value;
  const id = requiredString(hotel.id, "hotel.id");
  const name = requiredString(hotel.name, "hotel.name");
  const timezone = requiredString(hotel.timezone, "hotel.timezone");
  if (!isValidTimezone(timezone)) fail("hotel.timezone must be a valid UTC offset or IANA timezone");
  return { ...hotel, id, name, timezone };
}

function validateEvent(value: unknown, index: number): EventInput {
  const path = `events[${index}]`;
  if (!isRecord(value)) return fail(`${path} must be an object`);
  const event = value;
  const id = requiredString(event.id, `${path}.id`);
  const timestamp = requiredString(event.timestamp, `${path}.timestamp`);
  const type = requiredString(event.type, `${path}.type`);
  const description = requiredString(event.description, `${path}.description`);
  const status = requiredString(event.status, `${path}.status`);
  if (!isValidRfc3339Timestamp(timestamp)) fail(`${path}.timestamp must be a valid RFC 3339 date-time`);
  for (const optional of ["room", "guest"] as const) {
    const optionalValue = event[optional];
    if (optionalValue !== undefined && optionalValue !== null && typeof optionalValue !== "string") {
      fail(`${path}.${optional} must be a string or null`);
    }
  }
  return { ...event, id, timestamp, type, description, status };
}

export function validateHandoverRequest(value: unknown): HandoverRequest {
  if (!isRecord(value)) return fail("request body must be an object");
  const hotel = validateHotel(value.hotel);
  const rawEvents = value.events;
  if (!Array.isArray(rawEvents)) fail("events must be an array");
  const events = (rawEvents as unknown[]).map(validateEvent);
  const ids = new Set<string>();
  for (const event of events) {
    if (ids.has(event.id)) fail("events must have unique ids");
    ids.add(event.id);
  }
  const proseText = value.proseText;
  if (typeof proseText !== "string") fail("proseText must be a string");
  const morningDate = value.morningDate;
  if (typeof morningDate !== "string" || !isRealCalendarDate(morningDate)) {
    fail("morningDate must be a real date in YYYY-MM-DD format");
  }
  return {
    hotel,
    events,
    proseText: proseText as string,
    morningDate: morningDate as string,
  };
}

export function parseJsonBody(body: string): unknown {
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new RequestValidationError("INVALID_JSON", "Request body must contain valid JSON");
  }
}
