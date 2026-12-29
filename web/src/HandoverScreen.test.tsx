import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HandoverScreen } from "./HandoverScreen";
import type { HandoverResponse } from "./types";

const response: HandoverResponse = {
  morningDate: "2026-05-30",
  items: [
    {
      text: "Water is leaking in room 204.",
      priority: "act",
      state: "still_open",
      refs: ["evt-1"],
    },
    {
      text: "Replacement key is pending.",
      priority: "pending",
      state: "new_tonight",
      refs: ["evt-2"],
    },
    {
      text: "Guest thanked the night team.",
      priority: "fyi",
      state: "newly_resolved",
      refs: ["evt-3"],
    },
  ],
  sources: {
    "evt-1": { text: '<img src=x onerror="alert(1)">' },
    "evt-2": { text: "Key order logged at desk." },
    "evt-3": { text: "Guest thanked the night team." },
  },
  warnings: ["Departure date is ambiguous."],
};

afterEach(cleanup);

describe("HandoverScreen", () => {
  it("allows an accessible morning date selection", () => {
    const onMorningDateChange = vi.fn();
    render(
      <HandoverScreen
        morningDate="2026-05-30"
        onMorningDateChange={onMorningDateChange}
        onSubmit={vi.fn()}
        onRetry={vi.fn()}
        isRequestAvailable
        requestState="idle"
        errorMessage={null}
        response={null}
      />,
    );

    const dateInput = screen.getByLabelText("Morning date");
    fireEvent.change(dateInput, { target: { value: "2026-05-29" } });

    expect(onMorningDateChange).toHaveBeenCalledWith("2026-05-29");
    expect(screen.getByText("Handover not requested yet")).toBeInTheDocument();
  });

  it("groups items by action priority, displays states and warnings", () => {
    render(
      <HandoverScreen
        morningDate="2026-05-30"
        onMorningDateChange={vi.fn()}
        onSubmit={vi.fn()}
        onRetry={vi.fn()}
        isRequestAvailable
        requestState="idle"
        errorMessage={null}
        response={response}
      />,
    );

    const actSection = screen.getByRole("region", { name: "Act now" });
    const pendingSection = screen.getByRole("region", { name: "Pending" });
    const fyiSection = screen.getByRole("region", {
      name: "For your information",
    });

    expect(within(actSection).getByText("Water is leaking in room 204.")).toBeInTheDocument();
    expect(within(actSection).getByText("Still open")).toBeInTheDocument();
    expect(within(pendingSection).getByText("Replacement key is pending.")).toBeInTheDocument();
    expect(within(pendingSection).getByText("New tonight")).toBeInTheDocument();
    expect(
      within(fyiSection).getByText("Guest thanked the night team.", {
        selector: "p",
      }),
    ).toBeInTheDocument();
    expect(within(fyiSection).getByText("Newly resolved")).toBeInTheDocument();
    expect(screen.getByText("Departure date is ambiguous.")).toBeInTheDocument();
  });

  it("opens each referenced source with exact literal text and no HTML execution", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <HandoverScreen
        morningDate="2026-05-30"
        onMorningDateChange={vi.fn()}
        onSubmit={vi.fn()}
        onRetry={vi.fn()}
        isRequestAvailable
        requestState="idle"
        errorMessage={null}
        response={response}
      />,
    );

    const actSection = screen.getByRole("region", { name: "Act now" });
    const evidenceControl = within(actSection).getByRole("button", {
      name: "Inspect source evidence (1)",
    });
    evidenceControl.focus();
    await user.keyboard("{Enter}");

    expect(evidenceControl).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("evt-1")).toBeInTheDocument();
    expect(screen.getByText('<img src=x onerror="alert(1)">')).toBeInTheDocument();
    expect(container.querySelector("img, script")).toBeNull();
  });
});
