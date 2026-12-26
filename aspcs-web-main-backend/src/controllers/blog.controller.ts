import { Request, Response } from "express";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { mapBlogRow, BlogRow } from "../db/blogMapper";
import { ApiError, asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { computeReadingTime } from "../utils/readingTime";
import { ensureUniqueSlug, slugify } from "../utils/slug";
import { AuthenticatedRequest } from "../middleware/auth";
import { cleanHtml, cleanText } from "../utils/http";

const CATEGORIES = [
  "SCHOOL_NEWS",
  "EDUCATION",
  "ACHIEVEMENTS",
  "TIPS_ADVICE",
  "ANNOUNCEMENTS",
  "EVENTS_HIGHLIGHTS",
  "ACADEMICS",
  "PARENTING",
] as const;

const STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;

const createBlogSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1).optional(),
  excerpt: z.string().min(1, "Excerpt is required"),
  content: z.string().min(1, "Content is required"),
  category: z.enum(CATEGORIES),
  coverImage: z.string().optional().nullable(),
  tags: z.array(z.string()).optional().default([]),
  status: z.enum(STATUSES).optional().default("DRAFT"),
  featured: z.boolean().optional().default(false),
  seoTitle: z.string().optional().nullable(),
  seoDescription: z.string().optional().nullable(),
  seoKeywords: z.array(z.string()).optional().default([]),
});

const patchBlogSchema = createBlogSchema.partial();

function slugExists(slug: string, excludeId?: string): boolean {
  const row = excludeId
    ? db.prepare("SELECT id FROM blog_posts WHERE slug = ? AND id != ?").get(slug, excludeId)
    : db.prepare("SELECT id FROM blog_posts WHERE slug = ?").get(slug);
  return !!row;
}

function parseSort(sort: unknown): { column: string; direction: "ASC" | "DESC" } {
  const allowed: Record<string, string> = {
    createdAt: "created_at",
    updatedAt: "updated_at",
    publishedAt: "published_at",
    title: "title",
    views: "views",
  };
  if (typeof sort === "string" && sort.includes(",")) {
    const [field, dir] = sort.split(",");
    const column = allowed[field] ?? "created_at";
    const direction = dir?.toLowerCase() === "asc" ? "ASC" : "DESC";
    return { column, direction };
  }
  return { column: "created_at", direction: "DESC" };
}

export const listBlogs = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(0, parseInt(String(req.query.page ?? "0"), 10) || 0);
  const size = Math.min(100, Math.max(1, parseInt(String(req.query.size ?? "20"), 10) || 20));
  const { column, direction } = parseSort(req.query.sort);

  const where: string[] = [];
  const params: Record<string, unknown> = {};

  if (req.query.status && req.query.status !== "ALL") {
    where.push("status = @status");
    params.status = req.query.status;
  }
  if (req.query.category && req.query.category !== "ALL") {
    where.push("category = @category");
    params.category = req.query.category;
  }
  if (req.query.search) {
    where.push("(title LIKE @search OR excerpt LIKE @search)");
    params.search = `%${req.query.search}%`;
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";

  const totalElements = (
    db.prepare(`SELECT COUNT(*) as count FROM blog_posts ${whereClause}`).get(params) as {
      count: number;
    }
  ).count;

  const rows = db
    .prepare(
      `SELECT * FROM blog_posts ${whereClause} ORDER BY ${column} ${direction} LIMIT @limit OFFSET @offset`
    )
    .all({ ...params, limit: size, offset: page * size }) as BlogRow[];

  const content = rows.map(mapBlogRow);
  return sendOk(res, paginate(content, totalElements, page, size));
});

export const getBlog = asyncHandler(async (req: Request, res: Response) => {
  const row = db.prepare("SELECT * FROM blog_posts WHERE id = ?").get(req.params.id) as
    | BlogRow
    | undefined;
  if (!row) throw new ApiError(404, "Blog post not found");
  return sendOk(res, mapBlogRow(row));
});

export const createBlog = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const body = createBlogSchema.parse(req.body);
  const baseSlug = slugify(body.slug || body.title);
  const slug = ensureUniqueSlug(baseSlug, (candidate) => slugExists(candidate));

  const now = new Date().toISOString();
  const id = uuid();
  const readingTime = computeReadingTime(body.content);
  const publishedAt = body.status === "PUBLISHED" ? now : null;

  db.prepare(
    `INSERT INTO blog_posts (
      id, title, slug, excerpt, content, html_content, category, author_id,
      cover_image, tags, status, featured, views, reading_time, published_at,
      created_at, updated_at, seo_title, seo_description, seo_keywords
    ) VALUES (
      @id, @title, @slug, @excerpt, @content, @html_content, @category, @author_id,
      @cover_image, @tags, @status, @featured, 0, @reading_time, @published_at,
      @created_at, @updated_at, @seo_title, @seo_description, @seo_keywords
    )`
  ).run({
    id,
    title: cleanText(body.title),
    slug,
    excerpt: cleanText(body.excerpt),
    content: cleanHtml(body.content),
    html_content: cleanHtml(body.content),
    category: body.category,
    author_id: req.user?.id ?? null,
    cover_image: body.coverImage || null,
    tags: JSON.stringify(body.tags ?? []),
    status: body.status,
    featured: body.featured ? 1 : 0,
    reading_time: readingTime,
    published_at: publishedAt,
    created_at: now,
    updated_at: now,
    seo_title: body.seoTitle || null,
    seo_description: body.seoDescription || null,
    seo_keywords: JSON.stringify(body.seoKeywords ?? []),
  });

  const row = db.prepare("SELECT * FROM blog_posts WHERE id = ?").get(id) as BlogRow;
  return sendCreated(res, mapBlogRow(row));
});

