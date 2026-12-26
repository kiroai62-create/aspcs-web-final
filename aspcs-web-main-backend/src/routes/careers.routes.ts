import { Router } from "express";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { STAFF, guard } from "../middleware/auth";
import { ApiError, asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { bool, cleanText, emptyToNull, notFound, nowIso, pageParams } from "../utils/http";
import { publicFormLimiter } from "../middleware/rateLimit";

interface JobRow {
  id: string; title: string; department: string; type: string; description: string; requirements: string | null;
  experience: string | null; qualification: string | null; salary: string | null; last_date: string | null;
  vacancies: number; active: number; created_at: string; updated_at: string;
}
interface AppRow {
  id: string; job_id: string; job_title?: string; name: string; email: string; phone: string | null;
  qualification: string | null; experience: string | null; cover_letter: string | null; resume_url: string | null;
  status: string; applied_at: string;
}

const mapJob = (r: JobRow) => ({
  id: r.id, title: r.title, department: r.department, type: r.type, description: r.description,
  requirements: r.requirements ?? undefined, experience: r.experience ?? undefined, qualification: r.qualification ?? undefined,
  salary: r.salary ?? undefined, lastDate: r.last_date ?? undefined, vacancies: r.vacancies, active: !!r.active,
  createdAt: r.created_at, updatedAt: r.updated_at,
});
const mapApp = (r: AppRow) => ({
  id: r.id, jobId: r.job_id, jobTitle: r.job_title, name: r.name, email: r.email, phone: r.phone ?? undefined,
  qualification: r.qualification ?? undefined, experience: r.experience ?? undefined,
  coverLetter: r.cover_letter ?? undefined, resumeUrl: r.resume_url ?? undefined, status: r.status, appliedAt: r.applied_at,
});

const TYPES = ["FULL_TIME", "PART_TIME", "CONTRACT"] as const;
const APP_STATUS = ["PENDING", "REVIEWED", "SHORTLISTED", "INTERVIEW", "HIRED", "REJECTED"] as const;

const jobSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  department: z.string().trim().min(1, "Department is required").max(120),
  type: z.enum(TYPES).default("FULL_TIME"),
  description: z.string().trim().min(1, "Description is required").max(10000),
  requirements: z.string().max(10000).optional().nullable(),
  experience: z.string().max(200).optional().nullable(),
  qualification: z.string().max(300).optional().nullable(),
  salary: z.string().max(100).optional().nullable(),
  lastDate: z.string().optional().nullable(),
  vacancies: z.coerce.number().int().min(1).max(999).default(1),
  active: z.boolean().default(true),
});

const OPEN = "active = 1 AND (last_date IS NULL OR last_date = '' OR last_date >= date('now'))";
const getJob = (id: string) => db.prepare("SELECT * FROM jobs WHERE id = ?").get(id) as JobRow | undefined;
const jobValues = (b: z.infer<typeof jobSchema>) => [
  cleanText(b.title), cleanText(b.department), b.type, cleanText(b.description), cleanText(b.requirements),
  cleanText(b.experience), cleanText(b.qualification), cleanText(b.salary), emptyToNull(b.lastDate), b.vacancies, bool(b.active),
];

const router = Router();

