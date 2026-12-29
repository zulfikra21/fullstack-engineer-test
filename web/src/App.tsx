import { useMemo } from "react";
import { HandoverWorkflow } from "./HandoverWorkflow";
import { createHandoverRequester, type HandoverRequestInput } from "./handoverApi";
import { assessmentSampleInput } from "./sampleData";

type AppProps = {
  requestInput?: HandoverRequestInput;
  fetcher?: typeof fetch;
};

export function App({
  requestInput = assessmentSampleInput,
  fetcher = fetch,
}: AppProps) {
  const requestHandover = useMemo(
    () =>
      requestInput ? createHandoverRequester(requestInput, fetcher) : undefined,
    [requestInput, fetcher],
  );

  return <HandoverWorkflow requestHandover={requestHandover} />;
}
