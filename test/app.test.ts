import assert from "node:assert/strict";
import test from "node:test";
import { createServer, type Server } from "node:http";
import { createApp, type DiagnosticRecord } from "../src/app.js";

const requestBody = {
  hotel: { id: "lumen-sg", name: "Lumen Hotel", timezone: "+08:00" },
  events: [{
    id: "evt-1",
    timestamp: "2026-05-30T01:00:00+08:00",
    type: "maintenance",
    description: "Aircon remains out of order.",
    status: "unresolved",
  }],
  proseText: "",
  morningDate: "2026-05-30",
};

async function withServer<T>(app: ReturnType<typeof createApp>, run: (url: string) => Promise<T>): Promise<T> {
  const server: Server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server did not bind a TCP port");
  try {
    return await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("POST /handover returns the contract and source map with structured non-source logs", async () => {
  const logs: DiagnosticRecord[] = [];
  const app = createApp({ log: (record) => logs.push(record) });
  await withServer(app, async (url) => {
    const response = await fetch(`${url}/handover`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(requestBody),
    });
    assert.equal(response.status, 200);
    const body = await response.json() as {
      morningDate: string;
      items: Array<{ text: string; priority: string; state: string; refs: string[] }>;
      sources: Record<string, { text: string }>;
      warnings: string[];
    };
    assert.equal(body.morningDate, requestBody.morningDate);
    assert.ok(Array.isArray(body.items));
    assert.ok(body.items.length > 0);
    assert.equal(typeof body.sources["evt-1"]?.text, "string");
    for (const item of body.items) {
      assert.ok(item.text);
      assert.ok(["act", "pending", "fyi"].includes(item.priority));
      assert.ok(["still_open", "newly_resolved", "new_tonight", "resolved_earlier"].includes(item.state));
      for (const ref of item.refs) assert.equal(typeof body.sources[ref]?.text, "string");
    }
    assert.deepEqual(body.warnings, []);
  });
  assert.ok(logs.some((record) => record.event === "handover_processing" && record.hotelId === "lumen-sg" && record.morningDate === "2026-05-30"));
  assert.ok(logs.some((record) => record.event === "handover_completed"));
  assert.ok(!JSON.stringify(logs).includes(requestBody.events[0]!.description));
});

test("B-01 deposit API reproduction keeps unlocated pending and resolved bookings independent", async () => {
  const events = [
    {
      id: "deposit-booking-a",
      timestamp: "2026-05-30T01:10:00+08:00",
      type: "deposit",
      description: "Deposit for booking A was not collected.",
      status: "pending",
    },
    {
      id: "deposit-booking-b",
      timestamp: "2026-05-30T02:10:00+08:00",
      type: "deposit",
      description: "Deposit for booking B was returned.",
      status: "resolved",
    },
  ];
  const app = createApp();
  await withServer(app, async (url) => {
    const response = await fetch(`${url}/handover`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...requestBody, events }),
    });
    assert.equal(response.status, 200);
    const body = await response.json() as {
      items: Array<{ text: string; priority: string; state: string; refs: string[] }>;
      sources: Record<string, { text: string }>;
    };

    const bookingA = body.items.filter(({ refs }) => refs.includes("deposit-booking-a"));
    const bookingB = body.items.filter(({ refs }) => refs.includes("deposit-booking-b"));
    assert.equal(bookingA.length, 1, "the open booking A deposit is represented once");
    assert.equal(bookingB.length, 1, "the resolved booking B deposit is represented once");
    assert.deepEqual(bookingA[0]!.refs, ["deposit-booking-a"]);
    assert.deepEqual(bookingB[0]!.refs, ["deposit-booking-b"]);
    assert.equal(bookingA[0]!.priority, "pending");
    assert.equal(bookingA[0]!.state, "new_tonight");
    assert.equal(bookingB[0]!.priority, "fyi");
    assert.equal(bookingB[0]!.state, "new_tonight");
    assert.equal(bookingA[0]!.text, events[0]!.description);
    assert.equal(bookingB[0]!.text, events[1]!.description);
    assert.equal(body.sources["deposit-booking-a"]?.text, events[0]!.description);
    assert.equal(body.sources["deposit-booking-b"]?.text, events[1]!.description);
    for (const item of body.items) {
      for (const ref of item.refs) {
        const event = events.find(({ id }) => id === ref);
        assert.ok(event, `unexpected/unattributed source ${ref}`);
        assert.equal(body.sources[ref]?.text, event.description);
      }
    }
  });
});

