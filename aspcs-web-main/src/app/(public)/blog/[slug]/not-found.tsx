import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function BlogNotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-black px-4 pt-24 text-center">
      <p className="font-display text-6xl font-black text-brand-crimson">404</p>
      <h1 className="mt-3 font-display text-2xl font-bold text-white">Article not found</h1>
      <p className="mt-2 max-w-md text-sm text-brand-slate">This article may have been moved or unpublished.</p>
      <Link href="/blog" className="btn-primary mt-6 py-2.5 text-sm"><ArrowLeft size={14} /> Browse all articles</Link>
    </div>
  );
}
