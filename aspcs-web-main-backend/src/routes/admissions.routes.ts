import { Router } from "express";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { STAFF, guard } from "../middleware/auth";
import { asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { cleanText, emptyToNull, notFound, nowIso, pageParams, sortClause } from "../utils/http";
import { publicFormLimiter } from "../middleware/rateLimit";

interface Row {
  id: string; student_name: string; date_of_birth: string | null; grade_applying: string; parent_name: string;
  parent_email: string | null; parent_phone: string; address: string | null; previous_school: string | null;
  message: string | null; status: string; admin_notes: string | null; submitted_at: string; updated_at: string;
}
const map = (r: Row) => ({
  id: r.id, studentName: r.student_name, dateOfBirth: r.date_of_birth ?? undefined, gradeApplying: r.grade_applying,
  parentName: r.parent_name, parentEmail: r.parent_email ?? "", parentPhone: r.parent_phone, address: r.address ?? undefined,
  previousSchool: r.previous_school ?? undefined, message: r.message ?? undefined, status: r.status,
  adminNotes: r.admin_notes ?? undefined, submittedAt: r.submitted_at, updatedAt: r.updated_at,
});

const STATUSES = ["PENDING", "CONTACTED", "SHORTLISTED", "ADMITTED", "REJECTED"] as const;

const inquirySchema = z.object({
  studentName: z.string().trim().min(2, "Student name is required").max(120),
  dateOfBirth: z.string().max(20).optional().nullable(),
  gradeApplying: z.string().trim().min(1, "Class is required").max(40),
  parentName: z.string().trim().min(2, "Parent name is required").max(120),
  parentEmail: z.union([z.string().trim().toLowerCase().email("Valid email required"), z.literal("")]).optional().nullable(),
  parentPhone: z.string().trim().min(10, "Valid phone number required").max(20),
  address: z.string().max(500).optional().nullable(),
  previousSchool: z.string().max(200).optional().nullable(),
  message: z.string().max(3000).optional().nullable(),
});

const get = (id: string) => db.prepare("SELECT * FROM admission_inquiries WHERE id = ?").get(id) as Row | undefined;
const router = Router();

// Public submission (both paths are used by the frontend)
const submit = asyncHandler(async (req, res) => {
  const b = inquirySchema.parse(req.body);
  const id = uuid(); const now = nowIso();
  db.prepare(`INSERT INTO admission_inquiries (id, student_name, date_of_birth, grade_applying, parent_name, parent_email, parent_phone,
    address, previous_school, message, status, submitted_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)`)
    .run(id, cleanText(b.studentName), emptyToNull(b.dateOfBirth), cleanText(b.gradeApplying), cleanText(b.parentName),
      emptyToNull(b.parentEmail), cleanText(b.parentPhone), cleanText(b.address), cleanText(b.previousSchool), cleanText(b.message), now, now);
  return sendCreated(res, { id, referenceNo: `ADM-${id.slice(0, 8).toUpperCase()}` }, "Inquiry submitted");
});
router.post("/inquiries", publicFormLimiter, submit);

router.get("/stats", ...guard(...STAFF), asyncHandler(async (_req, res) => {
  const rows = db.prepare("SELECT status, COUNT(*) n FROM admission_inquiries GROUP BY status").all() as { status: string; n: number }[];
  const stats: Record<string, number> = { total: 0 };
  for (const s of STATUSES) stats[s.toLowerCase()] = 0;
  for (const r of rows) { stats[r.status.toLowerCase()] = r.n; stats.total += r.n; }
  return sendOk(res, stats);
}));

const list = asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 20);
  const order = sortClause(req.query.sort, { submittedAt: "submitted_at", studentName: "student_name" }, "submitted_at DESC");
  const where: string[] = []; const params: unknown[] = [];
  if (req.query.status && req.query.status !== "ALL") { where.push("status = ?"); params.push(String(req.query.status)); }
  if (req.query.search) {
    where.push("(student_name LIKE ? OR parent_name LIKE ? OR parent_phone LIKE ? OR parent_email LIKE ?)");
    const s = `%${req.query.search}%`; params.push(s, s, s, s);
  }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { n } = db.prepare(`SELECT COUNT(*) n FROM admission_inquiries ${w}`).get(...params) as { n: number };
  const rows = db.prepare(`SELECT * FROM admission_inquiries ${w} ORDER BY ${order} LIMIT ? OFFSET ?`).all(...params, size, offset) as Row[];
  return sendOk(res, paginate(rows.map(map), n, page, size));
});
router.get("/", ...guard(...STAFF), list);
router.get("/inquiries", ...guard(...STAFF), list);

const updateStatus = asyncHandler(async (req, res) => {
  const ex = get(req.params.id) ?? notFound("Inquiry");
  const b = z.object({ status: z.enum(STATUSES), adminNotes: z.string().max(3000).optional().nullable() }).parse({
    ...req.body, status: req.body?.status ?? req.query.status,
  });
  db.prepare("UPDATE admission_inquiries SET status = ?, admin_notes = COALESCE(?, admin_notes), updated_at = ? WHERE id = ?")
    .run(b.status, b.adminNotes === undefined ? null : cleanText(b.adminNotes), nowIso(), ex.id);
  return sendOk(res, map(get(ex.id)!), "Status updated");
});
router.patch("/:id/status", ...guard(...STAFF), updateStatus);
router.patch("/inquiries/:id/status", ...guard(...STAFF), updateStatus);

const remove = asyncHandler(async (req, res) => {
  get(req.params.id) ?? notFound("Inquiry");
  db.prepare("DELETE FROM admission_inquiries WHERE id = ?").run(req.params.id);
  return sendOk(res, null, "Inquiry deleted");
});
router.delete("/:id", ...guard(...STAFF), remove);
router.delete("/inquiries/:id", ...guard(...STAFF), remove);

export default router;