export const updateBlog = asyncHandler(async (req: Request, res: Response) => {
  const existing = db.prepare("SELECT * FROM blog_posts WHERE id = ?").get(req.params.id) as
    | BlogRow
    | undefined;
  if (!existing) throw new ApiError(404, "Blog post not found");

  const body = createBlogSchema.parse(req.body);

  let slug = existing.slug;
  if (body.slug && slugify(body.slug) !== existing.slug) {
    const candidate = slugify(body.slug);
    if (slugExists(candidate, existing.id)) {
      throw new ApiError(409, `Slug "${candidate}" is already in use by another post`);
    }
    slug = candidate;
  }

  const now = new Date().toISOString();
  const readingTime = computeReadingTime(body.content);
  const becomingPublished = body.status === "PUBLISHED" && !existing.published_at;
  const publishedAt = becomingPublished ? now : existing.published_at;

  db.prepare(
    `UPDATE blog_posts SET
      title = @title, slug = @slug, excerpt = @excerpt, content = @content,
      html_content = @html_content, category = @category, cover_image = @cover_image,
      tags = @tags, status = @status, featured = @featured, reading_time = @reading_time,
      published_at = @published_at, updated_at = @updated_at, seo_title = @seo_title,
      seo_description = @seo_description, seo_keywords = @seo_keywords
     WHERE id = @id`
  ).run({
    id: existing.id,
    title: cleanText(body.title),
    slug,
    excerpt: cleanText(body.excerpt),
    content: cleanHtml(body.content),
    html_content: cleanHtml(body.content),
    category: body.category,
    cover_image: body.coverImage || null,
    tags: JSON.stringify(body.tags ?? []),
    status: body.status,
    featured: body.featured ? 1 : 0,
    reading_time: readingTime,
    published_at: publishedAt,
    updated_at: now,
    seo_title: body.seoTitle || null,
    seo_description: body.seoDescription || null,
    seo_keywords: JSON.stringify(body.seoKeywords ?? []),
  });

  const row = db.prepare("SELECT * FROM blog_posts WHERE id = ?").get(existing.id) as BlogRow;
  return sendOk(res, mapBlogRow(row), "Blog post updated");
});

export const patchBlog = asyncHandler(async (req: Request, res: Response) => {
  const existing = db.prepare("SELECT * FROM blog_posts WHERE id = ?").get(req.params.id) as
    | BlogRow
    | undefined;
  if (!existing) throw new ApiError(404, "Blog post not found");

  const body = patchBlogSchema.parse(req.body);

  let slug = existing.slug;
  if (body.slug !== undefined && slugify(body.slug) !== existing.slug) {
    const candidate = slugify(body.slug);
    if (slugExists(candidate, existing.id)) {
      throw new ApiError(409, `Slug "${candidate}" is already in use by another post`);
    }
    slug = candidate;
  }

  const now = new Date().toISOString();
  const nextStatus = body.status ?? existing.status;
  const becomingPublished = nextStatus === "PUBLISHED" && !existing.published_at;
  const publishedAt = becomingPublished ? now : existing.published_at;
  const content = body.content ?? existing.content;
  const readingTime = body.content !== undefined ? computeReadingTime(content) : existing.reading_time;

  db.prepare(
    `UPDATE blog_posts SET
      title = @title, slug = @slug, excerpt = @excerpt, content = @content,
      html_content = @html_content, category = @category, cover_image = @cover_image,
      tags = @tags, status = @status, featured = @featured, reading_time = @reading_time,
      published_at = @published_at, updated_at = @updated_at, seo_title = @seo_title,
      seo_description = @seo_description, seo_keywords = @seo_keywords
     WHERE id = @id`
  ).run({
    id: existing.id,
    title: body.title ?? existing.title,
    slug,
    excerpt: body.excerpt ?? existing.excerpt,
    content: cleanHtml(content),
    html_content: cleanHtml(content),
    category: body.category ?? existing.category,
    cover_image: body.coverImage !== undefined ? body.coverImage || null : existing.cover_image,
    tags: body.tags !== undefined ? JSON.stringify(body.tags) : existing.tags,
    status: nextStatus,
    featured: body.featured !== undefined ? (body.featured ? 1 : 0) : existing.featured,
    reading_time: readingTime,
    published_at: publishedAt,
    updated_at: now,
    seo_title: body.seoTitle !== undefined ? body.seoTitle || null : existing.seo_title,
    seo_description:
      body.seoDescription !== undefined ? body.seoDescription || null : existing.seo_description,
    seo_keywords: body.seoKeywords !== undefined ? JSON.stringify(body.seoKeywords) : existing.seo_keywords,
  });

  const row = db.prepare("SELECT * FROM blog_posts WHERE id = ?").get(existing.id) as BlogRow;
  return sendOk(res, mapBlogRow(row), "Blog post updated");
});

export const deleteBlog = asyncHandler(async (req: Request, res: Response) => {
  const existing = db.prepare("SELECT id FROM blog_posts WHERE id = ?").get(req.params.id);
  if (!existing) throw new ApiError(404, "Blog post not found");
  db.prepare("DELETE FROM blog_posts WHERE id = ?").run(req.params.id);
  return sendOk(res, null, "Blog post deleted");
});
