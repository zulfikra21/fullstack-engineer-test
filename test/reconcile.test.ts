import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { indexEvidence } from "../src/evidence.js";
import { generateHandover } from "../src/reconcile.js";
import { validateHandoverRequest } from "../src/validation.js";
import type { HandoverRequest } from "../src/types.js";

const eventFile = JSON.parse(readFileSync("data/events.json", "utf8")) as {
  hotel: Record<string, unknown>;
  events: unknown[];
};
const proseText = readFileSync("data/night-logs.md", "utf8");

function fromSample(morningDate: string): HandoverRequest {
  return validateHandoverRequest({
    hotel: eventFile.hotel,
    events: eventFile.events,
    proseText,
    morningDate,
  });
}

function run(request: HandoverRequest) {
  const index = indexEvidence(request);
  return generateHandover(request, index);
}

test("sample May 29/30 reconciliation uses the right shifts, older issue context, and grounded sources", () => {
  const may29 = fromSample("2026-05-29");
  const may30 = fromSample("2026-05-30");
  const result29 = run(may29);
  const result30 = run(may30);

  const aircon = result30.items.find((item) => item.refs.includes("evt_0018"));
  assert.ok(aircon);
  assert.equal(aircon.state, "still_open");
  assert.ok(aircon.refs.includes("evt_0002"));

  const compliance = result30.items.find((item) => item.refs.includes("evt_0019"));
  assert.ok(compliance);
  assert.equal(compliance.state, "still_open");
  assert.ok(compliance.refs.includes("evt_0009"));
  const deposit = result30.items.find((item) => item.refs.includes("evt_0014"));
  assert.ok(deposit);
  assert.equal(deposit.state, "still_open");
  assert.ok(deposit.refs.includes("evt_0007"));
  const noShow = result30.items.find((item) => item.refs.includes("evt_0012"));
  assert.ok(noShow);
  assert.equal(noShow.state, "still_open");
  assert.ok(noShow.refs.some((ref) => ref.startsWith("prose-")));

  assert.ok(result29.items.some((item) => item.refs.includes("evt_0013") && item.state === "newly_resolved"));
  assert.ok(result29.items.some((item) => item.refs.some((ref) => ref.startsWith("prose-"))));
  assert.ok(result30.items.some((item) => item.refs.includes("evt_0026") && item.text.includes("SYSTEM NOTE")));
  assert.ok(!result30.items.some((item) => item.refs.includes("evt_0014") && item.refs.includes("evt_0019") && item.text.includes("07:00")));

  for (const result of [result29, result30]) {
    for (const item of result.items) {
      assert.ok(item.refs.length > 0);
      for (const ref of item.refs) assert.equal(typeof result.sources[ref]?.text, "string");
    }
  }
  assert.ok(!result30.sources["evt_0014"] || result30.items.some((item) => item.refs.includes("evt_0014")));
});

test("classifies all supported states and priorities without merging distinct rooms", () => {
  const request = validateHandoverRequest({
    hotel: { id: "h", name: "Hotel", timezone: "+08:00" },
    morningDate: "2026-05-30",
    proseText: "",
    events: [
      { id: "prior-aircon", timestamp: "2026-05-29T22:00:00+08:00", type: "maintenance", room: "111", description: "Aircon remains broken; needs repair.", status: "unresolved" },
      { id: "prior-leak", timestamp: "2026-05-29T22:10:00+08:00", type: "facilities", room: "215", description: "Water leak near room 215, still not fixed.", status: "unresolved" },
      { id: "aircon", timestamp: "2026-05-30T00:10:00+08:00", type: "maintenance", room: "111", description: "Aircon remains out of order pending a part.", status: "unresolved" },
      { id: "resolved", timestamp: "2026-05-30T01:00:00+08:00", type: "facilities", room: "215", description: "Leak near room 215 was resolved tonight.", status: "resolved" },
      { id: "new", timestamp: "2026-05-30T02:00:00+08:00", type: "complaint", room: "302", description: "Noise from room 307; please check.", status: "unresolved" },
      { id: "earlier", timestamp: "2026-05-30T03:00:00+08:00", type: "maintenance", room: "400", description: "Room 400 aircon was resolved yesterday; verified.", status: "resolved" },
    ],
  });
  const result = run(request);
  assert.equal(result.items.find(({ refs }) => refs.includes("aircon"))?.state, "still_open");
  assert.equal(result.items.find(({ refs }) => refs.includes("resolved"))?.state, "newly_resolved");
  assert.equal(result.items.find(({ refs }) => refs.includes("new"))?.state, "new_tonight");
  assert.equal(result.items.find(({ refs }) => refs.includes("earlier"))?.state, "resolved_earlier");
  assert.ok(result.items.some(({ priority }) => priority === "act"));
  assert.ok(result.items.some(({ priority }) => priority === "pending"));
  assert.ok(result.items.some(({ priority }) => priority === "fyi"));
  assert.notEqual(
    result.items.find(({ refs }) => refs.includes("aircon"))?.refs.includes("prior-leak"),
    true,
  );
});

test("preserves source-relative departure wording and warns on ambiguity and conflicting evidence", () => {
  const request = validateHandoverRequest({
    hotel: { id: "h", name: "Hotel", timezone: "+08:00" },
    morningDate: "2026-05-30",
    proseText: "",
    events: [{
      id: "relative",
      timestamp: "2026-05-30T00:45:00+08:00",
      type: "checkout",
      room: "309",
      description: "Guest checks out tomorrow morning; deposit still not collected.",
      status: "unresolved",
    }],
  });
  const result = run(request);
  assert.ok(result.items[0]?.text.includes("tomorrow morning"));
  assert.ok(result.warnings.some((warning) => warning.includes("Relative departure timing")));
  assert.ok(result.warnings.some((warning) => warning.includes("uncertain evidence")) === false);
});

test("warns on conflicting status and keeps uncertain issue identities separate", () => {
  const request = validateHandoverRequest({
    hotel: { id: "h", name: "Hotel", timezone: "+08:00" },
    morningDate: "2026-05-30",
    proseText: "",
    events: [
      { id: "open", timestamp: "2026-05-30T00:10:00+08:00", type: "maintenance", room: "550", description: "Aircon remains broken.", status: "unresolved" },
      { id: "closed", timestamp: "2026-05-30T00:20:00+08:00", type: "maintenance", room: "550", description: "Aircon repair marked complete.", status: "resolved" },
      { id: "unknown-a", timestamp: "2026-05-30T00:30:00+08:00", type: "note", room: null, guest: null, description: "A report with no reliable issue identity.", status: "pending" },
      { id: "unknown-b", timestamp: "2026-05-30T00:40:00+08:00", type: "note", room: null, guest: null, description: "Another report with no reliable issue identity.", status: "pending" },
    ],
  });
  const result = run(request);
  assert.ok(result.warnings.some((warning) => warning.includes("conflicting status signals")));
  assert.ok(result.items.some((item) => item.refs.includes("unknown-a") && !item.refs.includes("unknown-b")));
  assert.ok(result.items.some((item) => item.refs.includes("unknown-b") && !item.refs.includes("unknown-a")));
});

test("empty feed warns and never claims the hotel is all clear", () => {
  const result = run(validateHandoverRequest({
    hotel: { id: "h", name: "Hotel", timezone: "+08:00" },
    events: [],
    proseText: "",
    morningDate: "2026-05-30",
  }));
  assert.deepEqual(result.items, []);
  assert.ok(result.warnings.some((warning) => warning.includes("No input received")));
  assert.ok(!result.warnings.some((warning) => /all clear/i.test(warning)));
});
