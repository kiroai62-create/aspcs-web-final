import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import db from "../db";
import { mapAdminUser, AdminUserRow } from "../db/blogMapper";
import { ApiError, asyncHandler } from "../middleware/errorHandler";
import { sendOk } from "../utils/response";
import {
  ACCESS_TOKEN_EXPIRES_IN_SECONDS,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from "../utils/jwt";
import { AuthenticatedRequest } from "../middleware/auth";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = loginSchema.parse(req.body);

  const user = db
    .prepare("SELECT * FROM admin_users WHERE email = ? AND is_active = 1")
    .get(email) as AdminUserRow | undefined;

  if (!user) {
    throw new ApiError(401, "Invalid email or password");
  }

  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) {
    throw new ApiError(401, "Invalid email or password");
  }

  db.prepare("UPDATE admin_users SET last_login = ? WHERE id = ?").run(
    new Date().toISOString(),
    user.id
  );

  const payload = { sub: user.id, email: user.email, role: user.role, name: user.name };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  return sendOk(
    res,
    {
      user: mapAdminUser(user),
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: ACCESS_TOKEN_EXPIRES_IN_SECONDS,
      },
    },
    "Login successful"
  );
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  // Stateless JWTs — nothing to invalidate server-side without a token
  // blacklist/store, which is out of scope here. The frontend simply
  // discards the token on its end.
  return sendOk(res, null, "Logged out");
});

export const me = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) throw new ApiError(401, "Not authenticated");
  const user = db.prepare("SELECT * FROM admin_users WHERE id = ?").get(req.user.id) as
    | AdminUserRow
    | undefined;
  if (!user) throw new ApiError(404, "User not found");
  return sendOk(res, mapAdminUser(user), "OK");
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const { refreshToken } = refreshSchema.parse(req.body);
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, "Invalid or expired refresh token");
  }
  const user = db.prepare("SELECT * FROM admin_users WHERE id = ? AND is_active = 1").get(payload.sub) as
    | AdminUserRow
    | undefined;
  if (!user) throw new ApiError(401, "User not found");

  const newPayload = { sub: user.id, email: user.email, role: user.role, name: user.name };
  const accessToken = signAccessToken(newPayload);
  const newRefreshToken = signRefreshToken(newPayload);

  return sendOk(res, {
    user: mapAdminUser(user),
    tokens: {
      accessToken,
      refreshToken: newRefreshToken,
      expiresIn: ACCESS_TOKEN_EXPIRES_IN_SECONDS,
    },
  });
});
