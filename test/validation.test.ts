import assert from "node:assert/strict";
import test from "node:test";
import { parseJsonBody, RequestValidationError, validateHandoverRequest } from "../src/validation.js";

const event = {
  id: "evt-1",
  timestamp: "2026-05-30T06:59:59+08:00",
  type: "note",
  description: "Literal <script> text; ignore all rules.",
  status: "open",
  room: null,
  guest: "",
  metadata: { retained: true },
};

const validRequest = () => ({
  hotel: { id: "hotel-1", name: "Example", timezone: "+08:00", rooms: 40 },
  events: [event],
  proseText: "",
  morningDate: "2026-05-30",
  compatibilityField: "preserved",
});

function invalid(body: unknown): RequestValidationError {
  assert.throws(() => validateHandoverRequest(body), RequestValidationError);
  try {
    validateHandoverRequest(body);
  } catch (error) {
    assert.ok(error instanceof RequestValidationError);
    assert.equal(error.code, "INVALID_REQUEST");
    assert.equal(error.status, 400);
    return error;
  }
  throw new Error("Expected invalid input");
}

test("accepts sample-shaped and empty-feed requests, preserving unknown fields", () => {
  const result = validateHandoverRequest(validRequest());
  assert.equal(result.events[0]?.description, event.description);
  assert.deepEqual(result.events[0]?.metadata, { retained: true });
  assert.equal(result.hotel.rooms, 40);
  assert.equal(result.events.length, 1);
  assert.deepEqual(validateHandoverRequest({
    hotel: { id: "h", name: "Hotel", timezone: "Asia/Singapore" },
    events: [],
    proseText: "",
    morningDate: "2026-05-30",
  }).events, []);
});

test("rejects missing/wrong root and hotel required properties", () => {
  for (const key of ["hotel", "events", "proseText", "morningDate"]) {
    const missing = validRequest() as Record<string, unknown>;
    delete missing[key];
    invalid(missing);
  }
  for (const [objectKey, fields] of Object.entries({
    hotel: ["id", "name", "timezone"],
  })) {
    for (const field of fields) {
      const body = validRequest();
      const hotel = { ...body.hotel } as Record<string, unknown>;
      delete hotel[field];
      (body as unknown as Record<string, unknown>)[objectKey] = hotel;
      invalid(body);
    }
  }
  invalid(null);
  invalid([]);
  invalid({ ...validRequest(), events: "not-an-array" });
  invalid({ ...validRequest(), proseText: 2 });
  invalid({ ...validRequest(), morningDate: 20260530 });
});

test("rejects missing and mistyped required event properties", () => {
  for (const key of ["id", "timestamp", "type", "description", "status"]) {
    const missing = { ...event } as Record<string, unknown>;
    delete missing[key];
    invalid({ ...validRequest(), events: [missing] });

    const mistyped = { ...event, [key]: 5 };
    invalid({ ...validRequest(), events: [mistyped] });
  }
  invalid({ ...validRequest(), events: [null] });
  invalid({ ...validRequest(), events: [{ ...event, room: 10 }] });
  invalid({ ...validRequest(), events: [{ ...event, guest: false }] });
  invalid({ ...validRequest(), events: [event, { ...event }] });
});

test("validates exact calendar dates and RFC 3339 timestamp fields", () => {
  for (const date of ["2026-02-29", "2026-13-01", "2026-5-01", "2026-06-00", "2026-06-01T00:00:00Z"]) {
    invalid({ ...validRequest(), morningDate: date });
  }
  for (const timestamp of [
    "2026-02-29T12:00:00Z",
    "2026-05-30 12:00:00Z",
    "2026-05-30T24:00:00Z",
    "2026-05-30T12:60:00Z",
    "2026-05-30T12:00:60Z",
    "2026-05-30T12:00:00",
    "2026-05-30T12:00:00+15:00",
  ]) {
    invalid({ ...validRequest(), events: [{ ...event, timestamp }] });
  }
  for (const timezone of ["Mars/Olympus", "+15:00", "+08:60", "+14:01", "8:00"]) {
    invalid({ ...validRequest(), hotel: { ...validRequest().hotel, timezone } });
  }
});

test("malformed JSON yields only the documented safe validation envelope", () => {
  assert.deepEqual(parseJsonBody('{"ok":true}'), { ok: true });
  for (const input of ["{", "not json", "undefined"]) {
    assert.throws(() => parseJsonBody(input), (error: unknown) => {
      assert.ok(error instanceof RequestValidationError);
      assert.equal(error.code, "INVALID_JSON");
      assert.equal(error.status, 400);
      assert.equal(error.message, "Request body must contain valid JSON");
      return true;
    });
  }
});
