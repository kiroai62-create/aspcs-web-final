import path from "path";

const env = process.env;

export const IS_PROD = env.NODE_ENV === "production";

/** Directory that holds everything that must survive a redeploy (SQLite file +
 *  uploads). On Railway, mount a volume here (e.g. /data) and set DATA_DIR. */
export const DATA_DIR = path.resolve(env.DATA_DIR || "./data");
export const DB_PATH = path.resolve(env.DB_PATH || path.join(DATA_DIR, "aspcs.db"));
export const UPLOAD_DIR = path.resolve(env.UPLOAD_DIR || path.join(DATA_DIR, "uploads"));
export const REPORTS_DIR = path.join(DATA_DIR, "reports");

export const ALLOWED_ORIGINS = (env.ALLOWED_ORIGINS || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim().replace(/\/+$/, ""))
  .filter(Boolean);

export const SEED_DEMO_CONTENT = (env.SEED_DEMO_CONTENT ?? "true").toLowerCase() !== "false";

export const SCHOOL = {
  name: env.SCHOOL_NAME || "Acharya Shree Sudarshan Patna Central School",
  shortName: "ASPCS",
  address: env.SCHOOL_ADDRESS || "Sudarshan Vihar, New By-Pass, Jagganpura, Patna - 800027, Bihar",
  phone: env.SCHOOL_PHONE || "+91-91029 97549",
  email: env.SCHOOL_EMAIL || "info@aspcspatna.ac.in",
};

/** Refuse to boot in production with well-known secrets. */
export function assertProductionConfig(isFirstRun: boolean) {
  if (!IS_PROD) return;
  if (isFirstRun && (!env.SEED_ADMIN_PASSWORD || env.SEED_ADMIN_PASSWORD.length < 10)) {
    throw new Error(
      "SEED_ADMIN_PASSWORD (10+ characters) must be set for the first production start. It becomes the Super Admin password."
    );
  }
  const weak = (v?: string) => !v || v.length < 32 || v.startsWith("change_this");
  if (weak(env.JWT_SECRET) || weak(env.JWT_REFRESH_SECRET)) {
    throw new Error(
      "JWT_SECRET and JWT_REFRESH_SECRET must be set to random strings of at least 32 characters in production."
    );
  }
}
