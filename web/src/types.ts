export type Priority = "act" | "pending" | "fyi";
export type RequestState = "idle" | "loading" | "success" | "error";

export type HandoverItem = {
  text: string;
  priority: Priority;
  state: "still_open" | "newly_resolved" | "new_tonight" | "resolved_earlier";
  refs: string[];
};

export type HandoverResponse = {
  morningDate: string;
  items: HandoverItem[];
  sources: Record<string, { text: string }>;
  warnings: string[];
};
