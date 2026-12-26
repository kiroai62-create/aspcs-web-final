"use client";

import { useEffect } from "react";
import { Facebook, Link2, Linkedin, Twitter } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import toast from "react-hot-toast";
import { API_BASE } from "@/lib/config";

/** Share buttons + one view count per browser session. */
export default function BlogShare({ slug, title }: { slug: string; title: string }) {
  useEffect(() => {
    const key = `aspcs-viewed-${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch { /* storage disabled */ }
    fetch(`${API_BASE}/blog/public/slug/${encodeURIComponent(slug)}/view`, { method: "POST" }).catch(() => undefined);
  }, [slug]);

  const url = () => window.location.href;
  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer,width=640,height=520");

  const share = async () => {
    if (navigator.share) {
      try { await navigator.share({ title, url: url() }); return; } catch { /* cancelled */ }
    }
    try { await navigator.clipboard.writeText(url()); toast.success("Link copied to clipboard"); }
    catch { toast.error("Could not copy the link"); }
  };

  const btn = "flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-brand-slate transition-colors";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm font-medium text-brand-slate">Share:</span>
      <button className={`${btn} hover:border-green-500 hover:text-green-500`} aria-label="Share on WhatsApp"
        onClick={() => open(`https://wa.me/?text=${encodeURIComponent(`${title} ${url()}`)}`)}><FaWhatsapp size={16} /></button>
      <button className={`${btn} hover:border-blue-500 hover:text-blue-500`} aria-label="Share on Facebook"
        onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url())}`)}><Facebook size={16} /></button>
      <button className={`${btn} hover:border-sky-500 hover:text-sky-500`} aria-label="Share on X (Twitter)"
        onClick={() => open(`https://twitter.com/intent/tweet?url=${encodeURIComponent(url())}&text=${encodeURIComponent(title)}`)}><Twitter size={16} /></button>
      <button className={`${btn} hover:border-blue-600 hover:text-blue-600`} aria-label="Share on LinkedIn"
        onClick={() => open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url())}`)}><Linkedin size={16} /></button>
      <button className={`${btn} hover:border-brand-gold hover:text-brand-gold`} aria-label="Copy link" onClick={share}><Link2 size={16} /></button>
    </div>
  );
}
