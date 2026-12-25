import { Router } from "express";
import { sendOk } from "../utils/response";
import { paginate } from "../utils/response";

/** STUBBED DOMAIN — see backend/README.md. Empty-but-correctly-shaped responses. */
const router = Router();

router.get("/public", (req, res) => {
  const page = Math.max(0, parseInt(String(req.query.page ?? "0"), 10) || 0);
  const size = Math.min(100, Math.max(1, parseInt(String(req.query.size ?? "12"), 10) || 12));
  return sendOk(res, paginate([], 0, page, size));
});

router.get("/public/:albumId/images", (_req, res) => sendOk(res, []));

export default router;
