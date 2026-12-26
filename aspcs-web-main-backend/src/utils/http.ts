import { Request } from "express";
import sanitizeHtml from "sanitize-html";
import { ApiError } from "../middleware/errorHandler";

export function pageParams(req: Request, defaultSize = 20, maxSize = 200) {
  const page = Math.max(0, parseInt(String(req.query.page ?? "0"), 10) || 0);
  const size = Math.min(maxSize, Math.max(1, parseInt(String(req.query.size ?? defaultSize), 10) || defaultSize));
  return { page, size, offset: page * size };
}

/** Maps "field,dir" to a whitelisted SQL ORDER BY clause. */
export function sortClause(sort: unknown, allowed: Record<string, string>, fallback: string): string {
  if (typeof sort === "string") {
    const [field, dir] = sort.split(",");
    const col = allowed[field];
    if (col) return `${col} ${dir?.toLowerCase() === "asc" ? "ASC" : "DESC"}`;
  }
  return fallback;
}

export const nowIso = () => new Date().toISOString();
export const bool = (v: unknown) => (v ? 1 : 0);
export const emptyToNull = (v: unknown) => (v === undefined || v === null || v === "" ? null : v);
export const str = (v: unknown) => (typeof v === "string" ? v : undefined);

export function parseJson<T>(json: string | null | undefined, fallback: T): T {
  if (!json) return fallback;
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
}

export function notFound(what: string): never {
  throw new ApiError(404, `${what} not found`);
}

/** Rich text from the admin editor: keep formatting, strip scripts/handlers. */
export function cleanHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      "img", "h1", "h2", "h3", "h4", "h5", "h6", "figure", "figcaption", "iframe", "u", "s", "span", "mark",
    ]),
    allowedAttributes: {
      "*": ["class", "style"],
      a: ["href", "name", "target", "rel"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      iframe: ["src", "width", "height", "allow", "allowfullscreen", "frameborder"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https", "data"] },
    allowedIframeHostnames: ["www.youtube.com", "youtube.com", "player.vimeo.com", "www.google.com"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }),
    },
  });
}

/** Plain-text fields: drop any markup entirely. */
export function cleanText(v: string | null | undefined): string | null {
  if (v === undefined || v === null) return null;
  // React escapes text on render, so store plain characters, not HTML entities.
  return sanitizeHtml(v, { allowedTags: [], allowedAttributes: {} })
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .trim();
}
