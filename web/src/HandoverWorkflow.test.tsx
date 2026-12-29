import "@testing-library/jest-dom/vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HandoverWorkflow } from "./HandoverWorkflow";
import { createHandoverRequester } from "./handoverApi";
import type { HandoverResponse } from "./types";

afterEach(cleanup);

const successfulResponse: HandoverResponse = {
  morningDate: "2026-05-30",
  items: [
    {
      text: "Follow up the room key.",
      priority: "pending",
      state: "still_open",
      refs: ["evt-1"],
    },
  ],
  sources: { "evt-1": { text: "Key request noted." } },
  warnings: [],
};

describe("HandoverWorkflow request lifecycle", () => {
  it("communicates loading and renders a delayed successful response", async () => {
    const user = userEvent.setup();
    let resolveResponse: ((value: HandoverResponse) => void) | undefined;
    const requestHandover = vi.fn(
      () =>
        new Promise<HandoverResponse>((resolve) => {
          resolveResponse = resolve;
        }),
    );
    render(<HandoverWorkflow requestHandover={requestHandover} />);

    await user.click(screen.getByRole("button", { name: "Generate handover" }));

    expect(requestHandover).toHaveBeenCalledWith("2026-05-30");
    expect(screen.getByRole("status")).toHaveTextContent("Generating handover");
    expect(screen.getByRole("button", { name: "Generating handover…" })).toBeDisabled();

    await act(async () => {
      resolveResponse?.(successfulResponse);
    });

    expect(screen.getByText("Follow up the room key.")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it.each([
    ["validation 4xx", new Error("400 INVALID_REQUEST: sensitive details")],
    ["generation 5xx", new Error("500 HANDOVER_GENERATION_FAILED: stack")],
    ["network failure", new Error("socket failure with internal details")],
  ])("shows a safe retryable error after %s and succeeds on retry", async (_kind, failure) => {
    const user = userEvent.setup();
    const requestHandover = vi
      .fn<() => Promise<HandoverResponse>>()
      .mockRejectedValueOnce(failure)
      .mockResolvedValueOnce(successfulResponse);
    render(<HandoverWorkflow requestHandover={requestHandover} />);

    await user.click(screen.getByRole("button", { name: "Generate handover" }));

    const error = await screen.findByRole("alert");
    expect(error).toHaveTextContent(
      "Unable to generate the handover. Check the connection and retry.",
    );
    expect(error).not.toHaveTextContent(failure.message);
    expect(screen.queryByText("Handover summary")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Retry handover" }));

    expect(requestHandover).toHaveBeenCalledTimes(2);
    expect(requestHandover).toHaveBeenNthCalledWith(1, "2026-05-30");
    expect(requestHandover).toHaveBeenNthCalledWith(2, "2026-05-30");
    expect(await screen.findByText("Follow up the room key.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows a valid empty-feed warning as a success, distinct from failure", async () => {
    const user = userEvent.setup();
    const emptyResponse: HandoverResponse = {
      morningDate: "2026-05-30",
      items: [],
      sources: {},
      warnings: ["No input received; verify the feed."],
    };
    const requestHandover = vi.fn().mockResolvedValue(emptyResponse);
    render(<HandoverWorkflow requestHandover={requestHandover} />);

    await user.click(screen.getByRole("button", { name: "Generate handover" }));

    expect(
      await screen.findByText("No input received; verify the feed."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("Handover summary")).toBeInTheDocument();
  });

  it("connects the date selection through the API client and renders refs and warnings", async () => {
    const user = userEvent.setup();
    const sourceResponse = {
      ...successfulResponse,
      warnings: ["Status needs confirmation."],
    };
    const fetcher = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(sourceResponse), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const requestHandover = createHandoverRequester(
      {
        hotel: { id: "h-1", name: "Hotel", timezone: "+08:00" },
        events: [
          {
            id: "evt-1",
            timestamp: "2026-05-30T01:00:00+08:00",
            type: "note",
            description: "Key request noted.",
            status: "open",
          },
        ],
        proseText: "",
      },
      fetcher,
    );
    render(<HandoverWorkflow requestHandover={requestHandover} />);

    await user.click(screen.getByRole("button", { name: "Generate handover" }));

    expect(await screen.findByText("Follow up the room key.")).toBeInTheDocument();
    expect(screen.getByText("evt-1")).toBeInTheDocument();
    expect(screen.getByText("Key request noted.")).toBeInTheDocument();
    expect(screen.getByText("Status needs confirmation.")).toBeInTheDocument();
    expect(fetcher).toHaveBeenCalledWith(
      "/handover",
      expect.objectContaining({ method: "POST" }),
    );
  });
});
