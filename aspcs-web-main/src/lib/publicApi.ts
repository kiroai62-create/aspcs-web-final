// ─── Public API (no authentication) ───────────────────────────────────────────
import { API_BASE } from "@/lib/config";

async function get<T>(path: string, revalidate = 60): Promise<T> {
  const init: RequestInit & { next?: { revalidate: number } } =
    typeof window === "undefined" ? { next: { revalidate } } : { cache: "no-store" };
  const res = await fetch(`${API_BASE}${path}`, init);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

/** POST helper for public forms. Throws with the server's validation message. */
export async function postPublic<T = unknown>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error("Cannot reach the server. Please check your internet connection.");
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message || "Submission failed. Please try again.");
  return (json?.data ?? json) as T;
}

function items<T>(raw: unknown): T[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw as T[];
  const r = raw as Record<string, unknown>;
  if (Array.isArray(r.content)) return r.content as T[];
  if (Array.isArray(r.data)) return r.data as T[];
  if (r.data && typeof r.data === "object") {
    const d = r.data as Record<string, unknown>;
    if (Array.isArray(d.content)) return d.content as T[];
  }
  return [];
}

export interface Page<T> { content: T[]; totalElements: number; totalPages: number; page: number; size: number; last: boolean }

function page<T>(raw: unknown): Page<T> {
  const d = (raw as { data?: Partial<Page<T>> })?.data ?? {};
  const content = items<T>(raw);
  return {
    content, totalElements: d.totalElements ?? content.length, totalPages: d.totalPages ?? 1,
    page: d.page ?? 0, size: d.size ?? content.length, last: d.last ?? true,
  };
}

// ─── Types ────────────────────────────────────────────────────────────────────
export interface Notice {
  id: string; title: string; description?: string; category: string; pdfUrl?: string; imageUrl?: string;
  important: boolean; published: boolean; publishedAt?: string; createdAt: string;
}
export interface Event {
  id: string; title: string; description?: string; startDate: string; endDate?: string; venue?: string;
  imageUrl?: string; highlight: boolean; category: string; createdAt: string;
}
export interface GalleryAlbum {
  id: string; title: string; description?: string; category: string; coverImageUrl?: string;
  eventDate?: string; imageCount?: number; createdAt: string;
}
export interface GalleryImage { id: string; url: string; caption?: string; displayOrder: number }
export interface JobListing {
  id: string; title: string; department: string; type: string; description: string; requirements?: string;
  experience?: string; qualification?: string; salary?: string; lastDate?: string; vacancies: number; active: boolean; createdAt: string;
}
export interface BlogPost {
  id: string; title: string; slug: string; excerpt: string; content: string; htmlContent?: string; category: string;
  author: { id: string; name: string; avatar?: string; role: string }; coverImage?: string; tags: string[]; status: string;
  featured: boolean; views: number; readingTime: number; publishedAt?: string; createdAt: string; updatedAt: string;
  seoTitle?: string; seoDescription?: string; seoKeywords?: string[];
}

const safe = async <T>(fn: () => Promise<T>, fallback: T): Promise<T> => {
  try { return await fn(); } catch { return fallback; }
};

// ─── Notices / Events / Gallery / Careers ─────────────────────────────────────
export const getPublishedNotices = (p = 0, size = 20) =>
  safe(async () => items<Notice>(await get(`/notices/public?page=${p}&size=${size}`)), []);
export const getLatestNotices = () => safe(async () => items<Notice>(await get("/notices/public/latest")), []);

export const getPublicEvents = (p = 0, size = 20) =>
  safe(async () => items<Event>(await get(`/events/public?page=${p}&size=${size}`)), []);
export const getHighlightEvents = () => safe(async () => items<Event>(await get("/events/public/highlights")), []);
export const getUpcomingEvents = () => safe(async () => items<Event>(await get("/events/public/upcoming")), []);

export const getPublicAlbums = (p = 0, size = 12) =>
  safe(async () => items<GalleryAlbum>(await get(`/gallery/public?page=${p}&size=${size}`)), []);
export const getAlbumImages = (albumId: string) =>
  safe(async () => items<GalleryImage>(await get(`/gallery/public/${encodeURIComponent(albumId)}/images`)), []);

export const getActiveJobs = (p = 0, size = 10) =>
  safe(async () => items<JobListing>(await get(`/careers/jobs?page=${p}&size=${size}`)), []);
export const getJobById = (id: string) =>
  safe(async () => ((await get<{ data: JobListing }>(`/careers/jobs/${encodeURIComponent(id)}`)).data ?? null), null);

// ─── Blog ─────────────────────────────────────────────────────────────────────
/** Throws on network/server failure so pages can show an error state with retry. */
export async function fetchBlogPage(opts: { page?: number; size?: number; category?: string; q?: string; exclude?: string } = {}) {
  const qs = new URLSearchParams({ page: String(opts.page ?? 0), size: String(opts.size ?? 9) });
  if (opts.category && opts.category !== "ALL") qs.set("category", opts.category);
  if (opts.q) qs.set("q", opts.q);
  if (opts.exclude) qs.set("exclude", opts.exclude);
  return page<BlogPost>(await get(`/blog/public?${qs}`));
}
export async function fetchFeaturedBlogs() { return items<BlogPost>(await get("/blog/public/featured")); }
export async function fetchBlogCategoryCounts() {
  return items<{ category: string; count: number }>(await get("/blog/public/categories"));
}

/** null = not found; throws on network/server error. */
export async function fetchBlogBySlug(slug: string): Promise<BlogPost | null> {
  const res = await fetch(`${API_BASE}/blog/public/slug/${encodeURIComponent(slug)}`,
    typeof window === "undefined" ? ({ next: { revalidate: 60 } } as RequestInit) : { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return ((await res.json()) as { data: BlogPost }).data;
}

export const getPublishedBlogs = (p = 0, size = 12) => safe(async () => (await fetchBlogPage({ page: p, size })).content, []);
export const getFeaturedBlogs = () => safe(fetchFeaturedBlogs, []);
export const getLatestBlogs = (limit = 5) => safe(async () => items<BlogPost>(await get(`/blog/public/latest?limit=${limit}`)), []);
export const getBlogBySlug = (slug: string) => safe(() => fetchBlogBySlug(slug), null);

export const BLOG_CATEGORY_LABELS: Record<string, string> = {
  SCHOOL_NEWS: "School News", EDUCATION: "Education", ACHIEVEMENTS: "Achievements", TIPS_ADVICE: "Tips & Advice",
  ANNOUNCEMENTS: "Announcements", EVENTS_HIGHLIGHTS: "Event Highlights", ACADEMICS: "Academics", PARENTING: "Parenting",
};
export const blogCategoryLabel = (c: string) => BLOG_CATEGORY_LABELS[c] ?? c.replace(/_/g, " ");
