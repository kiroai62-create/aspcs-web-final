import { Router, Response } from "express";
import fs from "fs";
import path from "path";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { REPORTS_DIR } from "../config";
import { AuthenticatedRequest, guard } from "../middleware/auth";
import { ApiError, asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { cleanText, notFound, nowIso, pageParams, parseJson } from "../utils/http";
import { classGroup, performanceMode } from "../db/referenceSeed";
import { StudentRow } from "./students.routes";
import { renderReportPdf } from "../services/reportPdf";
import { emailConfigured, sendEmail, sendWhatsApp, whatsappConfigured } from "../services/notify";
import { geminiGenerate } from "../services/ai";
import { SCHOOL } from "../config";

if (!fs.existsSync(REPORTS_DIR)) fs.mkdirSync(REPORTS_DIR, { recursive: true });

const ALL = ["SUPER_ADMIN", "ADMIN", "EDITOR", "TEACHER"];
const WRITERS = ["SUPER_ADMIN", "ADMIN", "TEACHER"];
const MANAGERS = ["SUPER_ADMIN", "ADMIN", "EDITOR"];

interface CycleRow { id: string; name: string; start_date: string; end_date: string; status: string; created_at: string; updated_at: string; }
interface AssessmentRow {
  id: string; cycle_id: string; student_id: string; status: string; working_days: number | null; present_days: number | null;
  discipline_score: number | null; homework_score: number | null; participation_score: number | null; punctuality_score: number | null;
  communication_score: number | null; teamwork_score: number | null; teacher_remarks: string | null;
  subject_marks: string | null; subject_ratings: string | null; subject_remarks: string | null; created_at: string; updated_at: string;
}
interface SubjectRow { id: string; name: string; code: string; class_group: string; sort_order: number; }

const mapCycle = (r: CycleRow) => ({ id: r.id, name: r.name, startDate: r.start_date, endDate: r.end_date, status: r.status, createdAt: r.created_at });
const getCycle = (id: string) => db.prepare("SELECT * FROM report_cycles WHERE id = ?").get(id) as CycleRow | undefined;
const subjectsFor = (className: string) =>
  db.prepare("SELECT * FROM subjects WHERE class_group = ? ORDER BY sort_order").all(classGroup(className)) as SubjectRow[];

const BEHAVIOUR: [keyof AssessmentRow, string, string][] = [
  ["discipline_score", "disciplineScore", "Discipline"], ["homework_score", "homeworkScore", "Homework"],
  ["participation_score", "participationScore", "Participation"], ["punctuality_score", "punctualityScore", "Punctuality"],
  ["communication_score", "communicationScore", "Communication"], ["teamwork_score", "teamworkScore", "Teamwork"],
];
const RATING_LABEL: Record<string, string> = {
  OUTSTANDING: "Outstanding", EXCELLENT: "Excellent", GOOD: "Good", AVERAGE: "Average", NEEDS_IMPROVEMENT: "Needs Improvement",
};

/** Teachers may only work on classes they are class teacher of. */
function assertClassAccess(req: AuthenticatedRequest, className: string, section?: string | null) {
  if (req.user?.role !== "TEACHER") return;
  const u = db.prepare("SELECT teacher_id FROM admin_users WHERE id = ?").get(req.user.id) as { teacher_id: string | null } | undefined;
  if (!u?.teacher_id) throw new ApiError(403, "Your account is not linked to a teacher profile. Ask an admin to link it in User Management.");
  const params: unknown[] = [u.teacher_id, className];
  let sql = "SELECT id FROM class_teachers WHERE teacher_id = ? AND class_name = ?";
  if (section) { sql += " AND section = ?"; params.push(section); }
  if (!db.prepare(sql).get(...params)) {
    throw new ApiError(403, `You are not assigned as class teacher of ${className}${section ? " - " + section : ""}`);
  }
}

function studentsOf(className: string, section?: string | null) {
  const params: unknown[] = [className]; let sql = "SELECT * FROM students WHERE status = 'ACTIVE' AND current_class = ?";
  if (section) { sql += " AND section = ?"; params.push(section); }
  return db.prepare(`${sql} ORDER BY section, CAST(roll_no AS INTEGER), full_name`).all(...params) as StudentRow[];
}

const router = Router();

// ─── Cycles ────────────────────────────────────────────────────────────────
const cycleSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}/, "Start date is required"),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}/, "End date is required"),
}).refine((b) => b.endDate.slice(0, 10) >= b.startDate.slice(0, 10), { message: "End date cannot be before start date", path: ["endDate"] });

