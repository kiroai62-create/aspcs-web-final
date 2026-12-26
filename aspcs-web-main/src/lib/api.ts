// ─── Central authenticated API client (admin panel) ──────────────────────────
import { API_BASE } from "@/lib/config";
import { useAuthStore } from "@/store/authStore";

export class ApiRequestError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function tokens() {
  const s = useAuthStore.getState();
  return { access: s.accessToken, refresh: s.refreshToken };
}

// One refresh at a time, shared by every request that hit a 401 concurrently.
let refreshing: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  const { refresh } = tokens();
  if (!refresh) return false;
  refreshing ??= (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken: refresh }),
      });
      if (!res.ok) return false;
      const json = await res.json();
      const t = json?.data?.tokens;
      if (!t?.accessToken) return false;
      useAuthStore.getState().setTokens(t.accessToken, t.refreshToken);
      if (json.data.user) useAuthStore.getState().setUser(json.data.user);
      return true;
    } catch {
      return false;
    } finally {
      setTimeout(() => { refreshing = null; }, 0);
    }
  })();
  return refreshing;
}

function sessionExpired() {
  useAuthStore.getState().logout();
  if (typeof window !== "undefined" && !window.location.pathname.startsWith("/admin/login")) {
    const next = encodeURIComponent(window.location.pathname);
    window.location.href = `/admin/login?expired=1&next=${next}`;
  }
}

async function errorFrom(res: Response): Promise<ApiRequestError> {
  const text = await res.text().catch(() => "");
  let message = "";
  try { message = JSON.parse(text)?.message ?? ""; } catch { /* not JSON */ }
  if (!message) {
    message =
      res.status === 413 ? "File is too large" :
      res.status === 429 ? "Too many requests. Please wait a moment." :
      res.status >= 500 ? "Server error. Please try again." :
      `Request failed (HTTP ${res.status})`;
  }
  return new ApiRequestError(res.status, message);
}

async function send(path: string, options: RequestInit, retry = true): Promise<Response> {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData || options.body === undefined ? {} : { "Content-Type": "application/json" }),
    ...((options.headers as Record<string, string>) ?? {}),
  };
  const { access } = tokens();
  if (access) headers.Authorization = `Bearer ${access}`;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new ApiRequestError(0, "Cannot reach the server. Check your internet connection.");
  }

  if (res.status === 401 && retry && !path.startsWith("/auth/login")) {
    if (await refreshAccessToken()) return send(path, options, false);
    sessionExpired();
    throw new ApiRequestError(401, "Your session has expired. Please sign in again.");
  }
  if (!res.ok) throw await errorFrom(res);
  return res;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await send(path, options);
  if (res.status === 204) return undefined as T;
  const ct = res.headers.get("content-type") ?? "";
  return (ct.includes("application/json") ? res.json() : res.text()) as Promise<T>;
}

export const api = {
  get:    <T = unknown>(path: string)                 => request<T>(path),
  post:   <T = unknown>(path: string, body?: unknown) => request<T>(path, { method: "POST",   body: JSON.stringify(body ?? {}) }),
  put:    <T = unknown>(path: string, body?: unknown) => request<T>(path, { method: "PUT",    body: JSON.stringify(body ?? {}) }),
  patch:  <T = unknown>(path: string, body?: unknown) => request<T>(path, { method: "PATCH",  body: JSON.stringify(body ?? {}) }),
  delete: <T = unknown>(path: string)                 => request<T>(path, { method: "DELETE" }),
  upload: <T = unknown>(path: string, formData: FormData) => request<T>(path, { method: "POST", body: formData }),

  /** Downloads a binary response (PDF/XLSX), using the server's filename when provided. */
  downloadFile: async (path: string, fallbackFilename: string): Promise<void> => {
    const res = await send(path, { method: "GET" });
    let filename = fallbackFilename;
    const disposition = res.headers.get("Content-Disposition");
    if (disposition) {
      const rfc5987 = disposition.match(/filename\*=UTF-8''([^;\s]+)/i);
      const basic = disposition.match(/filename="([^"]+)"/i) || disposition.match(/filename=([^;\s]+)/i);
      if (rfc5987?.[1]) filename = decodeURIComponent(rfc5987[1]);
      else if (basic?.[1]) filename = basic[1];
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};

// ─── Response unwrapping ──────────────────────────────────────────────────────
// Accepts: [] | { content: [] } | { data: [] } | { data: { content: [] } }
export function toArray<T>(raw: unknown): T[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as T[];
  const r = raw as Record<string, unknown>;
  if (Array.isArray(r.content)) return r.content as T[];
  if (Array.isArray(r.data)) return r.data as T[];
  if (r.data && typeof r.data === "object") {
    const d = r.data as Record<string, unknown>;
    if (Array.isArray(d.content)) return d.content as T[];
    if (Array.isArray(d.items)) return d.items as T[];
    if (Array.isArray(d.data)) return d.data as T[];
  }
  if (Array.isArray(r.items)) return r.items as T[];
  return [];
}

/** Returns the `data` field of an ApiResponse (or the raw value). */
export function unwrapData<T>(raw: unknown): T | null {
  if (!raw) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r === "object" && "data" in r) return r.data as T;
  return raw as T;
}

/** Total count from a paginated ApiResponse. */
export function totalOf(raw: unknown): number {
  const d = unwrapData<{ totalElements?: number }>(raw);
  return d?.totalElements ?? toArray(raw).length;
}

export const errorMessage = (err: unknown, fallback = "Something went wrong") =>
  err instanceof Error && err.message ? err.message : fallback;

// ─── File uploads (stored by the backend, served from /uploads/*) ─────────────
interface UploadResponse { data: { url: string } }

const MAX_UPLOAD = 10 * 1024 * 1024;

async function uploadFile(file: File, folder: string, path: "/upload" | "/upload/image"): Promise<string> {
  if (file.size > MAX_UPLOAD) throw new Error("File is too large (max 10 MB)");
  const form = new FormData();
  form.append("folder", folder);
  form.append("file", file);
  const res = await api.upload<UploadResponse>(path, form);
  return res.data.url;
}

export const uploadImage = (file: File, folder = "aspcs") => uploadFile(file, folder, "/upload/image");
export const uploadPDF = (file: File, folder = "aspcs/docs") => uploadFile(file, folder, "/upload");
