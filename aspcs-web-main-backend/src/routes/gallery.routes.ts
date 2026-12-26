import { Router } from "express";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { STAFF, guard } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { bool, cleanText, emptyToNull, notFound, nowIso, pageParams } from "../utils/http";

interface AlbumRow {
  id: string; title: string; description: string | null; category: string; cover_image_url: string | null;
  published: number; event_date: string | null; created_at: string; updated_at: string; image_count?: number; first_image?: string | null;
}
interface ImageRow { id: string; album_id: string; url: string; caption: string | null; display_order: number; created_at: string; }

const mapAlbum = (r: AlbumRow) => ({
  id: r.id, title: r.title, description: r.description ?? undefined, category: r.category,
  coverImageUrl: r.cover_image_url || r.first_image || undefined, published: !!r.published,
  eventDate: r.event_date ?? undefined, imageCount: r.image_count ?? 0, createdAt: r.created_at, updatedAt: r.updated_at,
});
const mapImage = (r: ImageRow) => ({
  id: r.id, albumId: r.album_id, url: r.url, thumbnailUrl: r.url, caption: r.caption ?? undefined,
  alt: r.caption ?? "", displayOrder: r.display_order,
});

const SELECT_ALBUM = `SELECT a.*, (SELECT COUNT(*) FROM gallery_images i WHERE i.album_id = a.id) AS image_count,
  (SELECT url FROM gallery_images i WHERE i.album_id = a.id ORDER BY display_order, created_at LIMIT 1) AS first_image
  FROM gallery_albums a`;

const CATEGORIES = ["EVENTS", "SPORTS", "CULTURAL", "ACADEMIC", "INFRASTRUCTURE", "OTHER"] as const;
const schema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  description: z.string().max(5000).optional().nullable(),
  category: z.enum(CATEGORIES).default("EVENTS"),
  coverImageUrl: z.string().max(1000).optional().nullable(),
  published: z.boolean().default(false),
  eventDate: z.string().optional().nullable(),
});

const getAlbum = (id: string) => db.prepare(`${SELECT_ALBUM} WHERE a.id = ?`).get(id) as AlbumRow | undefined;
const imagesOf = (albumId: string) =>
  (db.prepare("SELECT * FROM gallery_images WHERE album_id = ? ORDER BY display_order, created_at").all(albumId) as ImageRow[]).map(mapImage);

const router = Router();

// ─── Public ────────────────────────────────────────────────────────────────
router.get("/public", asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 12, 100);
  const params: unknown[] = []; let where = "a.published = 1";
  if (req.query.category && req.query.category !== "ALL") { where += " AND a.category = ?"; params.push(String(req.query.category)); }
  const { n } = db.prepare(`SELECT COUNT(*) n FROM gallery_albums a WHERE ${where}`).get(...params) as { n: number };
  const rows = db.prepare(`${SELECT_ALBUM} WHERE ${where} ORDER BY COALESCE(a.event_date, a.created_at) DESC LIMIT ? OFFSET ?`)
    .all(...params, size, offset) as AlbumRow[];
  return sendOk(res, paginate(rows.map(mapAlbum), n, page, size));
}));
router.get("/public/:albumId/images", asyncHandler(async (req, res) => {
  const a = getAlbum(req.params.albumId);
  if (!a || !a.published) notFound("Album");
  return sendOk(res, imagesOf(a.id));
}));

// ─── Admin ─────────────────────────────────────────────────────────────────
router.get("/", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 50);
  const { n } = db.prepare("SELECT COUNT(*) n FROM gallery_albums").get() as { n: number };
  const rows = db.prepare(`${SELECT_ALBUM} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`).all(size, offset) as AlbumRow[];
  return sendOk(res, paginate(rows.map(mapAlbum), n, page, size));
}));
router.post("/", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const b = schema.parse(req.body); const id = uuid(); const now = nowIso();
  db.prepare(`INSERT INTO gallery_albums (id, title, description, category, cover_image_url, published, event_date, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, cleanText(b.title), cleanText(b.description), b.category, emptyToNull(b.coverImageUrl), bool(b.published), emptyToNull(b.eventDate), now, now);
  return sendCreated(res, mapAlbum(getAlbum(id)!), "Album created");
}));
router.put("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const ex = getAlbum(req.params.id) ?? notFound("Album"); const b = schema.parse(req.body);
  db.prepare(`UPDATE gallery_albums SET title = ?, description = ?, category = ?, cover_image_url = ?, published = ?, event_date = ?, updated_at = ? WHERE id = ?`)
    .run(cleanText(b.title), cleanText(b.description), b.category, emptyToNull(b.coverImageUrl), bool(b.published), emptyToNull(b.eventDate), nowIso(), ex.id);
  return sendOk(res, mapAlbum(getAlbum(ex.id)!), "Album updated");
}));
router.patch("/:id/publish", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const ex = getAlbum(req.params.id) ?? notFound("Album");
  db.prepare("UPDATE gallery_albums SET published = ?, updated_at = ? WHERE id = ?").run(ex.published ? 0 : 1, nowIso(), ex.id);
  return sendOk(res, mapAlbum(getAlbum(ex.id)!));
}));
router.delete("/images/:imageId", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const r = db.prepare("DELETE FROM gallery_images WHERE id = ?").run(req.params.imageId);
  if (!r.changes) notFound("Image");
  return sendOk(res, null, "Image deleted");
}));
router.delete("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  getAlbum(req.params.id) ?? notFound("Album");
  db.prepare("DELETE FROM gallery_albums WHERE id = ?").run(req.params.id);
  return sendOk(res, null, "Album deleted");
}));
router.get("/:id/images", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const a = getAlbum(req.params.id) ?? notFound("Album");
  return sendOk(res, imagesOf(a.id));
}));
router.post("/:id/images", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const a = getAlbum(req.params.id) ?? notFound("Album");
  const b = z.object({ url: z.string().min(1).max(1000), caption: z.string().max(300).optional().nullable() }).parse(req.body);
  const { m } = db.prepare("SELECT COALESCE(MAX(display_order), -1) m FROM gallery_images WHERE album_id = ?").get(a.id) as { m: number };
  const id = uuid();
  db.prepare("INSERT INTO gallery_images (id, album_id, url, caption, display_order, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(id, a.id, b.url, cleanText(b.caption), m + 1, nowIso());
  return sendCreated(res, mapImage(db.prepare("SELECT * FROM gallery_images WHERE id = ?").get(id) as ImageRow), "Image added");
}));

export default router;