router.get("/cycles", ...guard(...ALL), asyncHandler(async (req, res) => {
  const params: unknown[] = []; let w = "";
  if (req.query.status) { w = "WHERE status = ?"; params.push(String(req.query.status)); }
  const rows = db.prepare(`SELECT * FROM report_cycles ${w} ORDER BY start_date DESC`).all(...params) as CycleRow[];
  return sendOk(res, rows.map(mapCycle));
}));
router.post("/cycles", ...guard(...MANAGERS, "TEACHER"), asyncHandler(async (req, res) => {
  const b = cycleSchema.parse(req.body); const id = uuid(); const now = nowIso();
  db.prepare("INSERT INTO report_cycles (id, name, start_date, end_date, status, created_at, updated_at) VALUES (?, ?, ?, ?, 'OPEN', ?, ?)")
    .run(id, cleanText(b.name), b.startDate.slice(0, 10), b.endDate.slice(0, 10), now, now);
  return sendCreated(res, mapCycle(getCycle(id)!), "Cycle created");
}));
router.put("/cycles/:id", ...guard(...MANAGERS, "TEACHER"), asyncHandler(async (req, res) => {
  const ex = getCycle(req.params.id) ?? notFound("Cycle");
  if (ex.status === "ARCHIVED") throw new ApiError(400, "Archived cycles cannot be edited");
  const b = cycleSchema.parse(req.body);
  db.prepare("UPDATE report_cycles SET name = ?, start_date = ?, end_date = ?, updated_at = ? WHERE id = ?")
    .run(cleanText(b.name), b.startDate.slice(0, 10), b.endDate.slice(0, 10), nowIso(), ex.id);
  return sendOk(res, mapCycle(getCycle(ex.id)!), "Cycle updated");
}));
const TRANSITIONS: Record<string, { from: string[]; to: string }> = {
  close: { from: ["OPEN"], to: "CLOSED" }, reopen: { from: ["CLOSED"], to: "OPEN" }, archive: { from: ["OPEN", "CLOSED"], to: "ARCHIVED" },
};
router.post("/cycles/:id/:action", ...guard(...MANAGERS), asyncHandler(async (req, res) => {
  const t = TRANSITIONS[req.params.action]; if (!t) throw new ApiError(404, "Unknown action");
  const ex = getCycle(req.params.id) ?? notFound("Cycle");
  if (!t.from.includes(ex.status)) throw new ApiError(400, `Cannot ${req.params.action} a cycle that is ${ex.status.toLowerCase()}`);
  db.prepare("UPDATE report_cycles SET status = ?, updated_at = ? WHERE id = ?").run(t.to, nowIso(), ex.id);
  return sendOk(res, mapCycle(getCycle(ex.id)!), `Cycle ${t.to.toLowerCase()}`);
}));
router.delete("/cycles/:id", ...guard("SUPER_ADMIN", "ADMIN"), asyncHandler(async (req, res) => {
  const ex = getCycle(req.params.id) ?? notFound("Cycle");
  const reports = db.prepare("SELECT file_name FROM progress_reports WHERE cycle_id = ?").all(ex.id) as { file_name: string }[];
  db.prepare("DELETE FROM report_cycles WHERE id = ?").run(ex.id);
  for (const r of reports) fs.rm(path.join(REPORTS_DIR, r.file_name), { force: true }, () => undefined);
  return sendOk(res, null, "Cycle deleted");
}));

