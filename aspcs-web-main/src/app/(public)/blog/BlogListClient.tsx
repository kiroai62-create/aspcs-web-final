"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2, RefreshCw, Search, Star, X } from "lucide-react";
import { BlogCard, BlogCardSkeleton, FeaturedBlogCard } from "@/components/blog/BlogCard";
import {
  BLOG_CATEGORY_LABELS, fetchBlogCategoryCounts, fetchBlogPage, fetchFeaturedBlogs, type BlogPost,
} from "@/lib/publicApi";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 9;

export default function BlogListClient() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [featured, setFeatured] = useState<BlogPost[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("ALL");
  const reqId = useRef(0);

  // Debounced search.
  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  // Featured posts + category counts (once).
  useEffect(() => {
    fetchFeaturedBlogs().then(setFeatured).catch(() => setFeatured([]));
    fetchBlogCategoryCounts()
      .then((rows) => setCounts(Object.fromEntries(rows.map((r) => [r.category, r.count]))))
      .catch(() => undefined);
  }, []);

  const load = useCallback(async (nextPage: number) => {
    const id = ++reqId.current;
    if (nextPage === 0) setLoading(true); else setLoadingMore(true);
    setError(false);
    try {
      const res = await fetchBlogPage({ page: nextPage, size: PAGE_SIZE, category, q: query });
      if (id !== reqId.current) return; // a newer request superseded this one
      setPosts((prev) => (nextPage === 0 ? res.content : [...prev, ...res.content]));
      setPage(nextPage);
      setHasMore(!res.last);
      setTotal(res.totalElements);
    } catch {
      if (id === reqId.current) setError(true);
    } finally {
      if (id === reqId.current) { setLoading(false); setLoadingMore(false); }
    }
  }, [category, query]);

  useEffect(() => { load(0); }, [load]);

  const allCount = Object.values(counts).reduce((a, b) => a + b, 0);
  const showFeatured = category === "ALL" && !query && featured.length > 0;
  const chips = ["ALL", ...Object.keys(BLOG_CATEGORY_LABELS).filter((c) => !Object.keys(counts).length || counts[c])];

  return (
    <div className="container-aspcs py-10 sm:py-12">
      {showFeatured && (
        <section className="mb-12" aria-labelledby="featured-heading">
          <div className="mb-6 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-gold/20">
              <Star size={16} className="text-brand-gold" fill="currentColor" />
            </div>
            <h2 id="featured-heading" className="font-display text-xl font-bold text-white">Featured Articles</h2>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.slice(0, 3).map((post) => <FeaturedBlogCard key={post.id} post={post} />)}
          </div>
        </section>
      )}

      {/* Search & filters */}
      <div className="mb-5">
        <label htmlFor="blog-search" className="sr-only">Search articles</label>
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-brand-slate" />
          <input
            id="blog-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search articles by title, topic or tag..."
            className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-10 text-sm text-white placeholder:text-white/30 outline-none transition-colors focus:border-brand-crimson/50 [&::-webkit-search-cancel-button]:hidden"
          />
          {search && (
            <button onClick={() => setSearch("")} aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-brand-slate hover:text-white">
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="-mx-4 mb-8 overflow-x-auto px-4 pb-1 sm:mx-0 sm:overflow-visible sm:px-0" role="tablist" aria-label="Filter by category">
        <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
          {chips.map((c) => {
            const n = c === "ALL" ? allCount : counts[c];
            return (
              <button
                key={c}
                role="tab"
                aria-selected={category === c}
                onClick={() => setCategory(c)}
                className={cn(
                  "whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
                  category === c ? "bg-brand-crimson text-white" : "bg-white/5 text-brand-slate hover:bg-white/10 hover:text-white"
                )}
              >
                {c === "ALL" ? "All" : BLOG_CATEGORY_LABELS[c]}
                {n ? <span className="ml-1.5 opacity-60">{n}</span> : null}
              </button>
            );
          })}
        </div>
      </div>

      {!loading && !error && (query || category !== "ALL") && (
        <p className="mb-5 text-sm text-brand-slate" aria-live="polite">
          {total} {total === 1 ? "article" : "articles"} found
          {query && <> for <span className="text-white">&ldquo;{query}&rdquo;</span></>}
        </p>
      )}

      {loading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <BlogCardSkeleton key={i} />)}
        </div>
      ) : error && posts.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-white/10 bg-white/[0.03] px-6 py-20 text-center">
          <AlertCircle size={32} className="mb-3 text-brand-crimson" />
          <p className="font-semibold text-white">Articles could not be loaded</p>
          <p className="mt-1 text-sm text-brand-slate">Please check your connection and try again.</p>
          <button onClick={() => load(0)} className="btn-primary mt-6 py-2.5 text-sm"><RefreshCw size={14} /> Try again</button>
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] px-6 py-20 text-center">
          <p className="font-semibold text-white">No articles found</p>
          <p className="mt-1 text-sm text-brand-slate">
            {query || category !== "ALL" ? "Try a different search or category." : "New articles will appear here soon."}
          </p>
          {(query || category !== "ALL") && (
            <button onClick={() => { setSearch(""); setCategory("ALL"); }} className="btn-outline mt-6 py-2 text-xs">Clear filters</button>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => <BlogCard key={post.id} post={post} />)}
          </div>
          {hasMore && (
            <div className="mt-10 flex justify-center">
              <button onClick={() => load(page + 1)} disabled={loadingMore} className="btn-outline py-2.5 text-sm">
                {loadingMore ? <><Loader2 size={14} className="animate-spin" /> Loading...</> : "Load more articles"}
              </button>
            </div>
          )}
          {error && posts.length > 0 && (
            <p className="mt-6 text-center text-sm text-red-400">Could not load more articles. <button className="underline" onClick={() => load(page + 1)}>Retry</button></p>
          )}
        </>
      )}
    </div>
  );
}
