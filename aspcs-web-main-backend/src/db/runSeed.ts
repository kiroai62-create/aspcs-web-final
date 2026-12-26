/**
 * Force-reseeds the database from scratch.
 * Usage: npm run seed
 * WARNING: deletes the existing database file (uploads are kept).
 */
import fs from "fs";
import dotenv from "dotenv";
dotenv.config();

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { DB_PATH } = require("../config") as typeof import("../config");

for (const suffix of ["", "-wal", "-shm"]) {
  const p = DB_PATH + suffix;
  if (fs.existsSync(p)) fs.unlinkSync(p);
}
console.log(`[seed] Removed database at ${DB_PATH}`);

// Importing ./index runs the first-run migration + seed path.
require("./index");
console.log("[seed] Done.");
