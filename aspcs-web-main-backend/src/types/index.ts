/**
 * Shared response-shape type aliases, mirrored from the frontend's
 * src/types/index.ts so the two projects stay in sync by inspection.
 * Not imported anywhere critical — purely documentation/IDE assistance.
 */

export type BlogCategory =
  | "SCHOOL_NEWS"
  | "EDUCATION"
  | "ACHIEVEMENTS"
  | "TIPS_ADVICE"
  | "ANNOUNCEMENTS"
  | "EVENTS_HIGHLIGHTS"
  | "ACADEMICS"
  | "PARENTING";

export type BlogStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type AdminRole = "SUPER_ADMIN" | "ADMIN" | "EDITOR";

export interface BlogPostDTO {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  htmlContent?: string;
  category: BlogCategory;
  author: { id: string; name: string; avatar?: string; role: string };
  coverImage?: string;
  tags: string[];
  status: BlogStatus;
  featured: boolean;
  views: number;
  readingTime: number;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string[];
}

export interface AdminUserDTO {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  avatar?: string;
  createdAt: string;
}
