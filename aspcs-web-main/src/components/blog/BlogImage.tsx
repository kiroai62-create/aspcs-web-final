"use client";

import { useState } from "react";
import { TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";

/** Cover image with a branded placeholder when the URL is missing or broken. */
export default function BlogImage({ src, alt, className, iconSize = 40, eager = false }: {
  src?: string; alt: string; className?: string; iconSize?: number; eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className={cn("flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-maroon/40 to-brand-crimson/10", className)}>
        <TrendingUp size={iconSize} className="text-brand-crimson/40" aria-hidden />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
