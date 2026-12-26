import { Router } from "express";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { STAFF, guard } from "../middleware/auth";
import { ApiError, asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { bool, cleanText, emptyToNull, notFound, nowIso, pageParams, sortClause } from "../utils/http";

interface Row {
  id: string; title: string; description: string | null; start_date: string; end_date: string | null;
  venue: string | null; image_url: string | null; highlight: number; category: string; created_at: string; updated_at: string;
}

const map = (r: Row) => ({
  id: r.id, title: r.title, description: r.description ?? undefined, startDate: r.start_date,
  endDate: r.end_date ?? undefined, venue: r.venue ?? undefined, imageUrl: r.image_url ?? undefined,
  highlight: !!r.highlight, isHighlight: !!r.highlight, category: r.category,
  createdAt: r.created_at, updatedAt: r.updated_at,
});

const CATEGORIES = ["ACADEMIC", "SPORTS", "CULTURAL", "RELIGIOUS", "EXAM", "HOLIDAY", "OTHER"] as const;
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}/, "Use a valid date");

const schema = z.object({
  title: z.string().trim().min(1, "Title is required").max(250),
  description: z.string().max(10000).optional().nullable(),
  startDate: date,
  endDate: z.union([date, z.literal("")]).optional().nullable(),
  venue: z.string().max(250).optional().nullable(),
  imageUrl: z.string().max(1000).optional().nullable(),
  category: z.enum(CATEGORIES).default("ACADEMIC"),
  isHighlight: z.boolean().optional(),
  highlight: z.boolean().optional(),
});

const get = (id: string) => db.prepare("SELECT * FROM events WHERE id = ?").get(id) as Row | undefined;

function values(b: z.infer<typeof schema>) {
  const start = b.startDate.slice(0, 10);
  const end = b.endDate ? b.endDate.slice(0, 10) : null;
  if (end && end < start) throw new ApiError(400, "End date cannot be before the start date");
  return [cleanText(b.title), cleanText(b.description), start, end, cleanText(b.venue), emptyToNull(b.imageUrl),
    bool(b.isHighlight ?? b.highlight ?? false), b.category];
}

const router = Router();

router.get("/public", asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 20, 100);
  const { n } = db.prepare("SELECT COUNT(*) n FROM events").get() as { n: number };
  const rows = db.prepare("SELECT * FROM events ORDER BY start_date DESC LIMIT ? OFFSET ?").all(size, offset) as Row[];
  return sendOk(res, paginate(rows.map(map), n, page, size));
}));
router.get("/public/highlights", asyncHandler(async (_req, res) => {
  const rows = db.prepare("SELECT * FROM events WHERE highlight = 1 ORDER BY start_date DESC LIMIT 12").all() as Row[];
  return sendOk(res, rows.map(map));
}));
router.get("/public/upcoming", asyncHandler(async (_req, res) => {
  const rows = db.prepare(
    "SELECT * FROM events WHERE COALESCE(end_date, start_date) >= date('now') ORDER BY start_date ASC LIMIT 12"
  ).all() as Row[];
  return sendOk(res, rows.map(map));
}));

router.get("/", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 20);
  const order = sortClause(req.query.sort, { startDate: "start_date", createdAt: "created_at", title: "title" }, "start_date DESC");
  const { n } = db.prepare("SELECT COUNT(*) n FROM events").get() as { n: number };
  const rows = db.prepare(`SELECT * FROM events ORDER BY ${order} LIMIT ? OFFSET ?`).all(size, offset) as Row[];
  return sendOk(res, paginate(rows.map(map), n, page, size));
}));
router.get("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => sendOk(res, map(get(req.params.id) ?? notFound("Event")))));

router.post("/", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const v = values(schema.parse(req.body));
  const id = uuid(); const now = nowIso();
  db.prepare(
    `INSERT INTO events (id, title, description, start_date, end_date, venue, image_url, highlight, category, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(id, ...v, now, now);
  return sendCreated(res, map(get(id)!), "Event created");
}));
router.put("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const ex = get(req.params.id) ?? notFound("Event");
  const v = values(schema.parse(req.body));
  db.prepare(
    `UPDATE events SET title = ?, description = ?, start_date = ?, end_date = ?, venue = ?, image_url = ?, highlight = ?,
     category = ?, updated_at = ? WHERE id = ?`
  ).run(...v, nowIso(), ex.id);
  return sendOk(res, map(get(ex.id)!), "Event updated");
}));
router.delete("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  get(req.params.id) ?? notFound("Event");
  db.prepare("DELETE FROM events WHERE id = ?").run(req.params.id);
  return sendOk(res, null, "Event deleted");
}));

export default router;
