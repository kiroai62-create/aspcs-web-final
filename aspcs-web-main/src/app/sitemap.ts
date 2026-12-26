import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";
import { fetchBlogPage } from "@/lib/publicApi";

export const dynamic = "force-dynamic";

const STATIC = [
  "", "/about", "/about/chairman", "/academics", "/admissions", "/blog", "/careers", "/contact", "/events",
  "/gallery", "/mandatory-disclosure", "/notices", "/tc-request", "/virtual-tour",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = STATIC.map((p) => ({
    url: `${SITE_URL}${p}`, lastModified: now, changeFrequency: p === "" || p === "/notices" ? "daily" : "weekly", priority: p === "" ? 1 : 0.7,
  }));
  try {
    const posts = (await fetchBlogPage({ size: 50 })).content;
    for (const post of posts) {
      pages.push({ url: `${SITE_URL}/blog/${post.slug}`, lastModified: new Date(post.updatedAt), changeFrequency: "monthly", priority: 0.6 });
    }
  } catch { /* backend unavailable at build time: static pages only */ }
  return pages;
}
