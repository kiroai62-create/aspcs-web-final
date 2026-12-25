import { Router } from "express";
import { sendOk } from "../utils/response";
import { paginate } from "../utils/response";
import { ApiError, asyncHandler } from "../middleware/errorHandler";

/** STUBBED DOMAIN — see backend/README.md. Empty-but-correctly-shaped responses. */
const router = Router();

router.get("/jobs", (req, res) => {
  const page = Math.max(0, parseInt(String(req.query.page ?? "0"), 10) || 0);
  const size = Math.min(100, Math.max(1, parseInt(String(req.query.size ?? "10"), 10) || 10));
  return sendOk(res, paginate([], 0, page, size));
});

router.get(
  "/jobs/:id",
  asyncHandler(async (_req, _res) => {
    // No job listings exist in this stub, so any id is "not found".
    throw new ApiError(404, "Job listing not found");
  })
);

export default router;
