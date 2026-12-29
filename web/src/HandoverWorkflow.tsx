import { useState } from "react";
import { HandoverScreen } from "./HandoverScreen";
import type { HandoverResponse } from "./types";

export type HandoverRequester = (
  morningDate: string,
) => Promise<HandoverResponse>;

type HandoverWorkflowProps = {
  requestHandover?: HandoverRequester;
};

const SAFE_ERROR_MESSAGE =
  "Unable to generate the handover. Check the connection and retry.";

export function HandoverWorkflow({
  requestHandover,
}: HandoverWorkflowProps) {
  const [morningDate, setMorningDate] = useState("2026-05-30");
  const [requestState, setRequestState] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [response, setResponse] = useState<HandoverResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const submitRequest = async () => {
    if (!requestHandover) return;

    setRequestState("loading");
    setResponse(null);
    setErrorMessage(null);

    try {
      const result = await requestHandover(morningDate);
      setResponse(result);
      setRequestState("success");
    } catch {
      setResponse(null);
      setErrorMessage(SAFE_ERROR_MESSAGE);
      setRequestState("error");
    }
  };

  const handleMorningDateChange = (date: string) => {
    setMorningDate(date);
    setResponse(null);
    setErrorMessage(null);
    setRequestState("idle");
  };

  return (
    <HandoverScreen
      errorMessage={errorMessage}
      isRequestAvailable={Boolean(requestHandover)}
      morningDate={morningDate}
      onMorningDateChange={handleMorningDateChange}
      onRetry={submitRequest}
      onSubmit={submitRequest}
      requestState={requestState}
      response={response}
    />
  );
}
