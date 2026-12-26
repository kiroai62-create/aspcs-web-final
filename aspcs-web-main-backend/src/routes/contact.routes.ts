import { Router } from "express";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { STAFF, guard } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { cleanText, notFound, nowIso, pageParams } from "../utils/http";
import { publicFormLimiter } from "../middleware/rateLimit";

interface Row { id: string; name: string; email: string; phone: string | null; subject: string; message: string; status: string; created_at: string; }
const map = (r: Row) => ({ id: r.id, name: r.name, email: r.email, phone: r.phone ?? undefined, subject: r.subject,
  message: r.message, status: r.status, createdAt: r.created_at });

const router = Router();

router.post("/", publicFormLimiter, asyncHandler(async (req, res) => {
  const b = z.object({
    name: z.string().trim().min(2, "Name is required").max(120),
    email: z.string().trim().toLowerCase().email("Valid email required"),
    phone: z.string().max(20).optional().nullable(),
    subject: z.string().trim().min(2, "Subject is required").max(200),
    message: z.string().trim().min(10, "Message must be at least 10 characters").max(5000),
  }).parse(req.body);
  const id = uuid();
  db.prepare("INSERT INTO contact_messages (id, name, email, phone, subject, message, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'NEW', ?)")
    .run(id, cleanText(b.name), b.email, cleanText(b.phone), cleanText(b.subject), cleanText(b.message), nowIso());
  return sendCreated(res, { id }, "Message received");
}));

router.get("/", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 50);
  const params: unknown[] = []; let w = "";
  if (req.query.status && req.query.status !== "ALL") { w = "WHERE status = ?"; params.push(String(req.query.status)); }
  const { n } = db.prepare(`SELECT COUNT(*) n FROM contact_messages ${w}`).get(...params) as { n: number };
  const rows = db.prepare(`SELECT * FROM contact_messages ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, size, offset) as Row[];
  return sendOk(res, paginate(rows.map(map), n, page, size));
}));
router.patch("/:id/status", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const status = z.enum(["NEW", "READ", "REPLIED", "ARCHIVED"]).parse(req.body?.status);
  const r = db.prepare("UPDATE contact_messages SET status = ? WHERE id = ?").run(status, req.params.id);
  if (!r.changes) notFound("Message");
  return sendOk(res, null, "Status updated");
}));
router.delete("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const r = db.prepare("DELETE FROM contact_messages WHERE id = ?").run(req.params.id);
  if (!r.changes) notFound("Message");
  return sendOk(res, null, "Message deleted");
}));

export default router;
