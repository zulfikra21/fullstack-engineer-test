import { describe, expect, it, vi } from "vitest";
import {
  createHandoverRequester,
  type HandoverRequestInput,
} from "./handoverApi";

const requestInput: HandoverRequestInput = {
  hotel: {
    id: "lumen-sg",
    name: "Lumen Boutique Hotel",
    timezone: "+08:00",
    rooms: 42,
  },
  events: [
    {
      id: "evt-1",
      timestamp: "2026-05-30T02:10:00+08:00",
      type: "maintenance",
      description: "Aircon service arranged for room 301.",
      status: "open",
      room: "301",
      metadata: { origin: "desk" },
    },
  ],
  proseText: "The night team left a note.",
};

describe("createHandoverRequester", () => {
  it("posts the complete request contract with the selected morning", async () => {
    const result = {
      morningDate: "2026-05-30",
      items: [
        {
          text: "Aircon service arranged for room 301.",
          priority: "pending",
          state: "new_tonight",
          refs: ["evt-1"],
        },
      ],
      sources: { "evt-1": { text: "Aircon service arranged for room 301." } },
      warnings: ["Review status with engineering."],
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(result), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const request = createHandoverRequester(requestInput, fetcher);

    await expect(request("2026-05-30")).resolves.toEqual(result);

    expect(fetcher).toHaveBeenCalledWith("/handover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...requestInput, morningDate: "2026-05-30" }),
    });
  });

  it("parses the documented error code without exposing an error message", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: "INVALID_REQUEST",
            message: "private source details must not reach UI",
          },
        }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      ),
    );
    const request = createHandoverRequester(requestInput, fetcher);

    const requestResult = request("2026-05-30");
    await expect(requestResult).rejects.toThrow("INVALID_REQUEST");
    await expect(requestResult).rejects.not.toThrow("private source details");
  });

  it("rejects a successful response with unresolved refs", async () => {
    const fetcher = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          morningDate: "2026-05-30",
          items: [
            {
              text: "Item",
              priority: "fyi",
              state: "new_tonight",
              refs: ["missing-source"],
            },
          ],
          sources: {},
          warnings: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );
    const request = createHandoverRequester(requestInput, fetcher);

    await expect(request("2026-05-30")).rejects.toThrow(
      "INVALID_HANDOVER_RESPONSE",
    );
  });
});
