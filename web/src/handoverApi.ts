import type { HandoverResponse } from "./types";

export type HotelRequestInput = Record<string, unknown> & {
  id: string;
  name: string;
  timezone: string;
};

export type EventRequestInput = Record<string, unknown> & {
  id: string;
  timestamp: string;
  type: string;
  description: string;
  status: string;
};

export type HandoverRequestInput = {
  hotel: HotelRequestInput;
  events: EventRequestInput[];
  proseText: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isHandoverResponse(value: unknown): value is HandoverResponse {
  const sources = isRecord(value) ? value.sources : undefined;
  if (
    !isRecord(value) ||
    typeof value.morningDate !== "string" ||
    !Array.isArray(value.items) ||
    !isRecord(sources) ||
    !Array.isArray(value.warnings) ||
    !value.warnings.every((warning) => typeof warning === "string")
  ) {
    return false;
  }

  const validItems = value.items.every((item) => {
    if (
      !isRecord(item) ||
      typeof item.text !== "string" ||
      !["act", "pending", "fyi"].includes(String(item.priority)) ||
      ![
        "still_open",
        "newly_resolved",
        "new_tonight",
        "resolved_earlier",
      ].includes(String(item.state)) ||
      !Array.isArray(item.refs) ||
      !item.refs.every((ref) => typeof ref === "string")
    ) {
      return false;
    }

    return item.refs.every((ref) => {
      const source = sources[ref];
      return isRecord(source) && typeof source.text === "string";
    });
  });

  return (
    validItems &&
    Object.values(sources).every(
      (source) => isRecord(source) && typeof source.text === "string",
    )
  );
}

function errorCode(payload: unknown): string {
  if (isRecord(payload) && isRecord(payload.error)) {
    const code = payload.error.code;
    if (typeof code === "string") return code;
  }
  return "HANDOVER_REQUEST_FAILED";
}

export function createHandoverRequester(
  input: HandoverRequestInput,
  fetcher: typeof fetch = fetch,
) {
  return async (morningDate: string): Promise<HandoverResponse> => {
    const response = await fetcher("/handover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, morningDate }),
    });

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new Error("INVALID_HANDOVER_RESPONSE");
    }

    if (!response.ok) {
      throw new Error(errorCode(payload));
    }

    if (!isHandoverResponse(payload)) {
      throw new Error("INVALID_HANDOVER_RESPONSE");
    }

    return payload;
  };
}
