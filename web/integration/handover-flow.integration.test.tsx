import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { App } from "../src/App";
import type { HandoverRequestInput } from "../src/handoverApi";
import eventData from "../../data/events.json";
import nightLog from "../../data/night-logs.md?raw";

afterEach(cleanup);

const requestInput: HandoverRequestInput = {
  hotel: { id: "lumen-sg", name: "Lumen Boutique Hotel", timezone: "+08:00" },
  events: [
    {
      id: "frontend-integration-event",
      timestamp: "2026-05-29T01:15:00+08:00",
      type: "maintenance",
      description: "Air conditioning unit in room 301 stopped working.",
      status: "open",
      room: "301",
    },
  ],
  proseText: "",
};

describe("frontend-to-API handover integration", () => {
  let server: Server;
  let fetchThroughApi: typeof fetch;

  beforeAll(async () => {
    server = createApp({ log: () => undefined }).listen(0, "127.0.0.1");
    await new Promise<void>((resolve, reject) => {
      server.once("listening", resolve);
      server.once("error", reject);
    });

    const address = server.address() as AddressInfo;
    const origin = `http://127.0.0.1:${address.port}`;
    fetchThroughApi = (input, init) =>
      fetch(new URL(String(input), origin), init);
  });

  afterAll(async () => {
    if (server?.listening) {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
  });

  it("submits all required data with the selected morning and renders API evidence", async () => {
    const user = userEvent.setup();
    render(<App requestInput={requestInput} fetcher={fetchThroughApi} />);

    fireEvent.change(screen.getByLabelText("Morning date"), {
      target: { value: "2026-05-29" },
    });
    await user.click(screen.getByRole("button", { name: "Generate handover" }));

    expect(
      await screen.findByText(
        "Air conditioning unit in room 301 stopped working.",
        { selector: "p" },
      ),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Inspect source evidence (1)" }),
    );
    expect(screen.getByText("frontend-integration-event")).toBeInTheDocument();
    expect(
      screen.getByText("Air conditioning unit in room 301 stopped working.", {
        selector: "pre",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("2026-05-29", { selector: "time" })).toBeInTheDocument();
  });

  it("loads the supplied sample unchanged and submits both supported mornings", async () => {
    const user = userEvent.setup();
    const submittedBodies: unknown[] = [];
    const sampleFetch: typeof fetch = (input, init) => {
      if (typeof init?.body === "string") {
        submittedBodies.push(JSON.parse(init.body) as unknown);
      }
      return fetchThroughApi(input, init);
    };
    render(<App fetcher={sampleFetch} />);

    await user.click(screen.getByRole("button", { name: "Generate handover" }));
    expect(await screen.findByText("2026-05-30", { selector: "time" })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Morning date"), {
      target: { value: "2026-05-29" },
    });
    await user.click(screen.getByRole("button", { name: "Generate handover" }));
    expect(await screen.findByText("2026-05-29", { selector: "time" })).toBeInTheDocument();

    expect(submittedBodies).toHaveLength(2);
    for (const [index, morningDate] of ["2026-05-30", "2026-05-29"].entries()) {
      const requestBody = submittedBodies[index] as {
        hotel: Record<string, unknown>;
        events: unknown[];
        proseText: string;
        morningDate: string;
      };
      expect(requestBody.hotel).toEqual(eventData.hotel);
      expect(requestBody.hotel).not.toHaveProperty("note");
      expect(requestBody.events).toEqual(eventData.events);
      expect(requestBody.proseText).toBe(nightLog);
      expect(requestBody.morningDate).toBe(morningDate);
    }
  });
});
