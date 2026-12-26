import { Router } from "express";
import {
  getBlogBySlugPublic,
  getBlogCategoryCounts,
  getBlogsByCategoryPublic,
  getFeaturedBlogs,
  getLatestBlogs,
  incrementBlogView,
  listPublishedBlogs,
  searchBlogsPublic,
} from "../controllers/blogPublic.controller";

const router = Router();

// No auth required — these back the public-facing blog pages.
router.get("/featured", getFeaturedBlogs);
router.get("/categories", getBlogCategoryCounts);
router.get("/latest", getLatestBlogs);
router.get("/search", searchBlogsPublic);
router.get("/category/:category", getBlogsByCategoryPublic);
router.get("/slug/:slug", getBlogBySlugPublic);
router.post("/slug/:slug/view", incrementBlogView);
router.get("/", listPublishedBlogs);

export default router;
