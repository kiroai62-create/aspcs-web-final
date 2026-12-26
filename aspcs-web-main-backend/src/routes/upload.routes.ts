import { Router, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { UPLOAD_DIR } from "../config";
import { AuthenticatedRequest } from "../middleware/auth";
import { ApiError, asyncHandler } from "../middleware/errorHandler";
import { paginate, sendCreated, sendOk } from "../utils/response";
import { nowIso, pageParams } from "../utils/http";

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/** Allowed types, verified by file signature, not by the client-supplied MIME.
 *  SVG is deliberately excluded: it can carry script and is served same-origin. */
const SIGNATURES: { mime: string; ext: string; test: (b: Buffer) => boolean }[] = [
  { mime: "image/jpeg", ext: ".jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: "image/png", ext: ".png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: "image/gif", ext: ".gif", test: (b) => b.subarray(0, 4).toString("ascii") === "GIF8" },
  { mime: "image/webp", ext: ".webp", test: (b) => b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP" },
  { mime: "application/pdf", ext: ".pdf", test: (b) => b.subarray(0, 5).toString("ascii") === "%PDF-" },
];

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } });

export function publicUrl(fileName: string): string {
  const base = (process.env.PUBLIC_BASE_URL || "").replace(/\/+$/, "");
  return `${base}/uploads/${fileName}`;
}

function imageSize(b: Buffer, mime: string): { width: number; height: number } {
  try {
    if (mime === "image/png") return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
    if (mime === "image/gif") return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
    if (mime === "image/jpeg") {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const marker = b[i + 1];
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
        }
        i += 2 + b.readUInt16BE(i + 2);
      }
    }
    if (mime === "image/webp" && b.subarray(12, 16).toString("ascii") === "VP8X") {
      return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
    }
  } catch { /* unknown */ }
  return { width: 0, height: 0 };
}

interface MediaRow { id: string; file_name: string; original_name: string | null; mime: string; bytes: number; folder: string; created_at: string; }
const mapMedia = (r: MediaRow, dims?: { width: number; height: number }) => ({
  id: r.id, publicId: r.id, url: publicUrl(r.file_name), thumbnailUrl: publicUrl(r.file_name), fileName: r.original_name ?? r.file_name,
  mime: r.mime, bytes: r.bytes, folder: r.folder, width: dims?.width ?? 0, height: dims?.height ?? 0, uploadedAt: r.created_at,
});

function store(req: AuthenticatedRequest, onlyImages: boolean) {
  const f = req.file;
  if (!f) throw new ApiError(400, "No file uploaded (expected form field 'file')");
  const sig = SIGNATURES.find((s) => s.test(f.buffer));
  if (!sig || (onlyImages && !sig.mime.startsWith("image/"))) {
    throw new ApiError(400, onlyImages ? "Only JPG, PNG, WEBP or GIF images are allowed" : "Only JPG, PNG, WEBP, GIF images or PDF files are allowed");
  }
  const id = uuid();
  const fileName = `${id}${sig.ext}`;
  fs.writeFileSync(path.join(UPLOAD_DIR, fileName), f.buffer);
  const folder = String(req.body?.folder || "general").replace(/[^\w/-]/g, "").slice(0, 60) || "general";
  db.prepare("INSERT INTO media (id, file_name, original_name, mime, bytes, folder, uploaded_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(id, fileName, path.basename(f.originalname).slice(0, 200), sig.mime, f.size, folder, req.user?.id ?? null, nowIso());
  const row = db.prepare("SELECT * FROM media WHERE id = ?").get(id) as MediaRow;
  return mapMedia(row, sig.mime.startsWith("image/") ? imageSize(f.buffer, sig.mime) : undefined);
}

const router = Router();

router.post("/", upload.single("file"), asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  return sendOk(res, store(req, false), "File uploaded");
}));
router.post("/image", upload.single("file"), asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  return sendCreated(res, store(req, true), "Image uploaded");
}));

router.get("/media", asyncHandler(async (req, res) => {
  const { page, size, offset } = pageParams(req, 60, 200);
  const params: unknown[] = []; const where: string[] = [];
  if (req.query.folder && req.query.folder !== "all") { where.push("(folder = ? OR folder LIKE ?)"); params.push(String(req.query.folder), `%/${req.query.folder}`); }
  if (req.query.type === "image") where.push("mime LIKE 'image/%'");
  const w = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const { n } = db.prepare(`SELECT COUNT(*) n FROM media ${w}`).get(...params) as { n: number };
  const rows = db.prepare(`SELECT * FROM media ${w} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...params, size, offset) as MediaRow[];
  return sendOk(res, paginate(rows.map((r) => mapMedia(r)), n, page, size));
}));

const remove = asyncHandler(async (req, res) => {
  const id = String(req.params.id || req.query.publicId || "");
  const row = db.prepare("SELECT * FROM media WHERE id = ?").get(id) as MediaRow | undefined;
  if (!row) throw new ApiError(404, "File not found");
  fs.rmSync(path.join(UPLOAD_DIR, path.basename(row.file_name)), { force: true });
  db.prepare("DELETE FROM media WHERE id = ?").run(id);
  return sendOk(res, null, "File deleted");
});
router.delete("/image", remove);
router.delete("/media/:id", remove);

export default router;
