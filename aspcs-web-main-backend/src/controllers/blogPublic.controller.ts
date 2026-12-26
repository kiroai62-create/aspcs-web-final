import { Request, Response } from "express";
import db from "../db";
import { mapBlogRow, BlogRow } from "../db/blogMapper";
import { ApiError, asyncHandler } from "../middleware/errorHandler";
import { paginate, sendOk } from "../utils/response";

function paginationParams(req: Request) {
  const page = Math.max(0, parseInt(String(req.query.page ?? "0"), 10) || 0);
  const size = Math.min(50, Math.max(1, parseInt(String(req.query.size ?? "12"), 10) || 12));
  return { page, size };
}

export const listPublishedBlogs = asyncHandler(async (req: Request, res: Response) => {
  const { page, size } = paginationParams(req);
  const where = ["status = 'PUBLISHED'"];
  const params: unknown[] = [];
  if (req.query.category && req.query.category !== "ALL") {
    where.push("category = ?");
    params.push(String(req.query.category));
  }
  const q = String(req.query.q ?? req.query.search ?? "").trim();
  if (q) {
    where.push("(title LIKE ? OR excerpt LIKE ? OR tags LIKE ?)");
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  if (req.query.exclude) {
    where.push("slug != ?");
    params.push(String(req.query.exclude));
  }
  const w = where.join(" AND ");

  const totalElements = (
    db.prepare(`SELECT COUNT(*) as count FROM blog_posts WHERE ${w}`).get(...params) as { count: number }
  ).count;

  const rows = db
    .prepare(`SELECT * FROM blog_posts WHERE ${w} ORDER BY published_at DESC LIMIT ? OFFSET ?`)
    .all(...params, size, page * size) as BlogRow[];

  return sendOk(res, paginate(rows.map(mapBlogRow), totalElements, page, size));
});

/** Category counts for the public filter chips. */
export const getBlogCategoryCounts = asyncHandler(async (_req: Request, res: Response) => {
  const rows = db
    .prepare("SELECT category, COUNT(*) as count FROM blog_posts WHERE status = 'PUBLISHED' GROUP BY category")
    .all() as { category: string; count: number }[];
  return sendOk(res, rows);
});

export const getFeaturedBlogs = asyncHandler(async (_req: Request, res: Response) => {
  const rows = db
    .prepare(
      "SELECT * FROM blog_posts WHERE status = 'PUBLISHED' AND featured = 1 ORDER BY published_at DESC"
    )
    .all() as BlogRow[];
  return sendOk(res, rows.map(mapBlogRow));
});

export const getLatestBlogs = asyncHandler(async (req: Request, res: Response) => {
  const limit = Math.min(50, Math.max(1, parseInt(String(req.query.limit ?? "5"), 10) || 5));
  const rows = db
    .prepare("SELECT * FROM blog_posts WHERE status = 'PUBLISHED' ORDER BY published_at DESC LIMIT ?")
    .all(limit) as BlogRow[];
  return sendOk(res, rows.map(mapBlogRow));
});

export const getBlogBySlugPublic = asyncHandler(async (req: Request, res: Response) => {
  const row = db
    .prepare("SELECT * FROM blog_posts WHERE slug = ? AND status = 'PUBLISHED'")
    .get(req.params.slug) as BlogRow | undefined;
  if (!row) throw new ApiError(404, "Blog post not found");
  return sendOk(res, mapBlogRow(row));
});

/** Increments the view counter for a published post. Called by the
 *  frontend fire-and-forget right after it loads a post by slug. */
export const incrementBlogView = asyncHandler(async (req: Request, res: Response) => {
  const row = db
    .prepare("SELECT id, views FROM blog_posts WHERE slug = ? AND status = 'PUBLISHED'")
    .get(req.params.slug) as { id: string; views: number } | undefined;
  if (!row) throw new ApiError(404, "Blog post not found");

  db.prepare("UPDATE blog_posts SET views = views + 1 WHERE id = ?").run(row.id);
  return sendOk(res, { views: row.views + 1 }, "View recorded");
});

export const getBlogsByCategoryPublic = asyncHandler(async (req: Request, res: Response) => {
  const { page, size } = paginationParams(req);
  const category = req.params.category;

  const totalElements = (
    db
      .prepare("SELECT COUNT(*) as count FROM blog_posts WHERE status = 'PUBLISHED' AND category = ?")
      .get(category) as { count: number }
  ).count;

  const rows = db
    .prepare(
      "SELECT * FROM blog_posts WHERE status = 'PUBLISHED' AND category = ? ORDER BY published_at DESC LIMIT ? OFFSET ?"
    )
    .all(category, size, page * size) as BlogRow[];

  return sendOk(res, paginate(rows.map(mapBlogRow), totalElements, page, size));
});

export const searchBlogsPublic = asyncHandler(async (req: Request, res: Response) => {
  const { page, size } = paginationParams(req);
  const q = String(req.query.q ?? "").trim();
  const like = `%${q}%`;

  const totalElements = (
    db
      .prepare(
        `SELECT COUNT(*) as count FROM blog_posts
         WHERE status = 'PUBLISHED' AND (title LIKE ? OR excerpt LIKE ? OR content LIKE ?)`
      )
      .get(like, like, like) as { count: number }
  ).count;

  const rows = db
    .prepare(
      `SELECT * FROM blog_posts
       WHERE status = 'PUBLISHED' AND (title LIKE ? OR excerpt LIKE ? OR content LIKE ?)
       ORDER BY published_at DESC LIMIT ? OFFSET ?`
    )
    .all(like, like, like, size, page * size) as BlogRow[];

  return sendOk(res, paginate(rows.map(mapBlogRow), totalElements, page, size));
});
