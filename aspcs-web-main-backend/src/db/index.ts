import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import { DB_PATH, SEED_DEMO_CONTENT } from "../config";
import { seedDatabase } from "./seed";
import { seedAdditionalBlogPosts } from "./additionalBlogSeed";
import { seedReferenceData } from "./referenceSeed";

const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const isFirstRun = !fs.existsSync(DB_PATH);

export const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.pragma("busy_timeout = 5000");

function columnExists(table: string, column: string): boolean {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
  return cols.some((c) => c.name === column);
}

function runMigrations() {
  const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf-8");
  db.exec(schema);

  // Additive column migrations for databases created by older versions.
  if (!columnExists("admin_users", "teacher_id")) {
    db.exec("ALTER TABLE admin_users ADD COLUMN teacher_id TEXT REFERENCES teachers(id) ON DELETE SET NULL");
  }
}

runMigrations();

if (isFirstRun) {
  console.log(`[db] Creating new database at ${DB_PATH}`);
  seedDatabase(db, { withDemoBlogs: SEED_DEMO_CONTENT });
} else {
  console.log(`[db] Using existing database at ${DB_PATH}`);
}

if (SEED_DEMO_CONTENT) seedAdditionalBlogPosts(db);
seedReferenceData(db);

export default db;
