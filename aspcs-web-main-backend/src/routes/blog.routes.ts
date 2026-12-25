import { Router } from "express";
import {
  createBlog,
  deleteBlog,
  getBlog,
  listBlogs,
  patchBlog,
  updateBlog,
} from "../controllers/blog.controller";

const router = Router();

// All routes here are mounted behind requireAuth in app.ts.
router.get("/", listBlogs);
router.post("/", createBlog);
router.get("/:id", getBlog);
router.put("/:id", updateBlog);
router.patch("/:id", patchBlog);
router.delete("/:id", deleteBlog);

export default router;
