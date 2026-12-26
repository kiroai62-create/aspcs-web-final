import Link from "next/link";
import { ChevronRight, Clock, Star, Tag } from "lucide-react";
import BlogImage from "@/components/blog/BlogImage";
import { blogCategoryLabel, type BlogPost } from "@/lib/publicApi";

export const fmtBlogDate = (d?: string, month: "short" | "long" = "short") =>
  d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month, year: "numeric" }) : "";

export function FeaturedBlogCard({ post }: { post: BlogPost }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-brand-crimson/30 bg-gradient-to-br from-brand-crimson/10 to-brand-maroon/5 transition-all duration-300 hover:-translate-y-1 hover:border-brand-crimson/60 hover:shadow-2xl hover:shadow-brand-crimson/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-gold"
    >
      <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden">
        <BlogImage src={post.coverImage} alt={post.title} className="transition-transform duration-500 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-black/60 to-transparent" />
        <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-full bg-brand-gold px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-brand-black shadow-lg">
          <Star size={10} fill="currentColor" /> Featured
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] font-medium text-brand-slate">
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 uppercase tracking-wide">{blogCategoryLabel(post.category)}</span>
          <span aria-hidden>•</span>
          <time dateTime={post.publishedAt || post.createdAt}>{fmtBlogDate(post.publishedAt || post.createdAt)}</time>
        </div>
        <h3 className="mb-2 line-clamp-2 font-display text-lg font-bold leading-snug text-white transition-colors group-hover:text-brand-gold">
          {post.title}
        </h3>
        <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-brand-slate">{post.excerpt}</p>
        <div className="flex items-center justify-between border-t border-white/10 pt-3">
          <span className="flex items-center gap-1.5 text-xs text-brand-slate"><Clock size={12} /> {post.readingTime || 1} min read</span>
          <span className="flex items-center gap-1 text-xs font-semibold text-brand-gold transition-all group-hover:gap-2">
            Read more <ChevronRight size={12} strokeWidth={2.5} />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function BlogCard({ post }: { post: BlogPost }) {
  return (
    <Link
      href={`/blog/${post.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-white/5 transition-all duration-300 hover:-translate-y-1 hover:border-brand-crimson/40 hover:shadow-xl hover:shadow-brand-crimson/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-gold"
    >
      <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden">
        <BlogImage src={post.coverImage} alt={post.title} className="transition-transform duration-300 group-hover:scale-105" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2 text-[11px] text-brand-slate">
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-medium uppercase tracking-wide">{blogCategoryLabel(post.category)}</span>
          <span aria-hidden>•</span>
          <time dateTime={post.publishedAt || post.createdAt}>{fmtBlogDate(post.publishedAt || post.createdAt)}</time>
        </div>
        <h3 className="mb-2 line-clamp-2 font-display text-base font-bold leading-snug text-white transition-colors group-hover:text-brand-crimson">
          {post.title}
        </h3>
        <p className="mb-4 line-clamp-2 flex-1 text-sm leading-relaxed text-brand-slate">{post.excerpt}</p>
        <div className="flex items-center justify-between gap-2 border-t border-white/5 pt-3 text-xs text-brand-slate">
          <span className="flex shrink-0 items-center gap-1.5"><Clock size={12} /> {post.readingTime || 1} min read</span>
          {post.tags?.[0] && (
            <span className="flex min-w-0 items-center gap-1 rounded-full bg-white/5 px-2 py-0.5">
              <Tag size={10} className="shrink-0" /> <span className="truncate">{post.tags[0]}</span>
            </span>
          )}
        </div>
        <span className="mt-3 flex items-center gap-1 text-xs font-semibold text-brand-crimson/80 transition-colors group-hover:text-brand-crimson">
          Read article <ChevronRight size={12} strokeWidth={2.5} />
        </span>
      </div>
    </Link>
  );
}

export function BlogCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/5" aria-hidden>
      <div className="aspect-[16/9] animate-pulse bg-white/10" />
      <div className="space-y-3 p-5">
        <div className="h-3 w-1/3 animate-pulse rounded bg-white/10" />
        <div className="h-4 w-4/5 animate-pulse rounded bg-white/10" />
        <div className="h-3 w-full animate-pulse rounded bg-white/5" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-white/5" />
      </div>
    </div>
  );
}
