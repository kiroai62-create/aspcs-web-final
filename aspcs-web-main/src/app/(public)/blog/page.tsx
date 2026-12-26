import type { Metadata } from "next";
import { TrendingUp } from "lucide-react";
import BlogListClient from "./BlogListClient";

export const metadata: Metadata = {
  title: "Blog - News, Achievements & Parenting Tips",
  description:
    "Latest news, student achievements, event highlights, academic updates and parenting tips from Acharya Shree Sudarshan Patna Central School.",
  alternates: { canonical: "/blog" },
  openGraph: { title: "ASPCS Blog", description: "News, achievements and insights from ASPCS Patna.", url: "/blog", type: "website" },
};

export default function BlogPage() {
  return (
    <div className="min-h-screen bg-brand-black">
      <section className="relative overflow-hidden border-b border-brand-crimson/20 bg-gradient-to-b from-brand-maroon/30 to-transparent pb-14 pt-32 sm:pt-36">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_-10%,rgba(107,15,26,0.6),transparent)]" />
        <div className="container-aspcs relative text-center">
          <span className="section-eyebrow mb-5 inline-flex"><TrendingUp size={12} /> School Blog</span>
          <h1 className="font-display text-3xl font-black text-white sm:text-4xl md:text-5xl">Latest News &amp; Articles</h1>
          <p className="mx-auto mt-4 max-w-xl text-sm text-brand-slate sm:text-base">
            Stay updated with school news, educational insights, achievements, and announcements.
          </p>
        </div>
      </section>
      <BlogListClient />
    </div>
  );
}
