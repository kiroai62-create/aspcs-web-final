import Database from "better-sqlite3";
import { randomUUID as uuid } from "crypto";

/** Fee heads and subject lists the admin panel needs before anyone can record
 *  a payment or enter an assessment. Idempotent: safe on every boot. */
const FEE_CATEGORIES = [
  ["Tuition Fee", "Monthly tuition"],
  ["Admission Fee", "One-time admission charge"],
  ["Annual Charges", "Yearly development and activity charges"],
  ["Examination Fee", "Term examination fee"],
  ["Transport Fee", "School bus"],
  ["Hostel Fee", "Boarding and lodging"],
  ["Computer / STEAM Fee", "Labs, robotics and AI"],
  ["Late Fine", "Penalty for late payment"],
];

/** class_group → subjects. Class names are mapped to a group in classGroup(). */
export const SUBJECTS: Record<string, [string, string][]> = {
  PRE_PRIMARY: [
    ["English", "ENG"], ["Hindi", "HIN"], ["Numbers", "NUM"], ["Environmental Awareness", "EVA"],
    ["Art & Craft", "ART"], ["Rhymes & Stories", "RHY"],
  ],
  PRIMARY: [
    ["English", "ENG"], ["Hindi", "HIN"], ["Mathematics", "MAT"], ["EVS", "EVS"],
    ["Computer", "CMP"], ["General Knowledge", "GK"],
  ],
  MIDDLE: [
    ["English", "ENG"], ["Hindi", "HIN"], ["Sanskrit", "SAN"], ["Mathematics", "MAT"],
    ["Science", "SCI"], ["Social Science", "SST"], ["Computer", "CMP"],
  ],
  SECONDARY: [
    ["English", "ENG"], ["Hindi", "HIN"], ["Mathematics", "MAT"], ["Science", "SCI"],
    ["Social Science", "SST"], ["Information Technology", "IT"],
  ],
  SENIOR_SCIENCE: [
    ["English Core", "ENG"], ["Physics", "PHY"], ["Chemistry", "CHE"], ["Mathematics", "MAT"],
    ["Biology", "BIO"], ["Computer Science", "CS"], ["Physical Education", "PE"],
  ],
};

export function classGroup(className: string): string {
  const c = className.toLowerCase();
  if (c.includes("nursery") || c.startsWith("kg") || c.includes("lkg") || c.includes("ukg")) return "PRE_PRIMARY";
  const roman = c.replace("class", "").trim().toUpperCase();
  const order = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const n = order.indexOf(roman) + 1;
  if (n >= 1 && n <= 5) return "PRIMARY";
  if (n >= 6 && n <= 8) return "MIDDLE";
  if (n >= 9 && n <= 10) return "SECONDARY";
  if (n >= 11) return "SENIOR_SCIENCE";
  return "PRIMARY";
}

/** Pre-primary and Classes I–II get descriptive ratings; everyone else marks. */
export function performanceMode(className: string): "MARKS" | "RATING" {
  const g = classGroup(className);
  if (g === "PRE_PRIMARY") return "RATING";
  const c = className.toUpperCase().replace("CLASS", "").trim();
  return c === "I" || c === "II" ? "RATING" : "MARKS";
}

export function seedReferenceData(db: Database.Database) {
  const now = new Date().toISOString();
  const insCat = db.prepare(
    "INSERT OR IGNORE INTO fee_categories (id, name, description, created_at) VALUES (?, ?, ?, ?)"
  );
  const insSub = db.prepare(
    "INSERT OR IGNORE INTO subjects (id, name, code, class_group, sort_order) VALUES (?, ?, ?, ?, ?)"
  );
  db.transaction(() => {
    for (const [name, desc] of FEE_CATEGORIES) insCat.run(uuid(), name, desc, now);
    for (const [group, list] of Object.entries(SUBJECTS)) {
      list.forEach(([name, code], i) => insSub.run(uuid(), name, code, group, i));
    }
  })();
}
