import eventData from "../../data/events.json";
import nightLog from "../../data/night-logs.md?raw";
import type { HandoverRequestInput } from "./handoverApi";

export const assessmentSampleInput: HandoverRequestInput = {
  hotel: eventData.hotel,
  events: eventData.events,
  proseText: nightLog,
};
