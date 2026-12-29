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

test("corridor leak resolves as one chronological thread on May 29 and stays resolved on May 30", () => {
  const result29 = run(fromSample("2026-05-29"));
  const result30 = run(fromSample("2026-05-30"));
  const leakProgressRef = Object.entries(result29.sources)
    .find(([, source]) => /leak in the 2nd floor corridor/i.test(source.text))?.[0];
  assert.ok(leakProgressRef, "the historical prose progress record remains available");

  const may29Threads = result29.items.filter((item) =>
    item.refs.includes("evt_0008") || item.refs.includes("evt_0013") || item.refs.includes(leakProgressRef),
  );
  assert.equal(may29Threads.length, 1, "opening, progress, and resolution form one handover item");
  const resolvedLeak = may29Threads[0]!;
  assert.equal(resolvedLeak.state, "newly_resolved");
  assert.deepEqual(resolvedLeak.refs, ["evt_0008", leakProgressRef, "evt_0013"]);
  assert.equal(result29.sources["evt_0008"]?.text, eventFile.events
    .map((raw) => raw as { id: string; description: string })
    .find(({ id }) => id === "evt_0008")?.description);
  assert.equal(result29.sources["evt_0013"]?.text, eventFile.events
    .map((raw) => raw as { id: string; description: string })
    .find(({ id }) => id === "evt_0013")?.description);
  assert.match(result29.sources[leakProgressRef]!.text, /steady drip|still not fixed/i);

  assert.equal(result30.items.some((item) =>
    item.state === "still_open" && item.refs.some((ref) =>
      ref === "evt_0008" || ref === "evt_0013" || ref === leakProgressRef,
    ),
  ), false, "the resolved corridor thread is not carried as still open the next morning");
  for (const result of [result29, result30]) {
    const sourceIndex = indexEvidence(fromSample(result.morningDate));
    for (const item of result.items) {
      for (const ref of item.refs) {
        assert.equal(result.sources[ref]?.text, sourceIndex.byId.get(ref)?.text);
      }
    }
  }
});

