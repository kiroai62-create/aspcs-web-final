import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { randomUUID as uuid } from "crypto";
import db from "../db";
import { login, logout, me, refresh } from "../controllers/auth.controller";
import { ADMINS, AuthenticatedRequest, ROLES, guard, requireAuth } from "../middleware/auth";
import { ApiError, asyncHandler } from "../middleware/errorHandler";
import { AdminUserRow, mapAdminUser } from "../db/blogMapper";
import { sendCreated, sendOk } from "../utils/response";
import { nowIso } from "../utils/http";

const router = Router();

router.post("/login", login);
router.post("/logout", logout);
router.post("/refresh", refresh);
router.get("/me", requireAuth, me);

const password = z.string().min(8, "Password must be at least 8 characters").max(128);

// ─── Self-service ───────────────────────────────────────────────────────────
router.put(
  "/me",
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const body = z
      .object({ name: z.string().trim().min(2).max(100), email: z.string().trim().toLowerCase().email() })
      .parse(req.body);
    const clash = db.prepare("SELECT id FROM admin_users WHERE email = ? AND id != ?").get(body.email, req.user!.id);
    if (clash) throw new ApiError(409, "Another account already uses this email");
    db.prepare("UPDATE admin_users SET name = ?, email = ?, updated_at = ? WHERE id = ?").run(
      body.name, body.email, nowIso(), req.user!.id
    );
    const row = db.prepare("SELECT * FROM admin_users WHERE id = ?").get(req.user!.id) as AdminUserRow;
    return sendOk(res, mapAdminUser(row), "Profile updated");
  })
);

router.post(
  "/change-password",
  requireAuth,
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const body = z.object({ currentPassword: z.string().min(1), newPassword: password }).parse(req.body);
    const row = db.prepare("SELECT * FROM admin_users WHERE id = ?").get(req.user!.id) as AdminUserRow | undefined;
    if (!row) throw new ApiError(404, "User not found");
    if (!bcrypt.compareSync(body.currentPassword, row.password_hash)) {
      throw new ApiError(400, "Current password is incorrect");
    }
    if (body.currentPassword === body.newPassword) {
      throw new ApiError(400, "New password must be different from the current password");
    }
    db.prepare("UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?").run(
      bcrypt.hashSync(body.newPassword, 10), nowIso(), row.id
    );
    return sendOk(res, null, "Password changed");
  })
);

// ─── User management (SUPER_ADMIN / ADMIN) ──────────────────────────────────
const userBody = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(ROLES),
  teacherId: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

/** Only a SUPER_ADMIN may create, promote to, edit or delete a SUPER_ADMIN. */
function assertCanManage(actorRole: string, targetRole: string) {
  if (targetRole === "SUPER_ADMIN" && actorRole !== "SUPER_ADMIN") {
    throw new ApiError(403, "Only a Super Admin can manage Super Admin accounts");
  }
}

router.get(
  "/users",
  ...guard(...ADMINS),
  asyncHandler(async (_req, res) => {
    const rows = db.prepare("SELECT * FROM admin_users ORDER BY created_at ASC").all() as AdminUserRow[];
    return sendOk(res, rows.map(mapAdminUser));
  })
);

router.post(
  "/users",
  ...guard(...ADMINS),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const body = userBody.extend({ password }).parse(req.body);
    assertCanManage(req.user!.role, body.role);
    if (db.prepare("SELECT id FROM admin_users WHERE email = ?").get(body.email)) {
      throw new ApiError(409, "A user with this email already exists");
    }
    const id = uuid();
    const now = nowIso();
    db.prepare(
      `INSERT INTO admin_users (id, name, email, password_hash, role, teacher_id, created_at, updated_at, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(id, body.name, body.email, bcrypt.hashSync(body.password, 10), body.role, body.teacherId || null, now, now);
    const row = db.prepare("SELECT * FROM admin_users WHERE id = ?").get(id) as AdminUserRow;
    return sendCreated(res, mapAdminUser(row), "User created");
  })
);

router.put(
  "/users/:id",
  ...guard(...ADMINS),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const existing = db.prepare("SELECT * FROM admin_users WHERE id = ?").get(req.params.id) as AdminUserRow | undefined;
    if (!existing) throw new ApiError(404, "User not found");
    const body = userBody.parse(req.body);
    assertCanManage(req.user!.role, existing.role);
    assertCanManage(req.user!.role, body.role);
    if (existing.id === req.user!.id && body.role !== existing.role) {
      throw new ApiError(400, "You cannot change your own role");
    }
    if (existing.id === req.user!.id && body.active === false) {
      throw new ApiError(400, "You cannot disable your own account");
    }
    if (db.prepare("SELECT id FROM admin_users WHERE email = ? AND id != ?").get(body.email, existing.id)) {
      throw new ApiError(409, "Another account already uses this email");
    }
    db.prepare(
      "UPDATE admin_users SET name = ?, email = ?, role = ?, teacher_id = ?, is_active = ?, updated_at = ? WHERE id = ?"
    ).run(body.name, body.email, body.role, body.teacherId || null,
      body.active === undefined ? existing.is_active : body.active ? 1 : 0, nowIso(), existing.id);
    const row = db.prepare("SELECT * FROM admin_users WHERE id = ?").get(existing.id) as AdminUserRow;
    return sendOk(res, mapAdminUser(row), "User updated");
  })
);

router.delete(
  "/users/:id",
  ...guard(...ADMINS),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const existing = db.prepare("SELECT * FROM admin_users WHERE id = ?").get(req.params.id) as AdminUserRow | undefined;
    if (!existing) throw new ApiError(404, "User not found");
    if (existing.id === req.user!.id) throw new ApiError(400, "You cannot delete your own account");
    assertCanManage(req.user!.role, existing.role);
    if (existing.role === "SUPER_ADMIN") {
      const { n } = db.prepare("SELECT COUNT(*) n FROM admin_users WHERE role = 'SUPER_ADMIN'").get() as { n: number };
      if (n <= 1) throw new ApiError(400, "Cannot delete the last Super Admin");
    }
    db.prepare("UPDATE blog_posts SET author_id = NULL WHERE author_id = ?").run(existing.id);
    db.prepare("DELETE FROM admin_activity_logs WHERE user_id = ?").run(existing.id);
    db.prepare("DELETE FROM admin_users WHERE id = ?").run(existing.id);
    return sendOk(res, null, "User deleted");
  })
);

router.post(
  "/users/:id/reset-password",
  ...guard(...ADMINS),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const existing = db.prepare("SELECT * FROM admin_users WHERE id = ?").get(req.params.id) as AdminUserRow | undefined;
    if (!existing) throw new ApiError(404, "User not found");
    assertCanManage(req.user!.role, existing.role);
    const { newPassword } = z.object({ newPassword: password }).parse(req.body);
    db.prepare("UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?").run(
      bcrypt.hashSync(newPassword, 10), nowIso(), existing.id
    );
    return sendOk(res, null, "Password reset");
  })
);

export default router;
