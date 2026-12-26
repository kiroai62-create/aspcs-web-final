import { Router, Response } from "express";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { AuthenticatedRequest, STAFF, guard } from "../middleware/auth";
import { ApiError, asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { cleanText, notFound, nowIso, pageParams } from "../utils/http";

interface PayRow {
  id: string; receipt_no: string; student_id: string; category_id: string; amount: number; late_fine: number; total_amount: number;
  payment_date: string; payment_method: string; month: string | null; remarks: string | null; created_at: string;
  student_name?: string; admission_no?: string; current_class?: string; section?: string | null; father_name?: string | null; category_name?: string;
}
const map = (r: PayRow) => ({
  id: r.id, receiptNo: r.receipt_no, studentId: r.student_id, categoryId: r.category_id, categoryName: r.category_name,
  amount: r.amount, lateFine: r.late_fine, totalAmount: r.total_amount, paymentDate: r.payment_date, paymentMethod: r.payment_method,
  month: r.month ?? undefined, remarks: r.remarks ?? undefined, createdAt: r.created_at,
  studentName: r.student_name, admissionNo: r.admission_no, className: r.current_class, section: r.section ?? undefined,
  fatherName: r.father_name ?? undefined,
});
const SELECT = `SELECT p.*, s.full_name AS student_name, s.admission_no, s.current_class, s.section, s.father_name, c.name AS category_name
  FROM fee_payments p JOIN students s ON s.id = p.student_id JOIN fee_categories c ON c.id = p.category_id`;

const METHODS = ["CASH", "ONLINE", "CHEQUE", "DD", "UPI", "CARD"] as const;
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const router = Router();
router.use(...guard(...STAFF));

router.get("/categories", asyncHandler(async (_req, res) => {
  return sendOk(res, db.prepare("SELECT id, name, description FROM fee_categories ORDER BY name").all());
}));
router.post("/categories", asyncHandler(async (req, res) => {
  const b = z.object({ name: z.string().trim().min(2).max(80), description: z.string().max(200).optional().nullable() }).parse(req.body);
  if (db.prepare("SELECT id FROM fee_categories WHERE name = ? COLLATE NOCASE").get(b.name)) throw new ApiError(409, "Category already exists");
  const id = uuid();
  db.prepare("INSERT INTO fee_categories (id, name, description, created_at) VALUES (?, ?, ?, ?)").run(id, cleanText(b.name), cleanText(b.description), nowIso());
  return sendCreated(res, { id, name: b.name, description: b.description }, "Category created");
}));

router.get("/dashboard", asyncHandler(async (_req, res) => {
  const t = today(); const month = t.slice(0, 7);
  const q = (where: string, ...p: unknown[]) =>
    db.prepare(`SELECT COALESCE(SUM(total_amount), 0) amt, COUNT(*) n FROM fee_payments WHERE ${where}`).get(...p) as { amt: number; n: number };
  const d = q("payment_date = ?", t); const m = q("substr(payment_date, 1, 7) = ?", month); const all = q("1 = 1");
  const byMethod = db.prepare("SELECT payment_method AS method, SUM(total_amount) AS amount FROM fee_payments WHERE substr(payment_date,1,7) = ? GROUP BY payment_method").all(month);
  return sendOk(res, {
    totalAmountToday: d.amt, paymentsToday: d.n, totalAmountThisMonth: m.amt, paymentsThisMonth: m.n,
    totalAmountAllTime: all.amt, paymentsAllTime: all.n, byMethod,
  });
}));

router.get("/payments", asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 50, 500);
  const where: string[] = []; const params: unknown[] = [];
  if (req.query.search) { const s = `%${req.query.search}%`; where.push("(s.full_name LIKE ? OR s.admission_no LIKE ? OR p.receipt_no LIKE ?)"); params.push(s, s, s); }
  if (req.query.studentId) { where.push("p.student_id = ?"); params.push(String(req.query.studentId)); }
  if (req.query.from) { where.push("p.payment_date >= ?"); params.push(String(req.query.from)); }
  if (req.query.to) { where.push("p.payment_date <= ?"); params.push(String(req.query.to)); }
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { n } = db.prepare(`SELECT COUNT(*) n FROM fee_payments p JOIN students s ON s.id = p.student_id ${w}`).get(...params) as { n: number };
  const rows = db.prepare(`${SELECT} ${w} ORDER BY p.created_at DESC LIMIT ? OFFSET ?`).all(...params, size, offset) as PayRow[];
  return sendOk(res, paginate(rows.map(map), n, page, size));
}));

router.get("/payments/:id", asyncHandler(async (req, res) => {
  const row = db.prepare(`${SELECT} WHERE p.id = ? OR p.receipt_no = ?`).get(req.params.id, req.params.id) as PayRow | undefined;
  return sendOk(res, map(row ?? notFound("Payment")));
}));

router.post("/payments", asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const b = z.object({
    studentId: z.string().min(1, "Student is required"),
    categoryId: z.string().min(1, "Fee category is required"),
    sessionId: z.string().optional().nullable(),
    amount: z.coerce.number().positive("Amount must be greater than 0").max(10_000_000),
    lateFine: z.coerce.number().min(0).max(1_000_000).default(0),
    paymentMethod: z.enum(METHODS).default("CASH"),
    paymentDate: z.string().optional().nullable(),
    month: z.string().max(20).optional().nullable(),
    remarks: z.string().max(500).optional().nullable(),
  }).parse(req.body);
  if (!db.prepare("SELECT id FROM students WHERE id = ?").get(b.studentId)) notFound("Student");
  if (!db.prepare("SELECT id FROM fee_categories WHERE id = ?").get(b.categoryId)) notFound("Fee category");

  const id = uuid();
  const insert = db.transaction(() => {
    const year = new Date().getFullYear();
    const { n } = db.prepare("SELECT COUNT(*) n FROM fee_payments WHERE receipt_no LIKE ?").get(`RCP-${year}-%`) as { n: number };
    const receiptNo = `RCP-${year}-${String(n + 1).padStart(5, "0")}`;
    db.prepare(`INSERT INTO fee_payments (id, receipt_no, student_id, category_id, amount, late_fine, total_amount, payment_date, payment_method,
      month, remarks, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(id, receiptNo, b.studentId, b.categoryId, b.amount, b.lateFine, b.amount + b.lateFine, (b.paymentDate || today()).slice(0, 10),
        b.paymentMethod, b.month || null, cleanText(b.remarks), req.user?.id ?? null, nowIso());
  });
  insert();
  const row = db.prepare(`${SELECT} WHERE p.id = ?`).get(id) as PayRow;
  return sendCreated(res, map(row), "Payment recorded");
}));

router.delete("/payments/:id", guard("SUPER_ADMIN")[1], asyncHandler(async (req, res) => {
  const r = db.prepare("DELETE FROM fee_payments WHERE id = ?").run(req.params.id);
  if (!r.changes) notFound("Payment");
  return sendOk(res, null, "Payment deleted");
}));

export default router;
