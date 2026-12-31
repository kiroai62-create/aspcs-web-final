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

/** Backend origin for server-side code. Uses BACKEND_URL, or falls back to
 *  NEXT_PUBLIC_API_BASE_URL (minus /api/v1), read at runtime. */
export function backendOrigin(): string {
  const env = process.env;
  const raw = env["BACKEND_URL"] || env["NEXT_PUBLIC_API_BASE_URL"] || process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:4000";
  let origin = stripSlash(raw.trim()).replace(/\/api\/v1$/, "");
  // Some hosts (e.g. Render "hostport") give "host:port" without a scheme.
  if (!/^https?:\/\//i.test(origin)) origin = `http://${origin}`;
  return origin;
}
export const BACKEND_URL = backendOrigin();

export const API_BASE: string =
  typeof window === "undefined"
    ? `${backendOrigin()}/api/v1`
    : stripSlash(process.env.NEXT_PUBLIC_API_BASE_URL || "/api/v1");

export const SITE_URL = stripSlash(
  process.env["SITE_URL"] ||
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
      : process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000")
);
