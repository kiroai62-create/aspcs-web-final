// Opens a print-ready fee receipt in a new window.
export interface ReceiptData {
  receiptNo: string; paymentDate: string; studentName?: string; admissionNo?: string; className?: string;
  section?: string; fatherName?: string; categoryName?: string; month?: string; paymentMethod: string;
  amount: number; lateFine: number; totalAmount: number; remarks?: string;
}

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const inr = (n: number) => `₹ ${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function printReceipt(r: ReceiptData) {
  const w = window.open("", "_blank", "width=800,height=900");
  if (!w) { alert("Please allow pop-ups to print the receipt."); return; }
  const date = new Date(r.paymentDate).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${esc(r.receiptNo)}</title>
<style>
  *{box-sizing:border-box} body{font-family:Arial,Helvetica,sans-serif;color:#222;margin:0;padding:32px}
  .r{max-width:680px;margin:auto;border:2px solid #6B0F1A;border-radius:8px;overflow:hidden}
  .h{background:#6B0F1A;color:#fff;text-align:center;padding:18px}
  .h h1{margin:0;font-size:20px} .h p{margin:4px 0 0;font-size:12px;opacity:.9}
  .bar{height:4px;background:#B8892B}
  .t{text-align:center;color:#6B0F1A;font-weight:bold;letter-spacing:2px;margin:16px 0 4px}
  .meta{display:flex;justify-content:space-between;padding:0 24px;font-size:13px}
  table{width:calc(100% - 48px);margin:16px 24px;border-collapse:collapse;font-size:13px}
  td,th{border:1px solid #ddd;padding:8px 10px;text-align:left} th{background:#F5E9C8}
  .amt{text-align:right} .tot td{font-weight:bold;background:#FBF7F2}
  .f{display:flex;justify-content:space-between;padding:32px 24px 20px;font-size:12px;color:#555}
  .sig{border-top:1px solid #999;padding-top:4px;width:180px;text-align:center}
  @media print{body{padding:0}.np{display:none}}
</style></head><body>
<div class="r">
  <div class="h"><h1>Acharya Shree Sudarshan Patna Central School</h1>
  <p>Sudarshan Vihar, New By-Pass, Jagganpura, Patna - 800027, Bihar · +91-91029 97549</p></div>
  <div class="bar"></div>
  <div class="t">FEE RECEIPT</div>
  <div class="meta"><span><b>Receipt No:</b> ${esc(r.receiptNo)}</span><span><b>Date:</b> ${esc(date)}</span></div>
  <table>
    <tr><th>Student</th><td>${esc(r.studentName)}</td><th>Admission No</th><td>${esc(r.admissionNo)}</td></tr>
    <tr><th>Class</th><td>${esc(r.className)}${r.section ? " - " + esc(r.section) : ""}</td><th>Father's Name</th><td>${esc(r.fatherName || "-")}</td></tr>
  </table>
  <table>
    <tr><th>Particulars</th><th>Month</th><th class="amt">Amount</th></tr>
    <tr><td>${esc(r.categoryName || "Fee")}</td><td>${esc(r.month || "-")}</td><td class="amt">${inr(r.amount)}</td></tr>
    ${r.lateFine > 0 ? `<tr><td>Late Fine</td><td></td><td class="amt">${inr(r.lateFine)}</td></tr>` : ""}
    <tr class="tot"><td colspan="2">Total Paid (${esc(r.paymentMethod)})</td><td class="amt">${inr(r.totalAmount)}</td></tr>
  </table>
  ${r.remarks ? `<p style="padding:0 24px;font-size:12px"><b>Remarks:</b> ${esc(r.remarks)}</p>` : ""}
  <div class="f"><span>This is a computer-generated receipt.</span><span class="sig">Authorised Signatory</span></div>
</div>
<p class="np" style="text-align:center;margin-top:16px"><button onclick="window.print()" style="padding:8px 20px;background:#6B0F1A;color:#fff;border:0;border-radius:6px;cursor:pointer">Print</button></p>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}</script>
</body></html>`);
  w.document.close();
}
