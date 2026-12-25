import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string[]>;

  constructor(status: number, message: string, errors?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    data: null,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    success: false,
    timestamp: new Date().toISOString(),
  });
}

// Express recognizes this as an error-handling middleware purely by its
// four-argument signature — keep all four parameters even though `next`
// is unused, or Express will treat it as a normal route handler.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (err instanceof ZodError) {
    const errors: Record<string, string[]> = {};
    for (const issue of err.issues) {
      const key = issue.path.join(".") || "_";
      errors[key] = errors[key] || [];
      errors[key].push(issue.message);
    }
    return res.status(400).json({
      data: null,
      message: "Validation failed",
      success: false,
      timestamp: new Date().toISOString(),
      errors,
    });
  }

  if (err instanceof ApiError) {
    return res.status(err.status).json({
      data: null,
      message: err.message,
      success: false,
      timestamp: new Date().toISOString(),
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  console.error("[error]", err);
  const message = err instanceof Error ? err.message : "Internal server error";
  return res.status(500).json({
    data: null,
    message,
    success: false,
    timestamp: new Date().toISOString(),
  });
}

/** Wraps an async route handler so thrown/rejected errors reach errorHandler. */
export function asyncHandler<T extends (...args: any[]) => Promise<any>>(fn: T) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