// ─── Assessment grid ───────────────────────────────────────────────────────
router.get("/assessments/grid", ...guard(...WRITERS), asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const q = z.object({ cycleId: z.string().min(1), className: z.string().min(1), section: z.string().optional() }).parse(req.query);
  getCycle(q.cycleId) ?? notFound("Cycle");
  assertClassAccess(req, q.className, q.section);
  const subjects = subjectsFor(q.className);
  const students = studentsOf(q.className, q.section);
  const byStudent = new Map<string, AssessmentRow>();
  if (students.length) {
    const rows = db.prepare(`SELECT * FROM assessments WHERE cycle_id = ? AND student_id IN (${students.map(() => "?").join(",")})`)
      .all(q.cycleId, ...students.map((s) => s.id)) as AssessmentRow[];
    rows.forEach((r) => byStudent.set(r.student_id, r));
  }
  return sendOk(res, {
    performanceMode: performanceMode(q.className),
    subjectColumns: subjects.map((s) => ({ subjectId: s.id, subjectName: s.name, subjectCode: s.code })),
    rows: students.map((s) => {
      const a = byStudent.get(s.id);
      const row: Record<string, unknown> = {
        studentId: s.id, rollNo: s.roll_no ?? undefined, fullName: s.full_name, section: s.section ?? undefined,
        assessmentId: a?.id, status: a?.status ?? "NOT_STARTED",
        workingDays: a?.working_days ?? undefined, presentDays: a?.present_days ?? undefined,
        attendancePct: a?.working_days ? Math.round(((a.present_days ?? 0) / a.working_days) * 100) : undefined,
        teacherRemarks: a?.teacher_remarks ?? "",
        subjectMarks: parseJson(a?.subject_marks, {}), subjectRatings: parseJson(a?.subject_ratings, {}), subjectRemarks: parseJson(a?.subject_remarks, {}),
      };
      for (const [col, key] of BEHAVIOUR) row[key] = a?.[col] ?? undefined;
      return row;
    }),
  });
}));

const score = z.coerce.number().int().min(1).max(5).optional().nullable();
const rowSchema = z.object({
  studentId: z.string().min(1),
  workingDays: z.coerce.number().int().min(0).max(366).optional().nullable(),
  presentDays: z.coerce.number().int().min(0).max(366).optional().nullable(),
  disciplineScore: score, homeworkScore: score, participationScore: score, punctualityScore: score, communicationScore: score, teamworkScore: score,
  teacherRemarks: z.string().max(3000).optional().nullable(),
  subjectMarks: z.record(z.string(), z.coerce.number().min(0).max(100).nullable()).optional().nullable(),
  subjectRatings: z.record(z.string(), z.string().max(40)).optional().nullable(),
  subjectRemarks: z.record(z.string(), z.string().max(500)).optional().nullable(),
}).refine((r) => r.workingDays == null || r.presentDays == null || r.presentDays <= r.workingDays, {
  message: "Present days cannot exceed working days", path: ["presentDays"],
});

