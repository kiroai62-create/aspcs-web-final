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

export const ROLES = ["SUPER_ADMIN", "ADMIN", "EDITOR", "TEACHER"] as const;
export type Role = (typeof ROLES)[number];

/** Staff who manage the website and school office data. */
export const STAFF: Role[] = ["SUPER_ADMIN", "ADMIN", "EDITOR"];
/** Account administrators. */
export const ADMINS: Role[] = ["SUPER_ADMIN", "ADMIN"];

/** Requires a valid Bearer JWT and attaches the decoded user to req.user. */
export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new ApiError(401, "Missing or invalid Authorization header"));
  }
  const token = header.slice("Bearer ".length).trim();
  try {
    const payload = verifyAccessToken(token);
    req.user = { id: payload.sub, email: payload.email, role: payload.role, name: payload.name };
    return next();
  } catch {
    return next(new ApiError(401, "Invalid or expired token"));
  }
}

/** Only allow the given roles through. Use after requireAuth. */
export function requireRole(...roles: string[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new ApiError(401, "Not authenticated"));
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, "You do not have permission to perform this action"));
    }
    return next();
  };
}

/** Auth + role check in one middleware array. */
export const guard = (...roles: string[]) => [requireAuth, requireRole(...roles)];