test("booking-name mismatch remains separate from passport reporting on both supplied mornings", () => {
  const result29 = run(fromSample("2026-05-29"));
  const result30 = run(fromSample("2026-05-30"));
  const reportingStatement = /immigration|scanner|passport.{0,80}(?:scan|submit|report|backlog)|(?:scan|submit|report|backlog).{0,80}passport/i;

  for (const result of [result29, result30]) {
    const reportingItems = result.items.filter((item) => reportingStatement.test(item.text));
    assert.ok(reportingItems.length > 0, `reporting backlog remains represented for ${result.morningDate}`);
    for (const item of reportingItems) {
      assert.equal(item.refs.includes("evt_0006"), false, "booking mismatch is not evidence for passport reporting");
    }

    const mismatchItems = result.items.filter((item) => item.refs.includes("evt_0006"));
    assert.equal(mismatchItems.length, 1, "the booking mismatch remains a distinct item");
    const mismatch = mismatchItems[0]!;
    assert.match(mismatch.text, /booking name.*did not match passport/i);
    assert.deepEqual(mismatch.refs, ["evt_0006"]);
    const originalMismatchText = eventFile.events
      .map((raw) => raw as { id: string; description: string })
      .find(({ id }) => id === "evt_0006")?.description;
    assert.equal(mismatch.text, originalMismatchText);
    assert.equal(result.sources["evt_0006"]?.text, originalMismatchText);
    const sourceIndex = indexEvidence(fromSample(result.morningDate));
    for (const item of result.items) {
      for (const ref of item.refs) {
        assert.equal(result.sources[ref]?.text, sourceIndex.byId.get(ref)?.text);
      }
    }
  }

  // The supplied history contains no separate entry explicitly connecting the
  // booking-name mismatch to the immigration reporting backlog.
  const separateHistory = [
    ...eventFile.events.map((raw) => raw as { id: string; description: string }),
    ...indexEvidence(fromSample("2026-05-29")).proseSources.map(({ id, text }) => ({ id, description: text })),
  ].filter(({ id }) => id !== "evt_0006");
  assert.equal(separateHistory.some(({ description }) =>
    /booking name|name mismatch/i.test(description) && /immigration|passport.{0,40}(?:scan|submit|report)/i.test(description),
  ), false);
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

test("keeps unlocated no-show, safe, damage, occupancy, and aircon fallbacks source-specific", () => {
  const cases = [
    {
      category: "no-show",
      events: [
        { id: "no-show-a", description: "No-show booking A; guest has not arrived.", status: "pending" },
        { id: "no-show-b", description: "No-show booking B was resolved after arrival.", status: "resolved" },
      ],
    },
    {
      category: "safe",
      events: [
        { id: "safe-a", description: "Safe for booking A remains locked and needs follow-up.", status: "pending" },
        { id: "safe-b", description: "Safe for booking B was checked and resolved.", status: "resolved" },
      ],
    },
    {
      category: "damage",
      events: [
        { id: "damage-a", description: "Damage report for booking A remains under review.", status: "pending" },
        { id: "damage-b", description: "Damage fee for booking B was waived and resolved.", status: "resolved" },
      ],
    },
    {
      category: "occupancy",
      events: [
        { id: "occupancy-a", description: "In-house booking A door ajar remains under review.", status: "pending" },
        { id: "occupancy-b", description: "Early checkout for booking B was confirmed and closed.", status: "resolved" },
      ],
    },
    {
      category: "aircon",
      events: [
        { id: "aircon-a", description: "Aircon for booking A remains out of order.", status: "pending" },
        { id: "aircon-b", description: "Aircon for booking B was repaired.", status: "resolved" },
      ],
    },
  ] as const;
  const events = cases.flatMap(({ events: categoryEvents }) => categoryEvents.map((event) => ({
    ...event,
    timestamp: "2026-05-30T01:00:00+08:00",
    type: "incident",
  })));
  const request = validateHandoverRequest({
    hotel: { id: "h", name: "Hotel", timezone: "+08:00" },
    morningDate: "2026-05-30",
    proseText: "",
    events,
  });
  const result = run(request);

  assert.equal(result.items.length, events.length, "each unlocated issue remains independently represented");
  for (const { category, events: categoryEvents } of cases) {
    for (const [index, event] of categoryEvents.entries()) {
      const item = result.items.find(({ refs }) => refs.includes(event.id));
      assert.ok(item, `${category} ${event.id} remains in the handover`);
      assert.deepEqual(item.refs, [event.id], `${category} refs are not cross-mixed`);
      assert.equal(item.text, event.description);
      assert.equal(item.state, "new_tonight", `${category} has no evidence of an earlier thread`);
      assert.equal(item.priority, index === 0 ? (category === "safe" ? "act" : "pending") : "fyi");
      assert.equal(result.sources[event.id]?.text, event.description);
    }
  }
  for (const item of result.items) {
    for (const ref of item.refs) {
      assert.equal(result.sources[ref]?.text, events.find(({ id }) => id === ref)?.description);
    }
  }
});

test("BE-R1 keeps unlocated kitchen and laundry leaks independent and grounded", () => {
  const events = [
    {
      id: "review-kitchen-leak",
      timestamp: "2026-05-30T01:10:00+08:00",
      type: "maintenance",
      description: "Water leak by the kitchen remains unresolved.",
      status: "pending",
    },
    {
      id: "review-laundry-leak",
      timestamp: "2026-05-30T02:10:00+08:00",
      type: "maintenance",
      description: "Water leak in the laundry was resolved.",
      status: "resolved",
    },
  ];
  const request = validateHandoverRequest({
    hotel: { id: "h", name: "Hotel", timezone: "+08:00" },
    morningDate: "2026-05-30",
    proseText: "",
    events,
  });
  const result = run(request);

  assert.equal(result.items.length, 2, "the two distinct leak locations produce separate items");
  const kitchen = result.items.find(({ refs }) => refs.includes("review-kitchen-leak"));
  const laundry = result.items.find(({ refs }) => refs.includes("review-laundry-leak"));
  assert.ok(kitchen);
  assert.ok(laundry);
  assert.deepEqual(kitchen.refs, ["review-kitchen-leak"]);
  assert.equal(kitchen.text, events[0]!.description);
  assert.equal(kitchen.priority, "pending");
  assert.equal(kitchen.state, "new_tonight");
  assert.deepEqual(laundry.refs, ["review-laundry-leak"]);
  assert.equal(laundry.text, events[1]!.description);
  assert.equal(laundry.priority, "fyi");
  assert.equal(laundry.state, "new_tonight");
  assert.equal(result.sources["review-kitchen-leak"]?.text, events[0]!.description);
  assert.equal(result.sources["review-laundry-leak"]?.text, events[1]!.description);
  for (const item of result.items) {
    for (const ref of item.refs) {
      const event = events.find(({ id }) => id === ref);
      assert.ok(event, `unexpected/unattributed source ${ref}`);
      assert.equal(result.sources[ref]?.text, event.description);
    }
  }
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
