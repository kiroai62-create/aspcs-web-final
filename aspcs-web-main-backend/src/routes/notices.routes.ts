import { Router } from "express";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { STAFF, guard } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { bool, cleanText, emptyToNull, notFound, nowIso, pageParams, sortClause } from "../utils/http";

interface Row {
  id: string; title: string; description: string | null; category: string; pdf_url: string | null;
  image_url: string | null; important: number; published: number; published_at: string | null;
  expires_at: string | null; created_at: string; updated_at: string;
}

const map = (r: Row) => ({
  id: r.id, title: r.title, description: r.description ?? undefined, category: r.category,
  pdfUrl: r.pdf_url ?? undefined, imageUrl: r.image_url ?? undefined,
  important: !!r.important, published: !!r.published,
  publishedAt: r.published_at ?? r.created_at, expiresAt: r.expires_at ?? undefined,
  createdAt: r.created_at, updatedAt: r.updated_at,
});

const CATEGORIES = ["GENERAL", "ACADEMIC", "EXAMINATION", "ADMISSION", "EVENT", "HOLIDAY", "CIRCULAR"] as const;

const schema = z.object({
  title: z.string().trim().min(1, "Title is required").max(250),
  description: z.string().max(10000).optional().nullable(),
  category: z.enum(CATEGORIES).default("GENERAL"),
  pdfUrl: z.string().max(1000).optional().nullable(),
  imageUrl: z.string().max(1000).optional().nullable(),
  important: z.boolean().default(false),
  published: z.boolean().default(false),
  expiresAt: z.string().optional().nullable(),
});

const get = (id: string) => db.prepare("SELECT * FROM notices WHERE id = ?").get(id) as Row | undefined;
const ACTIVE = "published = 1 AND (expires_at IS NULL OR expires_at >= date('now'))";

const router = Router();

// ─── Public ────────────────────────────────────────────────────────────────
router.get("/public", asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 20, 100);
  const params: unknown[] = [];
  let where = ACTIVE;
  if (req.query.category && req.query.category !== "ALL") { where += " AND category = ?"; params.push(String(req.query.category)); }
  const { n } = db.prepare(`SELECT COUNT(*) n FROM notices WHERE ${where}`).get(...params) as { n: number };
  const rows = db.prepare(
    `SELECT * FROM notices WHERE ${where} ORDER BY important DESC, COALESCE(published_at, created_at) DESC LIMIT ? OFFSET ?`
  ).all(...params, size, offset) as Row[];
  return sendOk(res, paginate(rows.map(map), n, page, size));
}));

router.get("/public/latest", asyncHandler(async (_req, res) => {
  const rows = db.prepare(
    `SELECT * FROM notices WHERE ${ACTIVE} ORDER BY COALESCE(published_at, created_at) DESC LIMIT 10`
  ).all() as Row[];
  return sendOk(res, rows.map(map));
}));

// ─── Admin ─────────────────────────────────────────────────────────────────
router.get("/", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 20);
  const order = sortClause(req.query.sort, { createdAt: "created_at", title: "title" }, "created_at DESC");
  const where: string[] = []; const params: unknown[] = [];
  if (req.query.search) { where.push("title LIKE ?"); params.push(`%${req.query.search}%`); }
  if (req.query.category && req.query.category !== "ALL") { where.push("category = ?"); params.push(String(req.query.category)); }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { n } = db.prepare(`SELECT COUNT(*) n FROM notices ${w}`).get(...params) as { n: number };
  const rows = db.prepare(`SELECT * FROM notices ${w} ORDER BY ${order} LIMIT ? OFFSET ?`).all(...params, size, offset) as Row[];
  return sendOk(res, paginate(rows.map(map), n, page, size));
}));

router.get("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const row = get(req.params.id) ?? notFound("Notice");
  return sendOk(res, map(row));
}));

router.post("/", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const b = schema.parse(req.body);
  const id = uuid(); const now = nowIso();
  db.prepare(
    `INSERT INTO notices (id, title, description, category, pdf_url, image_url, important, published, published_at, expires_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, cleanText(b.title), cleanText(b.description), b.category, emptyToNull(b.pdfUrl), emptyToNull(b.imageUrl),
    bool(b.important), bool(b.published), b.published ? now : null, emptyToNull(b.expiresAt), now, now);
  return sendCreated(res, map(get(id)!), "Notice created");
}));

router.put("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const ex = get(req.params.id) ?? notFound("Notice");
  const b = schema.parse(req.body);
  const publishedAt = b.published ? ex.published_at ?? nowIso() : ex.published_at;
  db.prepare(
    `UPDATE notices SET title = ?, description = ?, category = ?, pdf_url = ?, image_url = ?, important = ?, published = ?,
     published_at = ?, expires_at = ?, updated_at = ? WHERE id = ?`
  ).run(cleanText(b.title), cleanText(b.description), b.category, emptyToNull(b.pdfUrl), emptyToNull(b.imageUrl),
    bool(b.important), bool(b.published), publishedAt, emptyToNull(b.expiresAt), nowIso(), ex.id);
  return sendOk(res, map(get(ex.id)!), "Notice updated");
}));

router.patch("/:id/publish", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const ex = get(req.params.id) ?? notFound("Notice");
  const next = typeof req.body?.published === "boolean" ? req.body.published : !ex.published;
  db.prepare("UPDATE notices SET published = ?, published_at = COALESCE(published_at, ?), updated_at = ? WHERE id = ?")
    .run(bool(next), next ? nowIso() : null, nowIso(), ex.id);
  return sendOk(res, map(get(ex.id)!), next ? "Notice published" : "Notice unpublished");
}));

router.delete("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  get(req.params.id) ?? notFound("Notice");
  db.prepare("DELETE FROM notices WHERE id = ?").run(req.params.id);
  return sendOk(res, null, "Notice deleted");
}));

export default router;
