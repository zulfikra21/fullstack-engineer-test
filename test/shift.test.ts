import assert from "node:assert/strict";
import test from "node:test";
import { selectTargetShift } from "../src/shift.js";
import { validateHandoverRequest } from "../src/validation.js";

function events(timestamps: string[]) {
  return validateHandoverRequest({
    hotel: { id: "h", name: "Hotel", timezone: "+08:00" },
    events: timestamps.map((timestamp, index) => ({
      id: `e-${index}`,
      timestamp,
      type: "note",
      description: `Source ${index}`,
      status: "open",
    })),
    proseText: "",
    morningDate: "2026-05-30",
  }).events;
}

test("uses the fixed-offset half-open shift and filters later history", () => {
  const source = events([
    "2026-05-29T22:59:59+08:00",
    "2026-05-29T23:00:00+08:00",
    "2026-05-29T23:00:01+08:00",
    "2026-05-30T06:59:59+08:00",
    "2026-05-30T07:00:00+08:00",
    "2026-05-30T12:00:00+08:00",
  ]);
  const selected = selectTargetShift(source, "2026-05-30", "+08:00");
  assert.deepEqual(selected.currentShiftEvents.map(({ id }) => id), ["e-1", "e-2", "e-3"]);
  assert.deepEqual(selected.historyEvents.map(({ id }) => id), ["e-0", "e-1", "e-2", "e-3"]);
  assert.equal(selected.currentShiftEvents[2]?.timestamp, "2026-05-30T06:59:59+08:00");
});

test("selects supplied sample mornings independently across their dates", () => {
  const source = events([
    "2026-05-28T22:59:59+08:00",
    "2026-05-28T23:00:00+08:00",
    "2026-05-29T06:59:59+08:00",
    "2026-05-29T07:00:00+08:00",
    "2026-05-29T23:40:00+08:00",
    "2026-05-30T06:59:59+08:00",
    "2026-05-30T07:00:00+08:00",
  ]);
  const may29 = selectTargetShift(source, "2026-05-29", "+08:00");
  const may30 = selectTargetShift(source, "2026-05-30", "+08:00");
  assert.deepEqual(may29.currentShiftEvents.map(({ id }) => id), ["e-1", "e-2"]);
  assert.deepEqual(may30.currentShiftEvents.map(({ id }) => id), ["e-4", "e-5"]);
  assert.ok(may30.historyEvents.every((item) => item.id !== "e-6"));
  assert.equal(may30.historyEvents[0]?.timestamp, source[0]?.timestamp);
});

test("applies IANA timezone DST offsets to local shift boundaries", () => {
  const source = events([
    "2026-03-08T03:59:59Z",
    "2026-03-08T04:00:00Z",
    "2026-03-08T10:59:59Z",
    "2026-03-08T11:00:00Z",
  ]);
  const selected = selectTargetShift(source, "2026-03-08", "America/New_York");
  assert.deepEqual(selected.currentShiftEvents.map(({ id }) => id), ["e-1", "e-2"]);
  assert.deepEqual(selected.historyEvents.map(({ id }) => id), ["e-0", "e-1", "e-2"]);
});
