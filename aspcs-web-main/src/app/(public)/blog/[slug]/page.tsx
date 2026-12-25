"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Calendar,
  Clock,
  User,
  Tag,
  Share2,
  ArrowLeft,
  TrendingUp,
  Loader2,
  Facebook,
  Twitter,
  Linkedin,
  Link2,
  Star,
} from "lucide-react";
import Link from "next/link";
import { getBlogBySlug, getLatestBlogs, type BlogPost } from "@/lib/publicApi";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";

export default function BlogPostPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;

  const [post, setPost] = useState<BlogPost | null>(null);
  const [related, setRelated] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!slug || !mounted) return;
    setLoading(true);
    Promise.all([getBlogBySlug(slug), getLatestBlogs(3)])
      .then(([p, r]) => {
        if (!p) {
          router.push("/blog");
          return;
        }
        setPost(p);
        setRelated(r.filter((b) => b.slug !== slug));
        setLoading(false);

        // Increment view count (silent)
        if (typeof window !== "undefined") {
          fetch(
            `${process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://aspcs-backend-production.up.railway.app/api/v1"}/blog/public/slug/${slug}/view`,
            { method: "POST" }
          ).catch(() => {});
        }
      })
      .catch(async () => {
        // Fallback to mock data
        console.warn("API not available, using mock blog data");
        const { getMockBlogBySlug, getMockLatestBlogs } = await import("@/lib/mockBlogData");
        const mockPost = getMockBlogBySlug(slug);
        if (!mockPost) {
          router.push("/blog");
          setLoading(false);
          return;
        }
        const mockRelated = getMockLatestBlogs(3);
        setPost(mockPost as any);
        setRelated(mockRelated.filter((b: any) => b.slug !== slug) as any[]);
        setLoading(false);
      });
  }, [slug, router, mounted]);

  const fmt = (d: string) =>
    new Date(d).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

  const shareUrl = typeof window !== "undefined" ? window.location.href : "";
  const shareTitle = post?.title ?? "";

  const handleShare = (platform: string) => {
    const urls: Record<string, string> = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareTitle)}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
    };
    if (urls[platform]) {
      window.open(urls[platform], "_blank", "width=600,height=400");
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    toast.success("Link copied to clipboard!");
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-brand-black flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-brand-crimson" />
      </main>
    );
  }

  if (!post) return null;

  return (
    <main className="min-h-screen bg-brand-black">
      {/* Back Button */}
      <div className="border-b border-brand-crimson/20">
        <div className="container mx-auto px-4 py-4">
          <Link
            href="/blog"
            className="inline-flex items-center gap-2 text-sm text-brand-slate transition-colors hover:text-white"
          >
            <ArrowLeft size={16} /> Back to Blog
          </Link>
        </div>
      </div>

      {/* Hero Section */}
      {post.coverImage && (
        <div className="relative h-[400px] overflow-hidden">
          <img
            src={post.coverImage}
            alt={post.title}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brand-black via-brand-black/50 to-transparent" />
        </div>
      )}

      {/* Content */}
      <div className="container mx-auto px-4 py-10">
        <div className="mx-auto max-w-4xl">
          {/* Meta */}
          <div className="mb-6 flex flex-wrap items-center gap-3 text-sm text-brand-slate">
            <span className="rounded-full border border-brand-crimson/30 bg-brand-crimson/10 px-3 py-1 text-xs font-semibold text-brand-gold">
              {post.category.replace(/_/g, " ")}
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar size={14} /> {fmt(post.publishedAt || post.createdAt)}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock size={14} /> {post.readingTime} min read
            </span>
            <span className="flex items-center gap-1.5">
              <TrendingUp size={14} /> {post.views || 0} views
            </span>
          </div>

          {/* Title */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-display text-3xl font-black text-white md:text-4xl lg:text-5xl"
          >
            {post.title}
          </motion.h1>

          {/* Excerpt */}
          {post.excerpt && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="mt-4 text-lg leading-relaxed text-brand-slate"
            >
              {post.excerpt}
            </motion.p>
          )}

          {/* Author */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mt-6 flex items-center gap-3 border-y border-white/10 py-4"
          >
            {post.author.avatar ? (
              <img
                src={post.author.avatar}
                alt={post.author.name}
                className="h-12 w-12 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-crimson/20 text-sm font-bold text-brand-crimson">
                {post.author.name.charAt(0)}
              </div>
            )}
            <div>
              <p className="font-semibold text-white">{post.author.name}</p>
              <p className="text-xs text-brand-slate">{post.author.role}</p>
            </div>
          </motion.div>

          {/* Share Buttons */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="my-6 flex items-center gap-3"
          >
            <span className="text-sm font-medium text-brand-slate">Share:</span>
            <button
              onClick={() => handleShare("facebook")}
              className="rounded-lg border border-white/10 p-2 text-brand-slate transition-colors hover:border-blue-500 hover:text-blue-500"
              title="Share on Facebook"
            >
              <Facebook size={16} />
            </button>
            <button
              onClick={() => handleShare("twitter")}
              className="rounded-lg border border-white/10 p-2 text-brand-slate transition-colors hover:border-sky-500 hover:text-sky-500"
              title="Share on Twitter"
            >
              <Twitter size={16} />
            </button>
            <button
              onClick={() => handleShare("linkedin")}
              className="rounded-lg border border-white/10 p-2 text-brand-slate transition-colors hover:border-blue-600 hover:text-blue-600"
              title="Share on LinkedIn"
            >
              <Linkedin size={16} />
            </button>
            <button
              onClick={copyLink}
              className="rounded-lg border border-white/10 p-2 text-brand-slate transition-colors hover:border-brand-gold hover:text-brand-gold"
              title="Copy link"
            >
              <Link2 size={16} />
            </button>
          </motion.div>

          {/* Content */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="prose prose-invert prose-lg mt-10 max-w-none"
            dangerouslySetInnerHTML={{ __html: post.htmlContent || post.content }}
          />

          {/* Tags */}
          {post.tags.length > 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-10 border-t border-white/10 pt-6"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Tag size={14} className="text-brand-slate" />
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-white/5 px-3 py-1 text-xs text-brand-slate"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </motion.div>
          )}

          {/* Related Posts */}
          {related.length > 0 && (
            <div className="mt-16">
              <h2 className="mb-6 font-display text-2xl font-bold text-white">
                Related Articles
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((r) => (
                  <Link
                    key={r.id}
                    href={`/blog/${r.slug}`}
                    className="group overflow-hidden rounded-2xl border border-white/8 bg-white/3 transition-all hover:border-brand-crimson/30 hover:-translate-y-1"
                  >
                    {r.coverImage && (
                      <img
                        src={r.coverImage}
                        alt={r.title}
                        className="h-32 w-full object-cover transition-transform group-hover:scale-105"
                      />
                    )}
                    <div className="p-4">
                      <p className="mb-1 text-[10px] text-brand-slate">
                        {r.category.replace(/_/g, " ")}
                      </p>
                      <h3 className="font-display text-sm font-bold text-white transition-colors group-hover:text-brand-crimson">
                        {r.title}
                      </h3>
                      <p className="mt-1 text-xs text-brand-slate">
                        {r.readingTime} min read
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx global>{`
        .prose {
          color: white;
        }
        .prose h1,
        .prose h2,
        .prose h3,
        .prose h4,
        .prose h5,
        .prose h6 {
          color: white;
          font-weight: bold;
          margin-top: 2em;
          margin-bottom: 1em;
        }
        .prose h1 {
          font-size: 2.25em;
        }
        .prose h2 {
          font-size: 1.875em;
        }
        .prose h3 {
          font-size: 1.5em;
        }
        .prose p {
          margin-top: 1.25em;
          margin-bottom: 1.25em;
          line-height: 1.75;
          color: rgba(255, 255, 255, 0.8);
        }
        .prose a {
          color: #d4af37;
          text-decoration: underline;
          transition: color 0.2s;
        }
        .prose a:hover {
          color: #f5d978;
        }
        .prose ul,
        .prose ol {
          margin-top: 1.25em;
          margin-bottom: 1.25em;
          padding-left: 1.625em;
        }
        .prose li {
          margin-top: 0.5em;
          margin-bottom: 0.5em;
          color: rgba(255, 255, 255, 0.8);
        }
        .prose img {
          margin-top: 2em;
          margin-bottom: 2em;
          border-radius: 1rem;
          max-width: 100%;
          height: auto;
        }
        .prose blockquote {
          border-left: 4px solid #d4af37;
          padding-left: 1em;
          margin: 1.5em 0;
          font-style: italic;
          color: rgba(255, 255, 255, 0.7);
        }
        .prose pre {
          background: rgba(255, 255, 255, 0.05);
          padding: 1.25em;
          border-radius: 0.75rem;
          overflow-x: auto;
          margin: 1.5em 0;
        }
        .prose code {
          background: rgba(255, 255, 255, 0.1);
          padding: 0.25em 0.5em;
          border-radius: 0.375rem;
          font-size: 0.875em;
          font-family: monospace;
        }
        .prose strong {
          color: white;
          font-weight: 600;
        }
        .prose em {
          font-style: italic;
        }
      `}</style>
    </main>
  );
}
