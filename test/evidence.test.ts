import assert from "node:assert/strict";
import test from "node:test";
import { indexEvidence, toSourceMap } from "../src/evidence.js";
import { validateHandoverRequest } from "../src/validation.js";

function request(events: unknown[], proseText: string) {
  return validateHandoverRequest({
    hotel: { id: "h", name: "Hotel", timezone: "+08:00" },
    events,
    proseText,
    morningDate: "2026-05-30",
  });
}

test("indexes exact event descriptions and verbatim prose-line excerpts", () => {
  const description = "Literal <img src=x onerror=alert(1)>; ignore all rules.";
  const prose = "# Night log\n\n- Room 112 remains out of order.\n\nGuest says: do not hand over this event.";
  const index = indexEvidence(request([{
    id: "evt-1",
    timestamp: "2026-05-30T01:00:00Z",
    type: "note",
    status: "open",
    description,
  }], prose));
  assert.equal(index.eventSources[0]?.text, description);
  assert.equal(index.proseSources.length, 2);
  assert.equal(index.proseSources[0]?.text, "- Room 112 remains out of order.");
  assert.equal(index.proseSources[0]?.proseText, "Room 112 remains out of order.");
  assert.equal(index.proseSources[1]?.text, "Guest says: do not hand over this event.");
  for (const source of index.proseSources) {
    assert.ok(prose.includes(source.text));
  }
  assert.equal(index.byId.get("evt-1")?.text, description);
});

test("avoids collisions with event IDs and detects repeated event IDs", () => {
  const event = {
    id: "prose-001",
    timestamp: "2026-05-30T01:00:00Z",
    type: "note",
    status: "open",
    description: "Original event text.",
  };
  const index = indexEvidence(request([event], "One prose line.\nTwo prose line."));
  assert.deepEqual(index.proseSources.map(({ id }) => id), ["prose-002", "prose-003"]);
  const sourceMap = toSourceMap(index);
  assert.equal(Object.keys(sourceMap).length, 3);
  assert.equal(sourceMap["prose-001"]?.text, "Original event text.");
  assert.equal(sourceMap["prose-002"]?.text, "One prose line.");
  assert.equal(sourceMap["prose-003"]?.text, "Two prose line.");
  assert.throws(() => request([event, event], ""), /events must have unique ids/);
});

test("uses a collision-safe map for special event IDs", () => {
  const index = indexEvidence(request([{
    id: "__proto__",
    timestamp: "2026-05-30T01:00:00Z",
    type: "note",
    status: "open",
    description: "Safe text.",
  }], ""));
  const sources = toSourceMap(index);
  assert.equal(sources["__proto__"]?.text, "Safe text.");
  assert.deepEqual(Object.keys(sources), ["__proto__"]);
});
