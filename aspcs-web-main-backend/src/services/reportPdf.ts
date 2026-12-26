import PDFDocument from "pdfkit";
import { SCHOOL } from "../config";

export interface ReportData {
  cycleName: string; startDate: string; endDate: string;
  student: { fullName: string; admissionNo: string; className: string; section?: string | null; rollNo?: string | null; fatherName?: string | null };
  attendance: { workingDays?: number | null; presentDays?: number | null };
  mode: "MARKS" | "RATING";
  subjects: { name: string; value: string; remark?: string }[];
  behaviour: { label: string; score?: number | null }[];
  teacherRemarks?: string | null;
}

const MAROON = "#6B0F1A";
const GOLD = "#B8892B";
const GREY = "#555555";

const fmt = (d: string) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

export function renderReportPdf(d: ReportData): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 40, info: { Title: `Progress Report - ${d.student.fullName}` } });
    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const W = doc.page.width - 80;

    // Header band
    doc.rect(0, 0, doc.page.width, 90).fill(MAROON);
    doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(16).text(SCHOOL.name, 40, 22, { width: W, align: "center" });
    doc.font("Helvetica").fontSize(9).text(SCHOOL.address, 40, 44, { width: W, align: "center" });
    doc.text(`${SCHOOL.phone}  |  ${SCHOOL.email}`, 40, 57, { width: W, align: "center" });
    doc.rect(0, 90, doc.page.width, 4).fill(GOLD);

    doc.fillColor(MAROON).font("Helvetica-Bold").fontSize(14).text("STUDENT PROGRESS REPORT", 40, 110, { width: W, align: "center" });
    doc.fillColor(GREY).font("Helvetica").fontSize(9)
      .text(`${d.cycleName}  (${fmt(d.startDate)} - ${fmt(d.endDate)})`, 40, 128, { width: W, align: "center" });

    // Student info
    let y = 152;
    const info: [string, string][] = [
      ["Student Name", d.student.fullName], ["Admission No", d.student.admissionNo],
      ["Class / Section", `${d.student.className}${d.student.section ? " - " + d.student.section : ""}`], ["Roll No", d.student.rollNo || "-"],
      ["Father's Name", d.student.fatherName || "-"],
      ["Attendance", d.attendance.workingDays ? `${d.attendance.presentDays ?? 0} / ${d.attendance.workingDays} days (${Math.round(((d.attendance.presentDays ?? 0) / d.attendance.workingDays) * 100)}%)` : "-"],
    ];
    doc.roundedRect(40, y, W, 70, 6).lineWidth(0.7).stroke("#DDCCCC");
    info.forEach(([k, v], i) => {
      const col = i % 2; const row = Math.floor(i / 2);
      const x = 52 + col * (W / 2); const yy = y + 10 + row * 19;
      doc.font("Helvetica-Bold").fontSize(9).fillColor(MAROON).text(`${k}:`, x, yy, { continued: true })
        .font("Helvetica").fillColor("#222222").text(` ${v}`);
    });
    y += 88;

    // Subjects table
    const header = (title: string) => {
      doc.rect(40, y, W, 20).fill(MAROON);
      doc.fillColor("#FFFFFF").font("Helvetica-Bold").fontSize(10).text(title, 50, y + 6);
      y += 20;
    };
    header("Academic Performance");
    const c1 = 220, c2 = 110;
    doc.rect(40, y, W, 18).fill("#F5E9C8");
    doc.fillColor("#333333").font("Helvetica-Bold").fontSize(9)
      .text("Subject", 50, y + 5).text(d.mode === "MARKS" ? "Marks (out of 100)" : "Rating", 40 + c1, y + 5).text("Remarks", 40 + c1 + c2, y + 5);
    y += 18;
    if (!d.subjects.length) {
      doc.font("Helvetica").fillColor(GREY).text("No subject entries recorded.", 50, y + 6); y += 22;
    }
    d.subjects.forEach((s, i) => {
      const remarkH = s.remark ? doc.heightOfString(s.remark, { width: W - c1 - c2 - 20 }) : 10;
      const h = Math.max(18, remarkH + 8);
      if (i % 2) doc.rect(40, y, W, h).fill("#FBF7F2");
      doc.fillColor("#222222").font("Helvetica").fontSize(9).text(s.name, 50, y + 5)
        .font("Helvetica-Bold").text(s.value || "-", 40 + c1, y + 5)
        .font("Helvetica").fillColor(GREY).text(s.remark || "", 40 + c1 + c2, y + 5, { width: W - c1 - c2 - 20 });
      y += h;
    });
    y += 14;

    // Behaviour
    header("Personal & Social Development (1 - 5)");
    const bw = W / 3;
    d.behaviour.forEach((b, i) => {
      const x = 50 + (i % 3) * bw; const yy = y + 8 + Math.floor(i / 3) * 20;
      const score = b.score ?? 0;
      doc.fillColor("#222222").font("Helvetica").fontSize(9).text(b.label, x, yy);
      for (let s = 0; s < 5; s++) {
        doc.circle(x + 90 + s * 11, yy + 4, 4).fillColor(s < score ? GOLD : "#E5DADA").fill();
      }
    });
    y += 8 + Math.ceil(d.behaviour.length / 3) * 20 + 12;

    // Remarks
    header("Class Teacher's Remarks");
    doc.fillColor("#222222").font("Helvetica-Oblique").fontSize(10)
      .text(d.teacherRemarks?.trim() || "-", 50, y + 10, { width: W - 20, align: "justify" });
    y = doc.y + 40;

    // Signatures
    const sigY = Math.max(y, doc.page.height - 120);
    doc.font("Helvetica").fontSize(9).fillColor(GREY);
    ["Class Teacher", "Principal", "Parent / Guardian"].forEach((label, i) => {
      const x = 40 + i * (W / 3);
      doc.moveTo(x + 15, sigY).lineTo(x + W / 3 - 15, sigY).lineWidth(0.5).stroke("#999999");
      doc.text(label, x, sigY + 5, { width: W / 3, align: "center" });
    });
    doc.fontSize(7).fillColor("#999999")
      .text(`Generated on ${fmt(new Date().toISOString())}. This is a computer-generated report.`, 40, doc.page.height - 50, { width: W, align: "center" });

    doc.end();
  });
}
