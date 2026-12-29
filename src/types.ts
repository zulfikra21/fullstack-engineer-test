export interface HotelInput extends Record<string, unknown> {
  id: string;
  name: string;
  timezone: string;
}

export interface EventInput extends Record<string, unknown> {
  id: string;
  timestamp: string;
  type: string;
  description: string;
  status: string;
  room?: string | null;
  guest?: string | null;
}

export interface HandoverRequest {
  hotel: HotelInput;
  events: EventInput[];
  proseText: string;
  morningDate: string;
}

export type HandoverPriority = "act" | "pending" | "fyi";
export type HandoverState =
  | "still_open"
  | "newly_resolved"
  | "new_tonight"
  | "resolved_earlier";

export interface HandoverItem {
  text: string;
  priority: HandoverPriority;
  state: HandoverState;
  refs: string[];
}

export interface HandoverResponse {
  morningDate: string;
  items: HandoverItem[];
  sources: Record<string, { text: string }>;
  warnings: string[];
}
