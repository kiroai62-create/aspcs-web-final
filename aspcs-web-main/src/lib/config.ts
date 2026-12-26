/**
 * Where the backend lives.
 *
 * Browser: calls go to the same origin (`/api/v1/...`). next.config.ts rewrites
 * them to BACKEND_URL, so there is no CORS and the backend address is never
 * baked into the client bundle. Set NEXT_PUBLIC_API_BASE_URL only if you want
 * the browser to call a backend on another domain directly.
 *
 * Server (SSR / metadata): calls BACKEND_URL directly (e.g. Railway private
 * networking: http://backend.railway.internal:8080).
 */
const stripSlash = (s: string) => s.replace(/\/+$/, "");

export const BACKEND_URL = stripSlash(process.env.BACKEND_URL || "http://localhost:4000").replace(/\/api\/v1$/, "");

export const API_BASE: string =
  typeof window === "undefined"
    ? `${BACKEND_URL}/api/v1`
    : stripSlash(process.env.NEXT_PUBLIC_API_BASE_URL || "/api/v1");

export const SITE_URL = stripSlash(
  process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : "http://localhost:3000")
);
