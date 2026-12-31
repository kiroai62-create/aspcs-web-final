import type { NextConfig } from "next";

// Backend origin (without /api/v1), from BACKEND_URL or NEXT_PUBLIC_API_BASE_URL.
const BACKEND = (process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_BASE_URL || "")
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api\/v1$/, "");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com", pathname: "/**" },
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      { protocol: "https", hostname: "**.up.railway.app", pathname: "/**" },
    ],
    formats: ["image/avif", "image/webp"],
  },

  // /api/v1/* and /uploads/* are proxied to the backend at runtime by
  // src/app/api/v1/[...path]/route.ts and src/app/uploads/[...path]/route.ts.
  // On Vercel, functions cap request/response bodies at 4.5 MB, so there the
  // proxy is done by Vercel's edge rewrites instead (no size limit, no cold start).
  async rewrites() {
    if (!process.env.VERCEL || !/^https?:\/\//.test(BACKEND)) return [];
    return {
      beforeFiles: [
        { source: "/api/v1/:path*", destination: `${BACKEND}/api/v1/:path*` },
        { source: "/uploads/:path*", destination: `${BACKEND}/uploads/:path*` },
      ],
      afterFiles: [],
      fallback: [],
    };
  },

  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },

  compiler: {
    removeConsole: process.env.NODE_ENV === "production" ? { exclude: ["error", "warn"] } : false,
  },
};

export default nextConfig;
