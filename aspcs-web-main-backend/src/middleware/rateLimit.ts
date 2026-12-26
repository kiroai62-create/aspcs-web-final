import rateLimit from "express-rate-limit";

const message = (m: string) => ({ data: null, success: false, message: m, timestamp: new Date().toISOString() });

/** Brute-force protection for /auth/login and /auth/refresh. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many login attempts. Please wait 15 minutes and try again."),
});

/** Spam protection for anonymous form submissions (admissions, contact, TC, job applications). */
export const publicFormLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many submissions from this network. Please try again later."),
});

/** Light cap for the chatbot and TC verification lookups. */
export const publicLookupLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many requests. Please slow down."),
});

/** Global ceiling for the whole API. */
export const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 600,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: message("Too many requests. Please slow down."),
});
