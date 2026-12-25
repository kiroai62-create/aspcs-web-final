/**
 * Standalone helper: force-reseeds the database from scratch.
 * Usage: npm run seed
 * WARNING: deletes the existing DB file at DB_PATH and recreates it.
 */
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
dotenv.config();

const DB_PATH = process.env.DB_PATH || "./data/aspcs.db";
const resolvedPath = path.resolve(DB_PATH);

if (fs.existsSync(resolvedPath)) {
  fs.unlinkSync(resolvedPath);
  console.log(`[seed] Removed existing database at ${resolvedPath}`);
}
for (const suffix of ["-wal", "-shm"]) {
  const p = resolvedPath + suffix;
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

// Re-importing ./index triggers the "first run" migration + seed path.
// eslint-disable-next-line @typescript-eslint/no-var-requires
require("./index");
console.log("[seed] Done.");