router.post("/assessments/bulk-save", ...guard(...WRITERS), asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const b = z.object({
    cycleId: z.string().min(1), className: z.string().min(1), section: z.string().optional().nullable(),
    rows: z.array(rowSchema).max(500), submit: z.boolean().default(false),
  }).parse(req.body);
  const cycle = getCycle(b.cycleId) ?? notFound("Cycle");
  if (cycle.status !== "OPEN") throw new ApiError(400, "This reporting cycle is closed. Reopen it to make changes.");
  assertClassAccess(req, b.className, b.section);

  const now = nowIso();
  const find = db.prepare("SELECT * FROM assessments WHERE cycle_id = ? AND student_id = ?");
  const studentOk = db.prepare("SELECT id FROM students WHERE id = ? AND current_class = ?");
  let saved = 0; const skipped: string[] = [];
  db.transaction(() => {
    for (const r of b.rows) {
      if (!studentOk.get(r.studentId, b.className)) continue;
      const ex = find.get(b.cycleId, r.studentId) as AssessmentRow | undefined;
      if (ex?.status === "LOCKED") { skipped.push(r.studentId); continue; }
      const marks = Object.fromEntries(Object.entries(r.subjectMarks ?? {}).filter(([, v]) => v !== null && v !== undefined && !Number.isNaN(v)));
      const status = b.submit ? "SUBMITTED" : ex?.status === "SUBMITTED" ? "SUBMITTED" : "DRAFT";
      const vals = [status, r.workingDays ?? null, r.presentDays ?? null, r.disciplineScore ?? null, r.homeworkScore ?? null,
        r.participationScore ?? null, r.punctualityScore ?? null, r.communicationScore ?? null, r.teamworkScore ?? null,
        cleanText(r.teacherRemarks), JSON.stringify(marks), JSON.stringify(r.subjectRatings ?? {}), JSON.stringify(r.subjectRemarks ?? {})];
      if (ex) {
        db.prepare(`UPDATE assessments SET status = ?, working_days = ?, present_days = ?, discipline_score = ?, homework_score = ?,
          participation_score = ?, punctuality_score = ?, communication_score = ?, teamwork_score = ?, teacher_remarks = ?,
          subject_marks = ?, subject_ratings = ?, subject_remarks = ?, updated_at = ? WHERE id = ?`).run(...vals, now, ex.id);
      } else {
        db.prepare(`INSERT INTO assessments (id, cycle_id, student_id, status, working_days, present_days, discipline_score, homework_score,
          participation_score, punctuality_score, communication_score, teamwork_score, teacher_remarks, subject_marks, subject_ratings,
          subject_remarks, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .run(uuid(), b.cycleId, r.studentId, ...vals, now, now);
      }
      saved++;
    }
  })();
  return sendOk(res, { saved, skippedLocked: skipped.length },
    skipped.length ? `${saved} saved, ${skipped.length} locked (report already generated)` : `${saved} saved`);
}));

router.get("/assessments/cycle-stats", ...guard(...ALL), asyncHandler(async (req, res) => {
  const cycleId = z.string().min(1).parse(req.query.cycleId);
  const rows = db.prepare("SELECT status, COUNT(*) n FROM assessments WHERE cycle_id = ? GROUP BY status").all(cycleId) as { status: string; n: number }[];
  const out = { total: 0, draft: 0, submitted: 0, locked: 0, students: 0 };
  for (const r of rows) { out.total += r.n; const k = r.status.toLowerCase() as "draft" | "submitted" | "locked"; if (k in out) out[k] = r.n; }
  out.students = (db.prepare("SELECT COUNT(*) n FROM students WHERE status = 'ACTIVE'").get() as { n: number }).n;
  return sendOk(res, out);
}));

// ─── AI / template remarks ─────────────────────────────────────────────────
function templateRemarks(b: { studentFirstName?: string; studentName: string; attendancePct?: number | null; overallPerformance?: string;
  behaviour?: Record<string, number | null | undefined>; subjectPerformance?: Record<string, string> }): string {
  const name = b.studentFirstName || b.studentName.split(" ")[0];
  const perf = (b.overallPerformance || "Good").toLowerCase();
  const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
  const opening: Record<string, string[]> = {
    outstanding: [`${name} has delivered an outstanding performance this term.`, `${name} continues to excel and sets a fine example for the class.`],
    excellent: [`${name} has performed excellently during this period.`, `${name} shows excellent understanding across subjects.`],
    good: [`${name} has made good progress this term.`, `${name} is progressing well and shows steady effort.`],
    average: [`${name} has shown satisfactory progress and has the potential to do much better.`, `${name} is working at an average level and can improve with regular practice.`],
    "needs improvement": [`${name} needs to put in more consistent effort to reach the expected level.`, `${name} requires focused support and regular revision at home.`],
  };
  const parts = [pick(opening[perf] ?? opening.good)];

  const subj = Object.entries(b.subjectPerformance ?? {});
  const asNum = (v: string) => { const n = Number(v); return Number.isNaN(n) ? ({ OUTSTANDING: 95, EXCELLENT: 85, GOOD: 70, AVERAGE: 55, NEEDS_IMPROVEMENT: 35 } as Record<string, number>)[v] ?? 60 : n; };
  if (subj.length) {
    const sorted = [...subj].sort((a, c) => asNum(c[1]) - asNum(a[1]));
    const best = sorted[0]; const weak = sorted[sorted.length - 1];
    parts.push(`Strength is evident in ${best[0]}.`);
    if (sorted.length > 1 && asNum(weak[1]) < 60) parts.push(`More practice is needed in ${weak[0]}.`);
  }
  const beh = b.behaviour ?? {};
  const high = Object.entries(beh).filter(([, v]) => (v ?? 0) >= 4).map(([k]) => k);
  const low = Object.entries(beh).filter(([, v]) => v != null && v <= 2).map(([k]) => k);
  if (high.length) parts.push(`${name} shows commendable ${high.slice(0, 2).join(" and ")}.`);
  if (low.length) parts.push(`Attention to ${low.slice(0, 2).join(" and ")} will help further.`);
  if (b.attendancePct != null) {
    if (b.attendancePct >= 90) parts.push("Attendance has been very regular.");
    else if (b.attendancePct < 75) parts.push(`Attendance (${b.attendancePct}%) must improve, as regular presence is essential for learning.`);
  }
  parts.push(pick(["Keep up the effort!", "We look forward to continued progress.", "Wishing continued success.", "With consistent effort, even better results are within reach."]));
  return parts.join(" ");
}

router.post("/ai-remarks/generate", ...guard(...WRITERS), asyncHandler(async (req, res) => {
  const b = z.object({
    studentName: z.string().min(1), studentFirstName: z.string().optional(), className: z.string().optional(), section: z.string().optional(),
    attendancePct: z.number().nullable().optional(), averageMarks: z.number().nullable().optional(), overallPerformance: z.string().optional(),
    behaviour: z.record(z.string(), z.number().nullable().optional()).optional(), subjectPerformance: z.record(z.string(), z.string()).optional(),
    writingStyle: z.string().max(40).optional(),
  }).parse(req.body);
  const prompt = `Write a ${b.writingStyle || "warm, professional"} progress-report remark (60-90 words, 3-4 sentences, plain text, no headings or quotes) ` +
    `for ${b.studentFirstName || b.studentName} of ${b.className ?? ""} ${b.section ?? ""} at an Indian CBSE school. ` +
    `Overall: ${b.overallPerformance ?? "n/a"}. Average marks: ${b.averageMarks ?? "n/a"}. Attendance: ${b.attendancePct ?? "n/a"}%. ` +
    `Subjects: ${JSON.stringify(b.subjectPerformance ?? {})}. Behaviour scores out of 5: ${JSON.stringify(b.behaviour ?? {})}. ` +
    `Mention one strength and one specific area to improve. Address the parent indirectly using the student's first name.`;
  const ai = await geminiGenerate([{ role: "user", text: prompt }], undefined, 300);
  return sendOk(res, { remarks: ai || templateRemarks(b), source: ai ? "ai" : "template" });
}));

// ─── Report generation & dispatch ──────────────────────────────────────────
function buildReport(cycle: CycleRow, s: StudentRow, a: AssessmentRow) {
  const subjects = subjectsFor(s.current_class);
  const mode = performanceMode(s.current_class);
  const marks = parseJson<Record<string, number>>(a.subject_marks, {});
  const ratings = parseJson<Record<string, string>>(a.subject_ratings, {});
  const remarks = parseJson<Record<string, string>>(a.subject_remarks, {});
  return renderReportPdf({
    cycleName: cycle.name, startDate: cycle.start_date, endDate: cycle.end_date,
    student: { fullName: s.full_name, admissionNo: s.admission_no, className: s.current_class, section: s.section, rollNo: s.roll_no, fatherName: s.father_name },
    attendance: { workingDays: a.working_days, presentDays: a.present_days }, mode,
    subjects: subjects.map((sub) => ({
      name: sub.name,
      value: mode === "MARKS" ? (typeof marks[sub.id] === "number" ? String(marks[sub.id]) : "-") : RATING_LABEL[ratings[sub.id]] ?? ratings[sub.id] ?? "-",
      remark: remarks[sub.id],
    })),
    behaviour: BEHAVIOUR.map(([col, , label]) => ({ label, score: a[col] as number | null })),
    teacherRemarks: a.teacher_remarks,
  });
}

function log(channel: "EMAIL" | "WHATSAPP", recipient: string, status: "SENT" | "FAILED", reportId: string, subject: string, preview: string, error?: string) {
  db.prepare(`INSERT INTO communication_logs (id, channel, recipient, subject, message_preview, status, error_message, sent_at, report_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(uuid(), channel, recipient, subject, preview.slice(0, 300), status, error ?? null,
    status === "SENT" ? nowIso() : null, reportId, nowIso());
}

router.post("/dispatch/bulk", ...guard(...WRITERS), asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const b = z.object({
    cycleId: z.string().min(1), className: z.string().min(1), section: z.string().optional().nullable(),
    sendEmail: z.boolean().default(false), sendWhatsApp: z.boolean().default(false),
  }).parse(req.body);
  const cycle = getCycle(b.cycleId) ?? notFound("Cycle");
  assertClassAccess(req, b.className, b.section);
  const students = studentsOf(b.className, b.section);
  if (!students.length) throw new ApiError(400, `No active students found in ${b.className}${b.section ? " - " + b.section : ""}`);

  const outcomes = [];
  for (const s of students) {
    const a = db.prepare("SELECT * FROM assessments WHERE cycle_id = ? AND student_id = ?").get(cycle.id, s.id) as AssessmentRow | undefined;
    const out: { studentId: string; studentName: string; reportId?: string; pdfGenerated: boolean; emailSent: boolean; whatsappSent: boolean; error?: string } =
      { studentId: s.id, studentName: s.full_name, pdfGenerated: false, emailSent: false, whatsappSent: false };
    if (!a || a.status === "DRAFT") { out.error = a ? "Assessment is still a draft" : "No assessment entered"; outcomes.push(out); continue; }
    try {
      const pdf = await buildReport(cycle, s, a);
      const reportId = uuid(); const fileName = `${reportId}.pdf`;
      fs.writeFileSync(path.join(REPORTS_DIR, fileName), pdf);
      // Replace an earlier report for the same student/cycle.
      const old = db.prepare("SELECT id, file_name FROM progress_reports WHERE cycle_id = ? AND student_id = ?").all(cycle.id, s.id) as { id: string; file_name: string }[];
      for (const o of old) { fs.rm(path.join(REPORTS_DIR, o.file_name), { force: true }, () => undefined); db.prepare("DELETE FROM progress_reports WHERE id = ?").run(o.id); }
      db.prepare("INSERT INTO progress_reports (id, cycle_id, student_id, assessment_id, file_name, created_at) VALUES (?, ?, ?, ?, ?, ?)")
        .run(reportId, cycle.id, s.id, a.id, fileName, nowIso());
      db.prepare("UPDATE assessments SET status = 'LOCKED', updated_at = ? WHERE id = ?").run(nowIso(), a.id);
      out.reportId = reportId; out.pdfGenerated = true;

      const subject = `${SCHOOL.shortName} Progress Report - ${s.full_name} (${cycle.name})`;
      const text = `Dear Parent,\n\nPlease find attached the progress report of ${s.full_name} (${s.current_class}${s.section ? " - " + s.section : ""}) for ${cycle.name}.\n\nRegards,\n${SCHOOL.name}\n${SCHOOL.phone}`;
      if (b.sendEmail) {
        if (!s.guardian_email) log("EMAIL", "-", "FAILED", reportId, subject, text, "No guardian email on student record");
        else {
          try {
            await sendEmail({ to: s.guardian_email, subject, text, attachments: [{ filename: `${s.full_name} - ${cycle.name}.pdf`, content: pdf, contentType: "application/pdf" }] });
            out.emailSent = true; log("EMAIL", s.guardian_email, "SENT", reportId, subject, text);
          } catch (e) { log("EMAIL", s.guardian_email, "FAILED", reportId, subject, text, (e as Error).message); }
        }
      }
      if (b.sendWhatsApp) {
        const msg = `Dear Parent, the progress report of ${s.full_name} for ${cycle.name} has been issued by ${SCHOOL.name}.` +
          (s.guardian_email ? " A copy has been emailed to you." : " Please contact the school office for a copy.") + ` - ${SCHOOL.phone}`;
        try { await sendWhatsApp(s.guardian_phone, msg); out.whatsappSent = true; log("WHATSAPP", s.guardian_phone, "SENT", reportId, subject, msg); }
        catch (e) { log("WHATSAPP", s.guardian_phone, "FAILED", reportId, subject, msg, (e as Error).message); }
      }
    } catch (e) {
      out.error = (e as Error).message;
    }
    outcomes.push(out);
  }
  return sendOk(res, outcomes, `Processed ${outcomes.length} students`);
}));

router.get("/channels", ...guard(...ALL), (_req, res) => sendOk(res, { email: emailConfigured(), whatsapp: whatsappConfigured() }));

router.get("/reports/:id/download", ...guard(...ALL), asyncHandler(async (req, res) => {
  const r = db.prepare(`SELECT r.*, s.full_name, c.name AS cycle_name FROM progress_reports r JOIN students s ON s.id = r.student_id
    JOIN report_cycles c ON c.id = r.cycle_id WHERE r.id = ?`).get(req.params.id) as
    | { file_name: string; full_name: string; cycle_name: string } | undefined;
  if (!r) notFound("Report");
  const file = path.join(REPORTS_DIR, path.basename(r.file_name));
  if (!fs.existsSync(file)) throw new ApiError(404, "The report file is missing. Generate it again.");
  const name = `${r.full_name} - ${r.cycle_name}.pdf`;
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${name.replace(/[^\w .-]/g, "_")}"; filename*=UTF-8''${encodeURIComponent(name)}`);
  fs.createReadStream(file).pipe(res);
}));

// ─── Communication logs ────────────────────────────────────────────────────
router.get("/communication-logs", ...guard(...MANAGERS, "TEACHER"), asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 50);
  const where: string[] = []; const params: unknown[] = [];
  if (req.query.channel) { where.push("channel = ?"); params.push(String(req.query.channel)); }
  if (req.query.status) { where.push("status = ?"); params.push(String(req.query.status)); }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { n } = db.prepare(`SELECT COUNT(*) n FROM communication_logs ${w}`).get(...params) as { n: number };
  const rows = db.prepare(`SELECT * FROM communication_logs ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, size, offset) as Record<string, string | null>[];
  return sendOk(res, paginate(rows.map((r) => ({
    id: r.id, channel: r.channel, recipient: r.recipient, subject: r.subject ?? undefined, messagePreview: r.message_preview ?? undefined,
    status: r.status, errorMessage: r.error_message ?? undefined, sentAt: r.sent_at ?? undefined, createdAt: r.created_at, reportId: r.report_id ?? undefined,
  })), n, page, size));
}));
router.get("/communication-logs/stats", ...guard(...ALL), asyncHandler(async (_req, res) => {
  const rows = db.prepare("SELECT channel, status, COUNT(*) n FROM communication_logs GROUP BY channel, status").all() as { channel: string; status: string; n: number }[];
  const s = { emailSent: 0, emailFailed: 0, emailTotal: 0, whatsappSent: 0, whatsappFailed: 0, whatsappTotal: 0 };
  for (const r of rows) {
    const p = r.channel === "EMAIL" ? "email" : "whatsapp";
    s[`${p}Total` as keyof typeof s] += r.n;
    if (r.status === "SENT" || r.status === "DELIVERED") s[`${p}Sent` as keyof typeof s] += r.n;
    if (r.status === "FAILED") s[`${p}Failed` as keyof typeof s] += r.n;
  }
  return sendOk(res, s);
}));

export default router;
