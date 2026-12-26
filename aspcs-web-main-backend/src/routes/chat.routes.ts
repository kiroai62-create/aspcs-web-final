import { Router } from "express";
import { z } from "zod";
import { asyncHandler } from "../middleware/errorHandler";
import { publicLookupLimiter } from "../middleware/rateLimit";
import { sendOk } from "../utils/response";
import { geminiGenerate } from "../services/ai";
import { SCHOOL } from "../config";

const FACTS = `School: ${SCHOOL.name} (ASPCS), a CBSE-affiliated school in Patna, Bihar.
Address: ${SCHOOL.address}. Phone/WhatsApp: ${SCHOOL.phone}. Email: ${SCHOOL.email}.
Classes: Nursery to Class XII. Senior Secondary streams: Science and Commerce.
Admissions for session 2027-28 are open for Nursery to Class IX. Apply online on the Admissions page (/admissions) or visit the school office.
Boarding options: Day Boarding, Week Boarding and Term Boarding. A.C. classrooms, A.C. hostel and A.C. buses.
Facilities: STEAM lab, robotics and AI, computer lab, library, sports, music and dance studios, transport.
Complimentary JEE and NEET classes for students.
Useful pages: Notices (/notices), Events (/events), Gallery (/gallery), Blog (/blog), Careers (/careers), TC request (/tc-request),
Mandatory disclosure (/mandatory-disclosure), Virtual tour (/virtual-tour), Contact (/contact).
Fee structure: shared by the school office; contact the office for the latest fee details.`;

const SYSTEM = `You are the friendly admissions and information assistant for ${SCHOOL.name}.
Answer only from these facts; if something is not covered, say you are not sure and suggest calling ${SCHOOL.phone} or using the Contact page.
Keep replies under 90 words, warm and clear. Reply in the user's language (Hindi, Hinglish or English).
FACTS:
${FACTS}`;

const RULES: { match: RegExp; reply: string }[] = [
  { match: /admission|admit|apply|enrol|dakhila|प्रवेश/i,
    reply: "Admissions for 2027-28 are open for Nursery to Class IX. You can apply online on the Admissions page (/admissions) or visit the school office. For help, call or WhatsApp " + SCHOOL.phone + "." },
  { match: /fee|fees|cost|charges|फीस/i,
    reply: "Fee details depend on the class and boarding option. Please contact the school office at " + SCHOOL.phone + " or " + SCHOOL.email + " for the current fee structure." },
  { match: /hostel|boarding|stay/i,
    reply: "ASPCS offers Day Boarding, Week Boarding and Term Boarding with an A.C. hostel. Visit the Admissions page or call " + SCHOOL.phone + " to choose the right option." },
  { match: /address|location|where|kaha|kahan|पता/i, reply: "We are at " + SCHOOL.address + "." },
  { match: /contact|phone|call|number|email|whatsapp/i, reply: "Phone/WhatsApp: " + SCHOOL.phone + ". Email: " + SCHOOL.email + ". You can also use the Contact page (/contact)." },
  { match: /transport|bus|van/i, reply: "The school runs A.C. buses on multiple routes across Patna. Contact the office at " + SCHOOL.phone + " for route and stop details." },
  { match: /\btc\b|transfer certificate|leaving/i, reply: "You can request a Transfer Certificate online at /tc-request. Issued TCs can be verified on the home page." },
  { match: /cbse|board|affiliat/i, reply: "ASPCS is affiliated to CBSE and teaches Nursery to Class XII, with Science and Commerce streams in Classes XI-XII." },
  { match: /job|career|vacanc|teacher post|naukri/i, reply: "Current openings are listed on the Careers page (/careers), where you can apply online." },
  { match: /jee|neet|coaching/i, reply: "ASPCS provides complimentary JEE and NEET classes for its students." },
  { match: /timing|time|hours|open/i, reply: "For school and office timings, please call " + SCHOOL.phone + "." },
  { match: /^(hi|hello|hey|namaste|hii+)\b/i, reply: "Namaste! I can help with admissions, fees, boarding, transport, TC requests and more. What would you like to know?" },
];

const router = Router();

router.post("/", publicLookupLimiter, asyncHandler(async (req, res) => {
  const b = z.object({
    message: z.string().trim().min(1).max(1000),
    history: z.array(z.object({ role: z.enum(["user", "model"]), content: z.string().max(2000) })).max(20).optional(),
  }).parse(req.body);

  const ai = await geminiGenerate(
    [...(b.history ?? []).map((h) => ({ role: h.role, text: h.content })), { role: "user" as const, text: b.message }],
    SYSTEM,
    300
  );
  if (ai) return sendOk(res, { reply: ai, source: "ai" });

  const rule = RULES.find((r) => r.match.test(b.message));
  return sendOk(res, {
    reply: rule?.reply ?? `I can help with admissions, fees, boarding, transport and TC requests. For anything else, please call ${SCHOOL.phone} or write to ${SCHOOL.email}.`,
    source: "faq",
  });
}));

export default router;
