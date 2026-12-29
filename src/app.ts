import express, { type ErrorRequestHandler, type Request, type Response } from "express";
import { indexEvidence } from "./evidence.js";
import { generateHandover } from "./reconcile.js";
import type { HandoverRequest, HandoverResponse } from "./types.js";
import { RequestValidationError, validateHandoverRequest } from "./validation.js";

export interface DiagnosticRecord {
  level: "info" | "error";
  event: "handover_processing" | "handover_completed" | "handover_failed";
  hotelId: string;
  morningDate: string;
  stage: "validation" | "generation";
  failureReason: string;
}

export interface AppDependencies {
  generate?: (request: HandoverRequest) => HandoverResponse;
  log?: (record: DiagnosticRecord) => void;
}

function structuredLog(record: DiagnosticRecord): void {
  const line = JSON.stringify(record);
  if (record.level === "error") console.error(line);
  else console.info(line);
}

function safeContext(body: unknown): Pick<DiagnosticRecord, "hotelId" | "morningDate"> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { hotelId: "unknown", morningDate: "unknown" };
  }
  const record = body as Record<string, unknown>;
  const hotel = record.hotel;
  const hotelId = typeof hotel === "object" && hotel !== null && !Array.isArray(hotel)
    ? (hotel as Record<string, unknown>).id
    : undefined;
  return {
    hotelId: typeof hotelId === "string" && hotelId.length <= 64 ? hotelId : "unknown",
    morningDate: typeof record.morningDate === "string" && record.morningDate.length <= 10
      ? record.morningDate
      : "unknown",
  };
}

function isBodyParserError(error: unknown): boolean {
  return typeof error === "object" && error !== null
    && (error as { type?: unknown }).type === "entity.parse.failed";
}

function requestErrorResponse(error: unknown): { status: number; code: string; message: string; stage: "validation" | "generation" } {
  if (error instanceof RequestValidationError) {
    return { status: 400, code: error.code, message: error.message, stage: "validation" };
  }
  if (isBodyParserError(error)) {
    return { status: 400, code: "INVALID_JSON", message: "Request body must contain valid JSON", stage: "validation" };
  }
  return {
    status: 500,
    code: "HANDOVER_GENERATION_FAILED",
    message: "Unable to generate handover",
    stage: "generation",
  };
}

export function createApp(dependencies: AppDependencies = {}) {
  const app = express();
  const generate = dependencies.generate ?? ((request: HandoverRequest) => generateHandover(request, indexEvidence(request)));
  const log = dependencies.log ?? structuredLog;

  app.use(express.json({ limit: "1mb" }));
  app.post("/handover", (req: Request, res: Response, next) => {
    const context = safeContext(req.body);
    try {
      const request = validateHandoverRequest(req.body);
      log({
        level: "info",
        event: "handover_processing",
        ...context,
        stage: "generation",
        failureReason: "none",
      });
      const result = generate(request);
      log({
        level: "info",
        event: "handover_completed",
        hotelId: request.hotel.id,
        morningDate: request.morningDate,
        stage: "generation",
        failureReason: "none",
      });
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  });

  const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
    const failure = requestErrorResponse(error);
    const context = safeContext(req.body);
    log({
      level: "error",
      event: "handover_failed",
      ...context,
      stage: failure.stage,
      failureReason: failure.code,
    });
    res.status(failure.status).json({
      error: { code: failure.code, message: failure.message },
    });
  };
  app.use(errorHandler);
  return app;
}
