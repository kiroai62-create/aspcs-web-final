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

/**
 * Production safety without hard failures: if JWT secrets or the first admin
 * password are missing/weak, generate strong random ones, keep them in
 * DATA_DIR/secrets.json (so restarts don't log everyone out) and print the
 * generated admin password once in the logs.
 */
export function ensureProductionConfig(isFirstRun: boolean) {
  if (!IS_PROD) return;
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const fs = require("fs") as typeof import("fs");
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { randomBytes } = require("crypto") as typeof import("crypto");
  const file = path.join(DATA_DIR, "secrets.json");
  let saved: Record<string, string> = {};
  try { saved = JSON.parse(fs.readFileSync(file, "utf-8")); } catch { /* none yet */ }
  const weak = (v?: string) => !v || v.length < 32 || v.startsWith("change_this");
  let changed = false;
  for (const key of ["JWT_SECRET", "JWT_REFRESH_SECRET"]) {
    if (weak(env[key])) {
      if (!saved[key]) { saved[key] = randomBytes(48).toString("hex"); changed = true; }
      env[key] = saved[key];
    }
  }
  if (isFirstRun && (!env.SEED_ADMIN_PASSWORD || env.SEED_ADMIN_PASSWORD.length < 10)) {
    env.SEED_ADMIN_PASSWORD = randomBytes(9).toString("base64url");
    console.log("\n================================================================");
    console.log(" ADMIN LOGIN (generated, shown only once - change it after login)");
    console.log(`   Email:    ${env.SEED_ADMIN_EMAIL || "admin@aspcs.patna.ac.in"}`);
    console.log(`   Password: ${env.SEED_ADMIN_PASSWORD}`);
    console.log("================================================================\n");
  }
  if (changed) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(saved, null, 2), { mode: 0o600 });
  }
}
