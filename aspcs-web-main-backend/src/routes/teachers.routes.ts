import { Router } from "express";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { ADMINS, STAFF, guard } from "../middleware/auth";
import { ApiError, asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { bool, cleanText, emptyToNull, notFound, nowIso, pageParams } from "../utils/http";

interface Row {
  id: string; employee_id: string; full_name: string; email: string | null; phone: string; designation: string | null;
  department: string | null; qualification: string | null; joining_date: string | null; active: number; created_at: string; updated_at: string;
}
const map = (r: Row) => ({
  id: r.id, employeeId: r.employee_id, fullName: r.full_name, email: r.email ?? undefined, phone: r.phone,
  designation: r.designation ?? undefined, department: r.department ?? undefined, qualification: r.qualification ?? undefined,
  joiningDate: r.joining_date ?? undefined, active: !!r.active, createdAt: r.created_at,
});
const schema = z.object({
  employeeId: z.string().trim().min(1, "Employee ID is required").max(40),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.union([z.string().trim().toLowerCase().email("Valid email required"), z.literal("")]).optional().nullable(),
  phone: z.string().trim().min(10, "Valid phone number required").max(20),
  designation: z.string().max(40).optional().nullable(),
  department: z.string().max(80).optional().nullable(),
  qualification: z.string().max(200).optional().nullable(),
  joiningDate: z.string().max(20).optional().nullable(),
  active: z.boolean().default(true),
});
const get = (id: string) => db.prepare("SELECT * FROM teachers WHERE id = ?").get(id) as Row | undefined;
const values = (b: z.infer<typeof schema>) => [cleanText(b.employeeId), cleanText(b.fullName), emptyToNull(b.email), cleanText(b.phone),
  emptyToNull(b.designation), emptyToNull(b.department), emptyToNull(cleanText(b.qualification)), emptyToNull(b.joiningDate), bool(b.active)];

const router = Router();

router.get("/stats", ...guard(...STAFF), asyncHandler(async (_req, res) => {
  const r = db.prepare("SELECT COUNT(*) total, COALESCE(SUM(active), 0) active FROM teachers").get() as { total: number; active: number };
  const byDepartment = db.prepare("SELECT department, COUNT(*) count FROM teachers WHERE active = 1 GROUP BY department").all();
  return sendOk(res, { total: r.total, active: r.active, inactive: r.total - r.active, byDepartment });
}));

router.get("/", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 50, 500);
  const where: string[] = []; const params: unknown[] = [];
  if (req.query.search) { const s = `%${req.query.search}%`; where.push("(full_name LIKE ? OR employee_id LIKE ? OR phone LIKE ? OR email LIKE ?)"); params.push(s, s, s, s); }
  if (req.query.department) { where.push("department = ?"); params.push(String(req.query.department)); }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { n } = db.prepare(`SELECT COUNT(*) n FROM teachers ${w}`).get(...params) as { n: number };
  const rows = db.prepare(`SELECT * FROM teachers ${w} ORDER BY active DESC, full_name ASC LIMIT ? OFFSET ?`).all(...params, size, offset) as Row[];
  return sendOk(res, paginate(rows.map(map), n, page, size));
}));
router.get("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => sendOk(res, map(get(req.params.id) ?? notFound("Teacher")))));

router.post("/", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const b = schema.parse(req.body);
  if (db.prepare("SELECT id FROM teachers WHERE employee_id = ?").get(b.employeeId)) throw new ApiError(409, `Employee ID ${b.employeeId} already exists`);
  const id = uuid(); const now = nowIso();
  db.prepare(`INSERT INTO teachers (id, employee_id, full_name, email, phone, designation, department, qualification, joining_date, active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(id, ...values(b), now, now);
  return sendCreated(res, map(get(id)!), "Teacher added");
}));
router.put("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const ex = get(req.params.id) ?? notFound("Teacher");
  const b = schema.parse({ ...map(ex), ...req.body });
  if (db.prepare("SELECT id FROM teachers WHERE employee_id = ? AND id != ?").get(b.employeeId, ex.id)) throw new ApiError(409, `Employee ID ${b.employeeId} already exists`);
  db.prepare(`UPDATE teachers SET employee_id = ?, full_name = ?, email = ?, phone = ?, designation = ?, department = ?, qualification = ?,
    joining_date = ?, active = ?, updated_at = ? WHERE id = ?`).run(...values(b), nowIso(), ex.id);
  return sendOk(res, map(get(ex.id)!), "Teacher updated");
}));
router.delete("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  get(req.params.id) ?? notFound("Teacher");
  db.prepare("UPDATE admin_users SET teacher_id = NULL WHERE teacher_id = ?").run(req.params.id);
  db.prepare("DELETE FROM teachers WHERE id = ?").run(req.params.id);
  return sendOk(res, null, "Teacher deleted");
}));

export default router;

// ─── Class teacher assignments ──────────────────────────────────────────────
interface AssignRow { id: string; teacher_id: string; class_name: string; section: string; academic_year: string; created_at: string;
  full_name: string; employee_id: string; }
const mapAssign = (r: AssignRow) => ({ id: r.id, teacherId: r.teacher_id, teacherName: r.full_name, teacherEmployeeId: r.employee_id,
  className: r.class_name, section: r.section, academicYear: r.academic_year, createdAt: r.created_at });

export const classTeacherRouter = Router();
classTeacherRouter.get("/", ...guard(...STAFF), asyncHandler(async (_req, res) => {
  const rows = db.prepare(`SELECT c.*, t.full_name, t.employee_id FROM class_teachers c JOIN teachers t ON t.id = c.teacher_id
    ORDER BY c.academic_year DESC, c.class_name, c.section`).all() as AssignRow[];
  return sendOk(res, rows.map(mapAssign));
}));
classTeacherRouter.post("/", ...guard(...ADMINS), asyncHandler(async (req, res) => {
  const b = z.object({
    teacherId: z.string().min(1, "Select a teacher"), className: z.string().min(1, "Select a class"),
    section: z.string().min(1, "Select a section"), academicYear: z.string().regex(/^\d{4}-\d{2}$/, "Academic year must look like 2026-27"),
  }).parse(req.body);
  if (!get(b.teacherId)) notFound("Teacher");
  const clash = db.prepare(`SELECT t.full_name FROM class_teachers c JOIN teachers t ON t.id = c.teacher_id
    WHERE c.class_name = ? AND c.section = ? AND c.academic_year = ?`).get(b.className, b.section, b.academicYear) as { full_name: string } | undefined;
  if (clash) throw new ApiError(409, `${b.className} - ${b.section} already has ${clash.full_name} as class teacher for ${b.academicYear}`);
  const id = uuid();
  db.prepare("INSERT INTO class_teachers (id, teacher_id, class_name, section, academic_year, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(id, b.teacherId, b.className, b.section, b.academicYear, nowIso());
  const row = db.prepare(`SELECT c.*, t.full_name, t.employee_id FROM class_teachers c JOIN teachers t ON t.id = c.teacher_id WHERE c.id = ?`).get(id) as AssignRow;
  return sendCreated(res, mapAssign(row), "Class teacher assigned");
}));
classTeacherRouter.delete("/:id", ...guard(...ADMINS), asyncHandler(async (req, res) => {
  const r = db.prepare("DELETE FROM class_teachers WHERE id = ?").run(req.params.id);
  if (!r.changes) notFound("Assignment");
  return sendOk(res, null, "Assignment removed");
}));
