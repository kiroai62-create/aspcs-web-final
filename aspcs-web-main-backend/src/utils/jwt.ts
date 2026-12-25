import jwt, { SignOptions } from "jsonwebtoken";

export interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  name: string;
}

const JWT_SECRET = process.env.JWT_SECRET || "dev_insecure_secret_change_me";
const JWT_REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || "dev_insecure_refresh_secret_change_me";
const JWT_EXPIRY = process.env.JWT_EXPIRY || "15m";
const JWT_REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRY || "7d";

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY } as SignOptions);
}

export function signRefreshToken(payload: JwtPayload): string {
  return jwt.sign(payload, JWT_REFRESH_SECRET, {
    expiresIn: JWT_REFRESH_EXPIRY,
  } as SignOptions);
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_SECRET) as unknown as JwtPayload;
}

export function verifyRefreshToken(token: string): JwtPayload {
  return jwt.verify(token, JWT_REFRESH_SECRET) as unknown as JwtPayload;
}

/** Converts a jsonwebtoken "15m" / "7d" style string into seconds, for the
 *  `expiresIn` field the frontend's AuthTokens type expects as a number. */
export function expiryToSeconds(expiry: string): number {
  const match = /^(\d+)([smhd])$/.exec(expiry.trim());
  if (!match) return 900;
  const value = parseInt(match[1], 10);
  const unit = match[2];
  const multipliers: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
  return value * (multipliers[unit] ?? 1);
}

export const ACCESS_TOKEN_EXPIRES_IN_SECONDS = expiryToSeconds(JWT_EXPIRY);
