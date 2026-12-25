import { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../utils/jwt";
import { ApiError } from "./errorHandler";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
    name: string;
  };
}

/** Requires a valid Bearer JWT. Attaches the decoded user to req.user.
 *  Role-based checks are intentionally minimal for now — any valid token
 *  is enough to use the protected blog/admin routes (see README for the
 *  documented simplification); requireRole() below is available for
 *  stricter gating where needed. */
export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new ApiError(401, "Missing or invalid Authorization header"));
  }
  const token = header.slice("Bearer ".length).trim();
  try {
    const payload = verifyAccessToken(token);
    req.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      name: payload.name,
    };
    return next();
  } catch (err) {
    return next(new ApiError(401, "Invalid or expired token"));
  }
}

/** Optional stricter gate: only allow the given roles through.
 *  Not applied anywhere by default yet (kept simple per spec), but ready
 *  to use e.g. requireRole("SUPER_ADMIN", "ADMIN") on user-management routes. */
export function requireRole(...roles: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) return next(new ApiError(401, "Not authenticated"));
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, "Insufficient permissions"));
    }
    return next();
  };
}