test("BE-R1 POST /handover keeps unlocated kitchen and laundry leaks independent", async () => {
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
  const app = createApp();
  await withServer(app, async (url) => {
    const response = await fetch(`${url}/handover`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...requestBody, events }),
    });
    assert.equal(response.status, 200);
    const body = await response.json() as {
      items: Array<{ text: string; priority: string; state: string; refs: string[] }>;
      sources: Record<string, { text: string }>;
    };

    assert.equal(body.items.length, 2, "the two distinct leak locations produce separate items");
    const kitchen = body.items.find(({ refs }) => refs.includes("review-kitchen-leak"));
    const laundry = body.items.find(({ refs }) => refs.includes("review-laundry-leak"));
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
    assert.equal(body.sources["review-kitchen-leak"]?.text, events[0]!.description);
    assert.equal(body.sources["review-laundry-leak"]?.text, events[1]!.description);
    for (const item of body.items) {
      for (const ref of item.refs) {
        const event = events.find(({ id }) => id === ref);
        assert.ok(event, `unexpected/unattributed source ${ref}`);
        assert.equal(body.sources[ref]?.text, event.description);
      }
    }
  });
});

test("empty feed returns a warning; invalid JSON and request errors use safe 400 envelopes", async () => {
  const logs: DiagnosticRecord[] = [];
  const app = createApp({ log: (record) => logs.push(record) });
  await withServer(app, async (url) => {
    const empty = await fetch(`${url}/handover`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...requestBody, events: [] }),
    });
    assert.equal(empty.status, 200);
    const emptyBody = await empty.json() as { warnings: string[]; items: unknown[] };
    assert.deepEqual(emptyBody.items, []);
    assert.ok(emptyBody.warnings.some((warning) => warning.includes("No input received")));

    const malformed = await fetch(`${url}/handover`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{broken",
    });
    assert.equal(malformed.status, 400);
    assert.deepEqual(await malformed.json(), {
      error: { code: "INVALID_JSON", message: "Request body must contain valid JSON" },
    });

    const invalid = await fetch(`${url}/handover`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...requestBody, morningDate: "2026-02-30" }),
    });
    assert.equal(invalid.status, 400);
    const invalidBody = await invalid.json() as { error: { code: string; message: string } };
    assert.equal(invalidBody.error.code, "INVALID_REQUEST");
    assert.ok(!JSON.stringify(invalidBody).includes("stack"));
  });
  assert.ok(logs.some((record) => record.failureReason === "INVALID_JSON"));
  assert.ok(logs.some((record) => record.failureReason === "INVALID_REQUEST"));
});

test("generation failures return 500, never empty success, and logs omit errors/source data", async () => {
  const logs: DiagnosticRecord[] = [];
  const app = createApp({
    log: (record) => logs.push(record),
    generate: () => { throw new Error("secret stack and full source text must not leak"); },
  });
  await withServer(app, async (url) => {
    const response = await fetch(`${url}/handover`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(requestBody),
    });
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), {
      error: { code: "HANDOVER_GENERATION_FAILED", message: "Unable to generate handover" },
    });
  });
  assert.ok(logs.some((record) => record.failureReason === "HANDOVER_GENERATION_FAILED" && record.stage === "generation"));
  assert.ok(!JSON.stringify(logs).includes("secret stack"));
  assert.ok(!JSON.stringify(logs).includes(requestBody.events[0]!.description));
});
