import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { seedDatabase } from "./seed";
import { seedAdditionalBlogPosts } from "./additionalBlogSeed";

const DB_PATH = process.env.DB_PATH || "./data/aspcs.db";

const resolvedPath = path.resolve(DB_PATH);
const dbDir = path.dirname(resolvedPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const isFirstRun = !fs.existsSync(resolvedPath);

export const db = new Database(resolvedPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

function runMigrations() {
  const schemaPath = path.join(__dirname, "schema.sql");
  const schema = fs.readFileSync(schemaPath, "utf-8");
  db.exec(schema);
}

// Always ensure tables exist (idempotent, uses CREATE TABLE IF NOT EXISTS).
runMigrations();

// Seed only on first run (fresh DB file) so re-starting the server never
// duplicates or resets data the admin has already created/edited.
if (isFirstRun) {
  console.log(`[db] No existing database found at ${resolvedPath} — creating and seeding...`);
  seedDatabase(db);
  console.log("[db] Seed complete.");
} else {
  console.log(`[db] Using existing database at ${resolvedPath}`);
}

// Always (re-)apply the additional blog post seed, on both a brand-new and an
// already-existing database. This is safe to run every server start: it
// looks up each post's slug first and skips any that already exist, so it
// never duplicates posts or touches the original 6 demo posts / 3 admin
// users seeded above.
seedAdditionalBlogPosts(db);

export default db;
