import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, Eye, Tag } from "lucide-react";
import BlogImage from "@/components/blog/BlogImage";
import { BlogCard, fmtBlogDate } from "@/components/blog/BlogCard";
import BlogShare from "./BlogShare";
import { blogCategoryLabel, fetchBlogBySlug, fetchBlogPage, type BlogPost } from "@/lib/publicApi";
import { SITE_URL } from "@/lib/config";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string): Promise<BlogPost | null | "error"> {
  try { return await fetchBlogBySlug(slug); } catch { return "error"; }
}

const absolute = (u?: string) => (!u ? undefined : u.startsWith("http") ? u : `${SITE_URL}${u}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await load(slug);
  if (!post || post === "error") return { title: "Blog" };
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  const image = absolute(post.coverImage);
  return {
    title,
    description,
    keywords: post.seoKeywords?.length ? post.seoKeywords : post.tags,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article", title, description, url: `/blog/${post.slug}`,
      publishedTime: post.publishedAt, modifiedTime: post.updatedAt, authors: [post.author?.name].filter(Boolean) as string[],
      images: image ? [{ url: image }] : undefined,
    },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, images: image ? [image] : undefined },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await load(slug);

  if (post === "error") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-brand-black px-4 pt-24 text-center">
        <p className="font-display text-2xl font-bold text-white">This article is temporarily unavailable</p>
        <p className="mt-2 text-sm text-brand-slate">Please refresh the page in a moment.</p>
        <Link href="/blog" className="btn-outline mt-6 py-2.5 text-sm"><ArrowLeft size={14} /> Back to Blog</Link>
      </div>
    );
  }
  if (!post) notFound();

  let related: BlogPost[] = [];
  try {
    related = (await fetchBlogPage({ size: 3, category: post.category, exclude: post.slug })).content;
    if (related.length < 3) {
      const more = (await fetchBlogPage({ size: 6, exclude: post.slug })).content;
      related = [...related, ...more.filter((m) => !related.some((r) => r.id === m.id))].slice(0, 3);
    }
  } catch { /* related posts are optional */ }

  const published = post.publishedAt || post.createdAt;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: absolute(post.coverImage),
    datePublished: published,
    dateModified: post.updatedAt,
    author: { "@type": "Person", name: post.author?.name },
    publisher: { "@type": "EducationalOrganization", name: "Acharya Shree Sudarshan Patna Central School", logo: { "@type": "ImageObject", url: `${SITE_URL}/logo.png` } },
    mainEntityOfPage: `${SITE_URL}/blog/${post.slug}`,
    keywords: post.tags?.join(", "),
  };

  return (
    <article className="min-h-screen bg-brand-black">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {/* Hero */}
      <header className="relative">
        {post.coverImage ? (
          <div className="relative h-[46vh] min-h-[300px] w-full overflow-hidden sm:h-[420px]">
            <BlogImage src={post.coverImage} alt={post.title} eager iconSize={64} />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-black via-brand-black/60 to-brand-black/30" />
          </div>
        ) : (
          <div className="h-32 bg-gradient-to-b from-brand-maroon/40 to-transparent sm:h-40" />
        )}
      </header>

      <div className={post.coverImage ? "container-aspcs relative -mt-36 sm:-mt-44" : "container-aspcs relative pt-6"}>
        <div className="mx-auto max-w-3xl">
          <Link href="/blog" className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-brand-black/60 px-3 py-1.5 text-xs text-brand-slate backdrop-blur transition-colors hover:text-white">
            <ArrowLeft size={14} /> Back to Blog
          </Link>

          <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-brand-slate sm:text-sm">
            <Link href="/blog" className="rounded-full border border-brand-crimson/30 bg-brand-crimson/10 px-3 py-1 text-xs font-semibold text-brand-gold">
              {blogCategoryLabel(post.category)}
            </Link>
            <span className="flex items-center gap-1.5"><Calendar size={14} /> <time dateTime={published}>{fmtBlogDate(published, "long")}</time></span>
            <span className="flex items-center gap-1.5"><Clock size={14} /> {post.readingTime || 1} min read</span>
            <span className="flex items-center gap-1.5"><Eye size={14} /> {(post.views || 0).toLocaleString("en-IN")} views</span>
          </div>

          <h1 className="font-display text-3xl font-black leading-tight text-white sm:text-4xl lg:text-5xl">{post.title}</h1>
          {post.excerpt && <p className="mt-4 text-base leading-relaxed text-brand-slate sm:text-lg">{post.excerpt}</p>}

          <div className="mt-6 flex flex-col gap-4 border-y border-white/10 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              {post.author?.avatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.author.avatar} alt={post.author.name} className="h-11 w-11 rounded-full object-cover" />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-crimson/20 text-sm font-bold text-brand-crimson">
                  {(post.author?.name || "A").charAt(0)}
                </div>
              )}
              <div>
                <p className="text-sm font-semibold text-white">{post.author?.name || "ASPCS"}</p>
                <p className="text-xs text-brand-slate">{post.author?.role || "School Team"}</p>
              </div>
            </div>
            <BlogShare slug={post.slug} title={post.title} />
          </div>

          {/* Content is sanitized by the backend before it is stored. */}
          <div className="blog-prose mt-10" dangerouslySetInnerHTML={{ __html: post.htmlContent || post.content }} />

          {post.tags?.length > 0 && (
            <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-white/10 pt-6">
              <Tag size={14} className="text-brand-slate" />
              {post.tags.map((tag) => (
                <span key={tag} className="rounded-full bg-white/5 px-3 py-1 text-xs text-brand-slate">#{tag}</span>
              ))}
            </div>
          )}
        </div>

        {related.length > 0 && (
          <section className="mx-auto mt-16 max-w-6xl pb-20" aria-labelledby="related-heading">
            <h2 id="related-heading" className="mb-6 font-display text-2xl font-bold text-white">Related Articles</h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((r) => <BlogCard key={r.id} post={r} />)}
            </div>
          </section>
        )}
        {related.length === 0 && <div className="pb-20" />}
      </div>
    </article>
  );
}
