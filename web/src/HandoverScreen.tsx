import { useId, useState, type ChangeEvent } from "react";
import type {
  HandoverItem,
  HandoverResponse,
  Priority,
  RequestState,
} from "./types";

type HandoverScreenProps = {
  morningDate: string;
  onMorningDateChange: (date: string) => void;
  onSubmit: () => void;
  onRetry: () => void;
  isRequestAvailable: boolean;
  requestState: RequestState;
  errorMessage: string | null;
  response: HandoverResponse | null;
};

const prioritySections: Array<{
  priority: Priority;
  title: string;
  description: string;
}> = [
  {
    priority: "act",
    title: "Act now",
    description: "Items needing immediate attention",
  },
  {
    priority: "pending",
    title: "Pending",
    description: "Open items to follow up",
  },
  {
    priority: "fyi",
    title: "For your information",
    description: "Updates that do not need immediate action",
  },
];

const stateLabels: Record<HandoverResponse["items"][number]["state"], string> = {
  still_open: "Still open",
  newly_resolved: "Newly resolved",
  new_tonight: "New tonight",
  resolved_earlier: "Resolved earlier",
};

const priorityStyles: Record<Priority, string> = {
  act: "border-error/30 bg-error/5",
  pending: "border-warning/40 bg-warning/5",
  fyi: "border-base-300 bg-base-100",
};

export function HandoverScreen({
  morningDate,
  onMorningDateChange,
  onSubmit,
  onRetry,
  isRequestAvailable,
  requestState,
  errorMessage,
  response,
}: HandoverScreenProps) {
  const handleDateChange = (event: ChangeEvent<HTMLInputElement>) => {
    onMorningDateChange(event.currentTarget.value);
  };

  return (
    <main className="min-h-screen bg-base-200 px-4 py-8 text-base-content sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-primary">
            Vouch · Front desk
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Night-shift handover
          </h1>
          <p className="mt-2 max-w-2xl text-base-content/70">
            Start the morning with a clear, evidence-led view of what needs
            attention.
          </p>
        </header>

        <section
          aria-labelledby="morning-selection-title"
          className="card mb-8 border border-base-300 bg-base-100 shadow-sm"
        >
          <form
            className="card-body gap-4 sm:flex-row sm:items-end sm:justify-between"
            onSubmit={(event) => {
              event.preventDefault();
              onSubmit();
            }}
          >
            <div>
              <h2 id="morning-selection-title" className="card-title">
                Handover morning
              </h2>
              <p className="mt-1 text-sm text-base-content/70">
                The selected date is the morning when the overnight shift ends.
              </p>
            </div>
            <label className="form-control w-full sm:max-w-xs">
              <span className="label-text mb-2 font-semibold">Morning date</span>
              <input
                aria-label="Morning date"
                className="input input-bordered w-full"
                max="9999-12-31"
                min="0001-01-01"
                onChange={handleDateChange}
                required
                type="date"
                value={morningDate}
                disabled={requestState === "loading"}
              />
            </label>
            <button
              className="btn btn-primary w-full sm:w-auto"
              disabled={!isRequestAvailable || requestState === "loading"}
              type="submit"
            >
              {requestState === "loading"
                ? "Generating handover…"
                : "Generate handover"}
            </button>
          </form>
        </section>

        {requestState === "loading" ? (
          <div
            aria-busy="true"
            aria-live="polite"
            className="alert mb-6"
            role="status"
          >
            <span className="loading loading-spinner loading-sm" aria-hidden="true" />
            <span>Generating handover…</span>
          </div>
        ) : requestState === "error" ? (
          <div className="alert alert-error mb-6" role="alert">
            <div className="flex w-full flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
              <p>{errorMessage ?? "Unable to generate the handover."}</p>
              <button className="btn btn-sm" onClick={onRetry} type="button">
                Retry handover
              </button>
            </div>
          </div>
        ) : response ? (
          <HandoverResults response={response} />
        ) : (
          <section
            aria-live="polite"
            className="rounded-box border border-dashed border-base-300 bg-base-100/70 p-8 text-center"
          >
            <h2 className="text-lg font-semibold">Handover not requested yet</h2>
            <p className="mt-2 text-sm text-base-content/70">
              Choose a morning to review its overnight handover.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}

function HandoverResults({ response }: { response: HandoverResponse }) {
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold">Handover summary</h2>
          <p className="mt-1 text-sm text-base-content/70">
            Morning of <time dateTime={response.morningDate}>{response.morningDate}</time>
          </p>
        </div>
        <p className="text-sm text-base-content/70">
          {response.items.length} {response.items.length === 1 ? "item" : "items"}
        </p>
      </div>

      {response.warnings.length > 0 && (
        <section
          aria-labelledby="warnings-title"
          className="alert alert-warning mb-6 items-start"
          role="status"
        >
          <div>
            <h3 id="warnings-title" className="font-bold">
              Please review these warnings
            </h3>
            <ul className="mt-1 list-inside list-disc">
              {response.warnings.map((warning, index) => (
                <li key={`${warning}-${index}`}>{warning}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <div className="space-y-8">
        {prioritySections.map((section) => {
          const items = response.items.filter(
            (item) => item.priority === section.priority,
          );

          return (
            <section
              aria-labelledby={`priority-${section.priority}`}
              className="space-y-3"
              key={section.priority}
            >
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <h3
                    className="text-xl font-bold"
                    id={`priority-${section.priority}`}
                  >
                    {section.title}
                  </h3>
                  <p className="text-sm text-base-content/70">
                    {section.description}
                  </p>
                </div>
                <span className="badge badge-ghost" aria-label={`${items.length} items`}>
                  {items.length}
                </span>
              </div>
              {items.length ? (
                <ul className="space-y-3">
                  {items.map((item, index) => (
                    <HandoverItemCard
                      item={item}
                      key={`${item.refs.join("-")}-${index}`}
                      response={response}
                      priority={section.priority}
                    />
                  ))}
                </ul>
              ) : (
                <p className="rounded-box border border-dashed border-base-300 px-5 py-4 text-sm text-base-content/60">
                  No items in this section.
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function HandoverItemCard({
  item,
  priority,
  response,
}: {
  item: HandoverItem;
  priority: Priority;
  response: HandoverResponse;
}) {
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const sourcePanelId = useId();

  return (
    <li className={`card border shadow-sm ${priorityStyles[priority]}`}>
      <div className="card-body gap-3 p-5 sm:flex-row sm:items-start sm:justify-between">
        <p className="leading-relaxed">{item.text}</p>
        <span className="badge badge-outline shrink-0">
          {stateLabels[item.state]}
        </span>
      </div>
      <div className="mx-5 mb-5 rounded-box border border-base-300 bg-base-100/70">
        <button
          aria-controls={sourcePanelId}
          aria-expanded={sourcesOpen}
          className="w-full cursor-pointer rounded-box px-4 py-3 text-left text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          onClick={() => setSourcesOpen((open) => !open)}
          type="button"
        >
          Inspect source evidence ({item.refs.length})
        </button>
        <ul
          className="space-y-4 border-t border-base-300 px-4 py-4"
          hidden={!sourcesOpen}
          id={sourcePanelId}
        >
          {item.refs.map((ref) => {
            const source = response.sources[ref];

            return (
              <li className="min-w-0" key={ref}>
                <h4 className="font-mono text-xs font-bold text-base-content/70">
                  {ref}
                </h4>
                {source ? (
                  <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-sm leading-relaxed">
                    {source.text}
                  </pre>
                ) : (
                  <p className="mt-2 text-sm text-error">
                    Source unavailable in this response.
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </li>
  );
}
