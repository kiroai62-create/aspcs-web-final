import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { IS_PROD } from "../config";

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

const body = (message: string, extra: Record<string, unknown> = {}) => ({
  data: null,
  message,
  success: false,
  timestamp: new Date().toISOString(),
  ...extra,
});

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json(body(`Route not found: ${req.method} ${req.originalUrl}`));
}

// Express recognises error middleware by its 4-argument signature.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    const errors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join(".") || "_";
      (errors[key] ||= []).push(issue.message);
    }
    const first = err.issues[0];
    const label = first?.path.join(".");
    return res
      .status(400)
      .json(body(first ? `${label ? label + ": " : ""}${first.message}` : "Validation failed", { errors }));
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json(body(err.message, err.errors ? { errors: err.errors } : {}));
  }

  const e = err as { code?: string; message?: string; type?: string; status?: number };

  // Multer limits / malformed JSON bodies
  if (e?.code === "LIMIT_FILE_SIZE") return res.status(413).json(body("File is too large"));
  if (e?.type === "entity.parse.failed") return res.status(400).json(body("Malformed JSON body"));
  if (e?.type === "entity.too.large") return res.status(413).json(body("Request body is too large"));
  if (typeof e?.code === "string" && e.code.startsWith("SQLITE_CONSTRAINT_UNIQUE")) {
    return res.status(409).json(body("A record with the same unique value already exists"));
  }

  console.error("[error]", err);
  return res.status(500).json(body(IS_PROD ? "Internal server error" : e?.message || "Internal server error"));
}

/** Wraps an async route handler so thrown/rejected errors reach errorHandler. */
export function asyncHandler<T extends (...args: any[]) => any>(fn: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
