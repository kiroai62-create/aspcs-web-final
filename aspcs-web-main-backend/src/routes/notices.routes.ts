import { Router } from "express";
import { sendOk } from "../utils/response";
import { paginate } from "../utils/response";

/**
 * STUBBED DOMAIN — see backend/README.md "What's implemented vs stubbed".
 *
 * Notices are referenced by src/lib/publicApi.ts but a full admin CRUD for
 * them was out of scope for this pass. These routes return well-formed,
 * empty responses in the exact shapes the frontend expects, so the public
 * site renders its "no notices yet" / empty states instead of crashing or
 * falling back to mock data.
 */
const router = Router();

router.get("/public", (req, res) => {
  const page = Math.max(0, parseInt(String(req.query.page ?? "0"), 10) || 0);
  const size = Math.min(100, Math.max(1, parseInt(String(req.query.size ?? "20"), 10) || 20));
  return sendOk(res, paginate([], 0, page, size));
});

router.get("/public/latest", (_req, res) => {
  return sendOk(res, []);
});

export default router;
