import type { Metadata, Viewport } from "next";
import { Toaster } from "react-hot-toast";
import "@/styles/globals.css";

// Fonts are loaded through the Google Fonts CSS import in src/styles/globals.css.
// Keeping font setup in CSS avoids the Next.js/Turbopack next/font build-resolution error.

// ─── Metadata ─────────────────────────────────────────────────────────────
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
 title: {
  default: "Acharya Shree Sudarshan Patna Central School | Best CBSE School in Patna",
  template: "%s | ASPCS",
},
  description:
    "ASPCS is a forward-thinking educational institution providing world-class education with a focus on creativity, technology, and holistic development.",
  keywords: [
    "ASPCS",
    "school",
    "education",
    "admissions",
    "creative sciences",
    "primary school",
    "secondary school",
    "quality education",
  ],
  authors: [{ name: "ASPCS" }],
  creator: "ASPCS",

  openGraph: {
    type: "website",
    locale: "en_IN",
    url: process.env.NEXT_PUBLIC_APP_URL,
    siteName: "ASPCS",
    title: "ASPCS — A Premier School of Creative Sciences",
    description:
      "ASPCS is a forward-thinking educational institution providing world-class education.",
    images: [
      {
        url: "/images/school-building.jpg",
        width: 1200,
        height: 630,
        alt: "ASPCS School",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",
    title: "Acharya Shree Sudarshan Patna Central School",
    description:
  "Acharya Shree Sudarshan Patna Central School (ASPCS), Patna, provides CBSE education with excellence in academics, sports, technology, and holistic development.",
    images: ["/images/school-building.jpg"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  },

  manifest: "/site.webmanifest",

  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png" }],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FAF7F0" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1B3E" },
  ],
  width: "device-width",
  initialScale: 1,
};

// ─── Root Layout ───────────────────────────────────────────────────────────
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-body antialiased">
        {children}

        {/* ─── Toast Notifications ───────────────────────────────── */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "var(--brand-maroon-dark)",
              color: "#FAF7F0",
              border: "1px solid rgba(201,168,76,0.3)",
              borderRadius: "12px",
              fontFamily: "var(--font-dm-sans)",
            },
            success: {
              iconTheme: {
                primary: "#C9A84C",
                secondary: "#0B1B3E",
              },
            },
          }}
        />
      </body>
    </html>
  );
}