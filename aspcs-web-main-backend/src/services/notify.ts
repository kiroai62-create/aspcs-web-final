import nodemailer, { Transporter } from "nodemailer";
import { SCHOOL } from "../config";

let transporter: Transporter | null | undefined;

export function emailConfigured(): boolean {
  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransporter(): Transporter | null {
  if (transporter !== undefined) return transporter;
  if (!emailConfigured()) return (transporter = null);
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transporter;
}

export async function sendEmail(opts: {
  to: string; subject: string; text: string; html?: string;
  attachments?: { filename: string; content: Buffer; contentType?: string }[];
}): Promise<void> {
  const t = getTransporter();
  if (!t) throw new Error("Email is not configured (set SMTP_HOST, SMTP_USER and SMTP_PASS on the backend)");
  await t.sendMail({
    from: process.env.SMTP_FROM || `"${SCHOOL.name}" <${process.env.SMTP_USER}>`,
    ...opts,
  });
}

export function whatsappConfigured(): boolean {
  return !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

/** WhatsApp Cloud API text message. Phone numbers default to India (+91). */
export async function sendWhatsApp(phone: string, body: string): Promise<void> {
  if (!whatsappConfigured()) {
    throw new Error("WhatsApp is not configured (set WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID on the backend)");
  }
  const digits = phone.replace(/\D/g, "");
  const to = digits.length === 10 ? `91${digits}` : digits;
  const res = await fetch(`https://graph.facebook.com/v20.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body } }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "");
    throw new Error(`WhatsApp API error ${res.status}: ${err.slice(0, 200)}`);
  }
}
