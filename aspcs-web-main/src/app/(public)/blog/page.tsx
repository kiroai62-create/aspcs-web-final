"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Search, Calendar, Clock, TrendingUp, Tag, ChevronRight, Loader2, Star } from "lucide-react";
import Link from "next/link";
import { getPublishedBlogs, getFeaturedBlogs, type BlogPost } from "@/lib/publicApi";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  "ALL",
  "SCHOOL_NEWS",
  "EDUCATION",
  "ACHIEVEMENTS",
  "TIPS_ADVICE",
  "ANNOUNCEMENTS",
  "EVENTS_HIGHLIGHTS",
  "ACADEMICS",
  "PARENTING",
];

export default function BlogPage() {
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [featured, setFeatured] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("ALL");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    Promise.all([getPublishedBlogs(0, 50), getFeaturedBlogs()])
      .then(([all, feat]) => {
        setBlogs(all);
        setFeatured(feat);
        setLoading(false);
      })
      .catch(async () => {
        // Fallback to mock data
        console.warn("API not available, using mock blog data");
        const { getMockPublishedBlogs, getMockFeaturedBlogs } = await import("@/lib/mockBlogData");
        const mockAll = getMockPublishedBlogs(0, 50);
        const mockFeat = getMockFeaturedBlogs();
        setBlogs(mockAll.content as any[]);
        setFeatured(mockFeat as any[]);
        setLoading(false);
      });
  }, [mounted]);

  const filtered = blogs.filter((b) => {
    const matchSearch = !search || b.title.toLowerCase().includes(search.toLowerCase());
    const matchCategory = category === "ALL" || b.category === category;
    return matchSearch && matchCategory;
  });

  const fmt = (d: string) =>
    new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  return (
    <main className="min-h-screen bg-brand-black">
      {/* Header */}
      <section className="relative border-b border-brand-crimson/20 bg-gradient-to-b from-brand-maroon/20 to-transparent py-16">
        <div className="container mx-auto px-4 text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-crimson/30 bg-brand-crimson/10 px-4 py-2">
            <TrendingUp size={14} className="text-brand-gold" />
            <span className="text-xs font-semibold uppercase tracking-widest text-brand-gold">
              School Blog
            </span>
          </div>
          <h1 className="font-display text-4xl font-black text-white md:text-5xl">
            Latest News & Articles
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-brand-slate">
            Stay updated with school news, educational insights, achievements, and announcements.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-10">
        {loading ? (
          <div className="flex items-center justify-center py-32">
            <Loader2 size={28} className="animate-spin text-brand-crimson" />
          </div>
        ) : (
          <>
            {/* Featured Posts */}
            {featured.length > 0 && (
              <div className="mb-12">
                <div className="mb-6 flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-gold/20">
                    <Star size={16} className="text-brand-gold" fill="currentColor" />
                  </div>
                  <h2 className="font-display text-xl font-bold text-white">
                    Featured Articles
                  </h2>
                </div>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {featured.slice(0, 3).map((post) => (
                    <Link
                      key={post.id}
                      href={`/blog/${post.slug}`}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-brand-crimson/30 bg-gradient-to-br from-brand-crimson/10 to-brand-maroon/5 backdrop-blur-sm transition-all hover:border-brand-crimson/60 hover:-translate-y-2 hover:shadow-2xl hover:shadow-brand-crimson/20"
                    >
                      {post.coverImage && (
                        <div className="relative h-52 w-full flex-shrink-0 overflow-hidden">
                          <img
                            src={post.coverImage}
                            alt={post.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-brand-black/60 to-transparent" />
                          <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-brand-gold px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-brand-black shadow-lg">
                            <Star size={10} fill="currentColor" />
                            Featured
                          </div>
                        </div>
                      )}
                      <div className="flex flex-1 flex-col p-5">
                        <div className="mb-2 flex flex-wrap items-center gap-2 text-[10px] font-medium text-brand-slate">
                          <span className="rounded-full bg-white/10 px-2.5 py-0.5 uppercase tracking-wide">
                            {post.category.replace(/_/g, " ")}
                          </span>
                          <span>•</span>
                          <span>{fmt(post.publishedAt || post.createdAt)}</span>
                        </div>
                        <h3 className="mb-2 font-display text-lg font-bold leading-snug text-white transition-colors group-hover:text-brand-gold">
                          {post.title}
                        </h3>
                        <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-brand-slate">
                          {post.excerpt}
                        </p>
                        <div className="flex items-center justify-between border-t border-white/10 pt-3">
                          <span className="flex items-center gap-1.5 text-xs text-brand-slate">
                            <Clock size={12} strokeWidth={2} />
                            {post.readingTime} min read
                          </span>
                          <span className="flex items-center gap-1 text-xs font-semibold text-brand-gold transition-all group-hover:gap-2">
                            Read more <ChevronRight size={12} strokeWidth={2.5} />
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Search & Filters */}
            <div className="mb-6 flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[250px]">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-slate" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search articles..."
                  className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-white/25 outline-none focus:border-brand-crimson/50"
                />
              </div>
            </div>

            <div className="mb-6 flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
                    category === c
                      ? "bg-brand-crimson text-white"
                      : "bg-white/5 text-brand-slate hover:bg-white/10"
                  )}
                >
                  {c.replace(/_/g, " ")}
                </button>
              ))}
            </div>

            {/* Blog Grid */}
            {filtered.length === 0 ? (
              <div className="rounded-3xl border border-white/8 bg-white/3 py-24 text-center text-brand-slate">
                No articles found.
              </div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((post, i) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="h-full"
                  >
                    <Link
                      href={`/blog/${post.slug}`}
                      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm transition-all hover:border-brand-crimson/40 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-crimson/10"
                    >
                      {post.coverImage ? (
                        <div className="relative h-48 w-full flex-shrink-0 overflow-hidden">
                          <img
                            src={post.coverImage}
                            alt={post.title}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                      ) : (
                        <div className="flex h-48 w-full flex-shrink-0 items-center justify-center bg-gradient-to-br from-brand-maroon/30 to-brand-crimson/10">
                          <TrendingUp size={40} className="text-brand-crimson/40" />
                        </div>
                      )}

                      <div className="flex flex-1 flex-col p-5">
                        <div className="mb-2 flex flex-wrap items-center gap-2 text-[10px] text-brand-slate">
                          <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-medium uppercase tracking-wide">
                            {post.category.replace(/_/g, " ")}
                          </span>
                          <span>•</span>
                          <span>{fmt(post.publishedAt || post.createdAt)}</span>
                        </div>

                        <h3 className="mb-2 font-display text-base font-bold leading-snug text-white transition-colors group-hover:text-brand-crimson">
                          {post.title}
                        </h3>

                        <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-brand-slate">
                          {post.excerpt}
                        </p>

                        <div className="flex items-center justify-between border-t border-white/5 pt-3 text-xs text-brand-slate">
                          <span className="flex items-center gap-1.5">
                            <Clock size={12} strokeWidth={2} />
                            {post.readingTime} min read
                          </span>
                          {post.tags && post.tags.length > 0 && (
                            <span className="flex items-center gap-1 rounded-full bg-white/5 px-2 py-0.5">
                              <Tag size={10} />
                              {post.tags[0]}
                            </span>
                          )}
                        </div>

                        <div className="mt-3 flex items-center gap-1 text-xs font-semibold text-brand-crimson/70 transition-colors group-hover:text-brand-crimson">
                          Read article <ChevronRight size={12} strokeWidth={2.5} />
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
