import { Router } from "express";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { STAFF, guard } from "../middleware/auth";
import { ApiError, asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { cleanText, emptyToNull, notFound, nowIso, pageParams } from "../utils/http";
import { publicFormLimiter, publicLookupLimiter } from "../middleware/rateLimit";

interface Row {
  id: string; admission_no: string; student_name: string; class_studying: string | null; date_of_birth: string | null;
  reason: string | null; applicant_name: string; applicant_phone: string; applicant_email: string | null; status: string;
  tc_number: string | null; issue_date: string | null; admin_remarks: string | null; requested_at: string; updated_at: string;
}
const map = (r: Row) => ({
  id: r.id, admissionNo: r.admission_no, studentName: r.student_name, classStudying: r.class_studying ?? undefined,
  dateOfBirth: r.date_of_birth ?? undefined, reason: r.reason ?? undefined, applicantName: r.applicant_name,
  applicantPhone: r.applicant_phone, applicantEmail: r.applicant_email ?? undefined, status: r.status,
  tcNumber: r.tc_number ?? undefined, issueDate: r.issue_date ?? undefined, adminRemarks: r.admin_remarks ?? undefined,
  requestedAt: r.requested_at, updatedAt: r.updated_at,
});
const STATUSES = ["PENDING", "APPROVED", "REJECTED", "ISSUED"] as const;
const get = (id: string) => db.prepare("SELECT * FROM tc_requests WHERE id = ?").get(id) as Row | undefined;

const router = Router();

// ─── Public ────────────────────────────────────────────────────────────────
router.post("/request", publicFormLimiter, asyncHandler(async (req, res) => {
  const b = z.object({
    admissionNo: z.string().trim().min(1, "Admission number is required").max(50),
    studentName: z.string().trim().min(2, "Student name is required").max(120),
    classStudying: z.string().max(40).optional().nullable(),
    dateOfBirth: z.string().max(20).optional().nullable(),
    reason: z.string().max(2000).optional().nullable(),
    applicantName: z.string().trim().min(2, "Name is required").max(120),
    applicantPhone: z.string().trim().min(10, "Valid phone number required").max(20),
    applicantEmail: z.union([z.string().trim().toLowerCase().email(), z.literal("")]).optional().nullable(),
  }).parse(req.body);

  // Fill gaps from the student register when the admission number is known.
  const student = db.prepare("SELECT current_class, date_of_birth FROM students WHERE admission_no = ?").get(b.admissionNo) as
    | { current_class: string; date_of_birth: string | null } | undefined;

  const id = uuid(); const now = nowIso();
  db.prepare(`INSERT INTO tc_requests (id, admission_no, student_name, class_studying, date_of_birth, reason, applicant_name,
    applicant_phone, applicant_email, status, requested_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?)`)
    .run(id, cleanText(b.admissionNo), cleanText(b.studentName), cleanText(b.classStudying) || student?.current_class || null,
      emptyToNull(b.dateOfBirth) ?? student?.date_of_birth ?? null, cleanText(b.reason), cleanText(b.applicantName),
      cleanText(b.applicantPhone), emptyToNull(b.applicantEmail), now, now);
  return sendCreated(res, { id, referenceNo: `TC-${id.slice(0, 8).toUpperCase()}` }, "TC request submitted");
}));

/** Public authenticity check: TC number + date of birth must both match an ISSUED certificate. */
router.get("/verify", publicLookupLimiter, asyncHandler(async (req, res) => {
  const q = z.object({ tcNumber: z.string().trim().min(1, "TC number is required"), dateOfBirth: z.string().min(8, "Date of birth is required") })
    .parse(req.query);
  const row = db.prepare(`SELECT t.*, s.date_of_birth AS student_dob, s.father_name, s.mother_name FROM tc_requests t
    LEFT JOIN students s ON s.admission_no = t.admission_no WHERE t.tc_number = ? COLLATE NOCASE AND t.status = 'ISSUED'`)
    .get(q.tcNumber) as (Row & { student_dob: string | null; father_name: string | null; mother_name: string | null }) | undefined;
  const dob = row?.date_of_birth || row?.student_dob;
  if (!row || !dob || dob.slice(0, 10) !== q.dateOfBirth.slice(0, 10)) {
    throw new ApiError(404, "No issued TC matches these details. Please check the TC number and date of birth.");
  }
  return sendOk(res, {
    valid: true, tcNumber: row.tc_number, studentName: row.student_name, admissionNo: row.admission_no,
    className: row.class_studying, classStudying: row.class_studying, dateOfBirth: dob, issueDate: row.issue_date,
    fatherName: row.father_name ?? undefined, motherName: row.mother_name ?? undefined, status: row.status,
  }, "TC verified");
}));

// ─── Admin ─────────────────────────────────────────────────────────────────
router.get("/", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 50);
  const params: unknown[] = []; let w = "";
  if (req.query.status && req.query.status !== "ALL") { w = "WHERE status = ?"; params.push(String(req.query.status)); }
  const { n } = db.prepare(`SELECT COUNT(*) n FROM tc_requests ${w}`).get(...params) as { n: number };
  const rows = db.prepare(`SELECT * FROM tc_requests ${w} ORDER BY requested_at DESC LIMIT ? OFFSET ?`).all(...params, size, offset) as Row[];
  return sendOk(res, paginate(rows.map(map), n, page, size));
}));
router.get("/stats", ...guard(...STAFF), asyncHandler(async (_req, res) => {
  const rows = db.prepare("SELECT status, COUNT(*) n FROM tc_requests GROUP BY status").all() as { status: string; n: number }[];
  const out: Record<string, number> = { total: 0, pending: 0, approved: 0, rejected: 0, issued: 0 };
  for (const r of rows) { out[r.status.toLowerCase()] = r.n; out.total += r.n; }
  return sendOk(res, out);
}));
router.patch("/:id/status", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const ex = get(req.params.id) ?? notFound("TC request");
  const b = z.object({
    status: z.enum(STATUSES),
    adminRemarks: z.string().max(2000).optional().nullable(),
    tcNumber: z.string().trim().max(50).optional().nullable(),
    issueDate: z.string().optional().nullable(),
  }).parse(req.body);
  let tcNumber = b.tcNumber || ex.tc_number;
  let issueDate = ex.issue_date;
  if (b.status === "ISSUED") {
    if (!tcNumber) {
      const year = new Date().getFullYear();
      const { n } = db.prepare("SELECT COUNT(*) n FROM tc_requests WHERE tc_number LIKE ?").get(`ASPCS/TC/${year}/%`) as { n: number };
      tcNumber = `ASPCS/TC/${year}/${String(n + 1).padStart(4, "0")}`;
    }
    const clash = db.prepare("SELECT id FROM tc_requests WHERE tc_number = ? AND id != ?").get(tcNumber, ex.id);
    if (clash) throw new ApiError(409, `TC number ${tcNumber} is already assigned to another request`);
    issueDate = b.issueDate || issueDate || new Date().toISOString().slice(0, 10);
    // Issuing a TC marks the student as having left.
    db.prepare("UPDATE students SET status = 'LEFT', updated_at = ? WHERE admission_no = ?").run(nowIso(), ex.admission_no);
  }
  db.prepare("UPDATE tc_requests SET status = ?, admin_remarks = ?, tc_number = ?, issue_date = ?, updated_at = ? WHERE id = ?")
    .run(b.status, cleanText(b.adminRemarks), tcNumber, issueDate, nowIso(), ex.id);
  return sendOk(res, map(get(ex.id)!), "TC request updated");
}));
router.delete("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  get(req.params.id) ?? notFound("TC request");
  db.prepare("DELETE FROM tc_requests WHERE id = ?").run(req.params.id);
  return sendOk(res, null, "TC request deleted");
}));

export default router;