// ─── Public ────────────────────────────────────────────────────────────────
router.get("/jobs", asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 10, 100);
  const { n } = db.prepare(`SELECT COUNT(*) n FROM jobs WHERE ${OPEN}`).get() as { n: number };
  const rows = db.prepare(`SELECT * FROM jobs WHERE ${OPEN} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(size, offset) as JobRow[];
  return sendOk(res, paginate(rows.map(mapJob), n, page, size));
}));
router.get("/jobs/:id", asyncHandler(async (req, res) => {
  const row = db.prepare(`SELECT * FROM jobs WHERE id = ? AND ${OPEN}`).get(req.params.id) as JobRow | undefined;
  return sendOk(res, mapJob(row ?? notFound("Job listing")));
}));
router.post("/jobs/:id/apply", publicFormLimiter, asyncHandler(async (req, res) => {
  const job = db.prepare(`SELECT * FROM jobs WHERE id = ? AND ${OPEN}`).get(req.params.id) as JobRow | undefined;
  if (!job) throw new ApiError(404, "This position is no longer accepting applications");
  const b = z.object({
    name: z.string().trim().min(2, "Name is required").max(120),
    email: z.string().trim().toLowerCase().email("Valid email required"),
    phone: z.string().trim().min(10, "Valid phone number required").max(20),
    qualification: z.string().max(300).optional().nullable(),
    experience: z.string().max(200).optional().nullable(),
    coverLetter: z.string().max(5000).optional().nullable(),
    resumeUrl: z.string().max(1000).optional().nullable(),
  }).parse(req.body);
  const dupe = db.prepare("SELECT id FROM job_applications WHERE job_id = ? AND email = ?").get(job.id, b.email);
  if (dupe) throw new ApiError(409, "You have already applied for this position");
  const id = uuid();
  db.prepare(`INSERT INTO job_applications (id, job_id, name, email, phone, qualification, experience, cover_letter, resume_url, status, applied_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)`)
    .run(id, job.id, cleanText(b.name), b.email, cleanText(b.phone), cleanText(b.qualification), cleanText(b.experience),
      cleanText(b.coverLetter), emptyToNull(b.resumeUrl), nowIso());
  return sendCreated(res, { id }, "Application submitted");
}));

// ─── Admin ─────────────────────────────────────────────────────────────────
router.get("/admin/jobs", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 50);
  const { n } = db.prepare("SELECT COUNT(*) n FROM jobs").get() as { n: number };
  const rows = db.prepare("SELECT * FROM jobs ORDER BY created_at DESC LIMIT ? OFFSET ?").all(size, offset) as JobRow[];
  return sendOk(res, paginate(rows.map(mapJob), n, page, size));
}));
router.post("/admin/jobs", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const v = jobValues(jobSchema.parse(req.body)); const id = uuid(); const now = nowIso();
  db.prepare(`INSERT INTO jobs (id, title, department, type, description, requirements, experience, qualification, salary, last_date, vacancies, active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(id, ...v, now, now);
  return sendCreated(res, mapJob(getJob(id)!), "Job created");
}));
router.put("/admin/jobs/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const ex = getJob(req.params.id) ?? notFound("Job");
  const v = jobValues(jobSchema.parse(req.body));
  db.prepare(`UPDATE jobs SET title = ?, department = ?, type = ?, description = ?, requirements = ?, experience = ?, qualification = ?,
    salary = ?, last_date = ?, vacancies = ?, active = ?, updated_at = ? WHERE id = ?`).run(...v, nowIso(), ex.id);
  return sendOk(res, mapJob(getJob(ex.id)!), "Job updated");
}));
router.patch("/admin/jobs/:id/toggle", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const ex = getJob(req.params.id) ?? notFound("Job");
  db.prepare("UPDATE jobs SET active = ?, updated_at = ? WHERE id = ?").run(ex.active ? 0 : 1, nowIso(), ex.id);
  return sendOk(res, mapJob(getJob(ex.id)!));
}));
router.delete("/admin/jobs/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  getJob(req.params.id) ?? notFound("Job");
  db.prepare("DELETE FROM jobs WHERE id = ?").run(req.params.id);
  return sendOk(res, null, "Job deleted");
}));
router.get("/admin/applications", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 50);
  const params: unknown[] = []; let where = "";
  if (req.query.jobId) { where = "WHERE a.job_id = ?"; params.push(String(req.query.jobId)); }
  const { n } = db.prepare(`SELECT COUNT(*) n FROM job_applications a ${where}`).get(...params) as { n: number };
  const rows = db.prepare(`SELECT a.*, j.title AS job_title FROM job_applications a JOIN jobs j ON j.id = a.job_id ${where}
    ORDER BY a.applied_at DESC LIMIT ? OFFSET ?`).all(...params, size, offset) as AppRow[];
  return sendOk(res, paginate(rows.map(mapApp), n, page, size));
}));
router.patch("/admin/applications/:id/status", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const status = z.enum(APP_STATUS).parse(req.query.status ?? req.body?.status);
  const r = db.prepare("UPDATE job_applications SET status = ? WHERE id = ?").run(status, req.params.id);
  if (!r.changes) notFound("Application");
  return sendOk(res, null, "Status updated");
}));
router.delete("/admin/applications/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const r = db.prepare("DELETE FROM job_applications WHERE id = ?").run(req.params.id);
  if (!r.changes) notFound("Application");
  return sendOk(res, null, "Application deleted");
}));

export default router;
