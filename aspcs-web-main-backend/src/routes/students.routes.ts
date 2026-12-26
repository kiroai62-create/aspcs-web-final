import { Router, Response } from "express";
import multer from "multer";
import ExcelJS from "exceljs";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { AuthenticatedRequest, STAFF, guard } from "../middleware/auth";
import { ApiError, asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { cleanText, emptyToNull, notFound, nowIso, pageParams, sortClause } from "../utils/http";
import { readSpreadsheet } from "../utils/spreadsheet";

export interface StudentRow {
  id: string; admission_no: string; full_name: string; current_class: string; section: string | null; roll_no: string | null;
  gender: string | null; date_of_birth: string | null; category: string | null; father_name: string | null; mother_name: string | null;
  guardian_phone: string; guardian_email: string | null; address: string | null; status: string; photo_url: string | null;
  created_at: string; updated_at: string;
}
export const mapStudent = (r: StudentRow) => ({
  id: r.id, admissionNo: r.admission_no, fullName: r.full_name, currentClass: r.current_class, section: r.section ?? undefined,
  rollNo: r.roll_no ?? undefined, gender: r.gender ?? undefined, dateOfBirth: r.date_of_birth ?? undefined,
  category: r.category ?? undefined, fatherName: r.father_name ?? undefined, motherName: r.mother_name ?? undefined,
  guardianPhone: r.guardian_phone, guardianEmail: r.guardian_email ?? undefined, address: r.address ?? undefined,
  status: r.status, photoUrl: r.photo_url ?? undefined, createdAt: r.created_at, updatedAt: r.updated_at,
});

const STATUSES = ["ACTIVE", "INACTIVE", "LEFT", "PASSED_OUT"] as const;
const schema = z.object({
  admissionNo: z.string().trim().min(1, "Admission number is required").max(50),
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  currentClass: z.string().trim().min(1, "Class is required").max(40),
  section: z.string().max(10).optional().nullable(),
  rollNo: z.string().max(20).optional().nullable(),
  gender: z.string().max(20).optional().nullable(),
  dateOfBirth: z.string().max(20).optional().nullable(),
  category: z.string().max(20).optional().nullable(),
  fatherName: z.string().max(120).optional().nullable(),
  motherName: z.string().max(120).optional().nullable(),
  guardianPhone: z.string().trim().min(10, "Valid guardian phone required").max(20),
  guardianEmail: z.union([z.string().trim().toLowerCase().email("Valid guardian email required"), z.literal("")]).optional().nullable(),
  address: z.string().max(500).optional().nullable(),
  status: z.enum(STATUSES).default("ACTIVE"),
  photoUrl: z.string().max(1000).optional().nullable(),
});
type Input = z.infer<typeof schema>;

const get = (id: string) => db.prepare("SELECT * FROM students WHERE id = ?").get(id) as StudentRow | undefined;
const values = (b: Input) => [
  cleanText(b.admissionNo), cleanText(b.fullName), cleanText(b.currentClass), emptyToNull(cleanText(b.section)),
  emptyToNull(cleanText(b.rollNo)), emptyToNull(b.gender), emptyToNull(b.dateOfBirth), emptyToNull(b.category),
  emptyToNull(cleanText(b.fatherName)), emptyToNull(cleanText(b.motherName)), cleanText(b.guardianPhone),
  emptyToNull(b.guardianEmail), emptyToNull(cleanText(b.address)), b.status, emptyToNull(b.photoUrl),
];
const INSERT = `INSERT INTO students (id, admission_no, full_name, current_class, section, roll_no, gender, date_of_birth, category,
  father_name, mother_name, guardian_phone, guardian_email, address, status, photo_url, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
const UPDATE = `UPDATE students SET admission_no = ?, full_name = ?, current_class = ?, section = ?, roll_no = ?, gender = ?,
  date_of_birth = ?, category = ?, father_name = ?, mother_name = ?, guardian_phone = ?, guardian_email = ?, address = ?, status = ?,
  photo_url = ?, updated_at = ? WHERE id = ?`;

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });
const router = Router();

// ─── Import (must be registered before "/:id") ─────────────────────────────
const TEMPLATE_COLUMNS: [keyof Input, string, string][] = [
  ["admissionNo", "Admission No", "ASPCS/2025/001"], ["fullName", "Full Name", "Aarav Kumar"],
  ["currentClass", "Class", "Class VI"], ["section", "Section", "A"], ["rollNo", "Roll No", "12"],
  ["gender", "Gender", "Male"], ["dateOfBirth", "Date of Birth (YYYY-MM-DD)", "2013-04-15"], ["category", "Category", "GEN"],
  ["fatherName", "Father Name", "Rajesh Kumar"], ["motherName", "Mother Name", "Sunita Devi"],
  ["guardianPhone", "Guardian Phone", "9876543210"], ["guardianEmail", "Guardian Email", "parent@example.com"],
  ["address", "Address", "Jagganpura, Patna"],
];
const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z]/g, "");
const HEADER_ALIASES: Record<string, keyof Input> = {};
for (const [key, label] of TEMPLATE_COLUMNS) { HEADER_ALIASES[norm(label)] = key; HEADER_ALIASES[norm(key)] = key; }
Object.assign(HEADER_ALIASES, {
  admissionnumber: "admissionNo", admno: "admissionNo", name: "fullName", studentname: "fullName", currentclass: "currentClass",
  rollnumber: "rollNo", dob: "dateOfBirth", phone: "guardianPhone", mobile: "guardianPhone", parentphone: "guardianPhone",
  email: "guardianEmail", parentemail: "guardianEmail", fathersname: "fatherName", mothersname: "motherName",
});

function normaliseDate(v: string): string {
  const s = v.trim();
  const dmy = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  if (dmy) return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
  return s.slice(0, 10);
}

router.get("/import/template", ...guard(...STAFF, "TEACHER"), asyncHandler(async (_req, res: Response) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Students");
  ws.columns = TEMPLATE_COLUMNS.map(([, label]) => ({ header: label, width: Math.max(14, label.length + 4) }));
  ws.addRow(TEMPLATE_COLUMNS.map(([, , example]) => example));
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF6B0F1A" } };
  const buf = await wb.xlsx.writeBuffer();
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="student_import_template.xlsx"');
  res.send(Buffer.from(buf as ArrayBuffer));
}));

router.post("/import", ...guard(...STAFF, "TEACHER"), upload.single("file"), asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  if (!req.file) throw new ApiError(400, "Please choose a .csv or .xlsx file");
  if (!/\.(csv|xlsx)$/i.test(req.file.originalname)) {
    throw new ApiError(400, "Only .csv and .xlsx files are supported. Save older .xls files as .xlsx first.");
  }
  let rows: string[][];
  try { rows = await readSpreadsheet(req.file.buffer, req.file.originalname); }
  catch { throw new ApiError(400, "Could not read the file. Make sure it is a valid .csv or .xlsx spreadsheet."); }
  if (rows.length < 2) throw new ApiError(400, "The file has no data rows");
  if (rows.length > 5001) throw new ApiError(400, "Import at most 5,000 students per file");

  const header = rows[0].map((h) => HEADER_ALIASES[norm(h)]);
  if (!header.includes("admissionNo") || !header.includes("fullName")) {
    throw new ApiError(400, "Header row must include at least 'Admission No' and 'Full Name'. Download the template for the exact format.");
  }

  const results: { rowNumber: number; admissionNo?: string; outcome: "CREATED" | "UPDATED" | "FAILED"; errorMessage?: string }[] = [];
  const findByAdm = db.prepare("SELECT * FROM students WHERE admission_no = ?");
  const now = nowIso();

  db.transaction(() => {
    rows.slice(1).forEach((cells, i) => {
      const rowNumber = i + 2;
      const raw: Record<string, string> = {};
      header.forEach((key, c) => { if (key && cells[c] !== undefined && cells[c] !== "") raw[key] = cells[c].trim(); });
      if (raw.dateOfBirth) raw.dateOfBirth = normaliseDate(raw.dateOfBirth);
      const existing = raw.admissionNo ? (findByAdm.get(raw.admissionNo) as StudentRow | undefined) : undefined;
      // On update, keep existing values for columns the file leaves blank.
      const merged = existing ? { ...mapStudent(existing), ...raw } : raw;
      const parsed = schema.safeParse(merged);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        results.push({ rowNumber, admissionNo: raw.admissionNo, outcome: "FAILED", errorMessage: `${issue.path.join(".")}: ${issue.message}` });
        return;
      }
      if (existing) {
        db.prepare(UPDATE).run(...values(parsed.data), now, existing.id);
        results.push({ rowNumber, admissionNo: parsed.data.admissionNo, outcome: "UPDATED" });
      } else {
        db.prepare(INSERT).run(uuid(), ...values(parsed.data), now, now);
        results.push({ rowNumber, admissionNo: parsed.data.admissionNo, outcome: "CREATED" });
      }
    });
  })();

  return sendOk(res, {
    batchId: uuid(), fileName: req.file.originalname, totalRows: results.length,
    createdCount: results.filter((r) => r.outcome === "CREATED").length,
    updatedCount: results.filter((r) => r.outcome === "UPDATED").length,
    failedCount: results.filter((r) => r.outcome === "FAILED").length,
    rows: results,
  }, "Import complete");
}));

// ─── CRUD ──────────────────────────────────────────────────────────────────
router.get("/stats", ...guard(...STAFF), asyncHandler(async (_req, res) => {
  const total = (db.prepare("SELECT COUNT(*) n FROM students WHERE status = 'ACTIVE'").get() as { n: number }).n;
  const byClass = db.prepare("SELECT current_class AS className, COUNT(*) AS count FROM students WHERE status = 'ACTIVE' GROUP BY current_class").all();
  return sendOk(res, { total, byClass });
}));

router.get("/", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 50, 500);
  const order = sortClause(req.query.sort, { fullName: "full_name", admissionNo: "admission_no", createdAt: "created_at" },
    "current_class ASC, section ASC, CAST(roll_no AS INTEGER) ASC, full_name ASC");
  const where: string[] = []; const params: unknown[] = [];
  if (req.query.search) {
    const s = String(req.query.search).trim();
    where.push("(admission_no = ? OR full_name LIKE ? OR admission_no LIKE ? OR guardian_phone LIKE ? OR father_name LIKE ?)");
    params.push(s, `%${s}%`, `%${s}%`, `%${s}%`, `%${s}%`);
  }
  const cls = req.query.cls ?? req.query.className;
  if (cls) { where.push("current_class = ?"); params.push(String(cls)); }
  if (req.query.section) { where.push("section = ?"); params.push(String(req.query.section)); }
  if (req.query.status && req.query.status !== "ALL") { where.push("status = ?"); params.push(String(req.query.status)); }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { n } = db.prepare(`SELECT COUNT(*) n FROM students ${w}`).get(...params) as { n: number };
  // Exact admission-number matches first so fee lookups find the right student.
  const exactFirst = req.query.search ? `CASE WHEN admission_no = ? THEN 0 ELSE 1 END, ` : "";
  const extra = req.query.search ? [String(req.query.search).trim()] : [];
  const rows = db.prepare(`SELECT * FROM students ${w} ORDER BY ${exactFirst}${order} LIMIT ? OFFSET ?`)
    .all(...params, ...extra, size, offset) as StudentRow[];
  return sendOk(res, paginate(rows.map(mapStudent), n, page, size));
}));

router.get("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => sendOk(res, mapStudent(get(req.params.id) ?? notFound("Student")))));

router.post("/", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const b = schema.parse(req.body);
  if (db.prepare("SELECT id FROM students WHERE admission_no = ?").get(b.admissionNo)) {
    throw new ApiError(409, `Admission number ${b.admissionNo} already exists`);
  }
  const id = uuid(); const now = nowIso();
  db.prepare(INSERT).run(id, ...values(b), now, now);
  return sendCreated(res, mapStudent(get(id)!), "Student added");
}));

router.put("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const ex = get(req.params.id) ?? notFound("Student");
  const b = schema.parse({ ...mapStudent(ex), ...req.body });
  if (db.prepare("SELECT id FROM students WHERE admission_no = ? AND id != ?").get(b.admissionNo, ex.id)) {
    throw new ApiError(409, `Admission number ${b.admissionNo} already exists`);
  }
  db.prepare(UPDATE).run(...values(b), nowIso(), ex.id);
  return sendOk(res, mapStudent(get(ex.id)!), "Student updated");
}));

router.delete("/:id", ...guard(...STAFF), asyncHandler(async (req, res) => {
  const ex = get(req.params.id) ?? notFound("Student");
  const { n } = db.prepare("SELECT COUNT(*) n FROM fee_payments WHERE student_id = ?").get(ex.id) as { n: number };
  if (n > 0) {
    // Keep financial history intact: deactivate instead of deleting.
    db.prepare("UPDATE students SET status = 'INACTIVE', updated_at = ? WHERE id = ?").run(nowIso(), ex.id);
    return sendOk(res, mapStudent(get(ex.id)!), "Student has fee records, so they were marked inactive instead of deleted");
  }
  db.prepare("DELETE FROM students WHERE id = ?").run(ex.id);
  return sendOk(res, null, "Student deleted");
}));

export default router;
