import db from "./index";

export interface BlogRow {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  html_content: string | null;
  category: string;
  author_id: string | null;
  cover_image: string | null;
  tags: string | null;
  status: string;
  featured: number;
  views: number;
  reading_time: number | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
  seo_title: string | null;
  seo_description: string | null;
  seo_keywords: string | null;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: string;
  avatar: string | null;
  created_at: string;
  updated_at: string;
  last_login: string | null;
  is_active: number;
  teacher_id?: string | null;
}

function safeParseArray(json: string | null): string[] {
  if (!json) return [];
  try {
    const parsed = JSON.parse(json);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Converts a blog_posts row (+ joined author) into the BlogPost shape the
 *  frontend's src/types/index.ts and src/lib/publicApi.ts expect. */
export function mapBlogRow(row: BlogRow) {
  const author = row.author_id
    ? (db.prepare("SELECT id, name, avatar, role FROM admin_users WHERE id = ?").get(row.author_id) as
        | { id: string; name: string; avatar: string | null; role: string }
        | undefined)
    : undefined;

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    content: row.content,
    htmlContent: row.html_content ?? row.content,
    category: row.category,
    author: author
      ? {
          id: author.id,
          name: author.name,
          avatar: author.avatar ?? "",
          role: roleToDisplayName(author.role),
        }
      : { id: "", name: "Unknown", avatar: "", role: "" },
    coverImage: row.cover_image ?? "",
    tags: safeParseArray(row.tags),
    status: row.status,
    featured: !!row.featured,
    views: row.views,
    readingTime: row.reading_time ?? 0,
    publishedAt: row.published_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    seoTitle: row.seo_title ?? undefined,
    seoDescription: row.seo_description ?? undefined,
    seoKeywords: safeParseArray(row.seo_keywords),
  };
}

function roleToDisplayName(role: string): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "Principal";
    case "ADMIN":
      return "Administrator";
    case "EDITOR":
      return "Content Editor";
    default:
      return role;
  }
}

export function mapAdminUser(row: AdminUserRow) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    avatar: row.avatar ?? undefined,
    teacherId: row.teacher_id ?? null,
    active: !!row.is_active,
    lastLogin: row.last_login ?? undefined,
    createdAt: row.created_at,
  };
}
