"use client";

import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import AdminSidebar from "@/components/admin/AdminSidebar";
import { useAuthStore } from "@/store/authStore";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mounted, setMounted]         = useState(false);
  const router   = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);
  const role = user?.role;

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => { setSidebarOpen(false); }, [pathname]);

  useEffect(() => {
    if (mounted && !isAuthenticated && pathname !== "/admin/login") {
      router.push("/admin/login");
    }
  }, [mounted, isAuthenticated, pathname, router]);

  // Teachers are scoped to the Progress Reports module only. Any other
  // /admin/* route (dashboard, students, fees, etc.) redirects them back,
  // except change-password and the student import tool — both are
  // explicitly available to every authenticated role regardless of scope.
  useEffect(() => {
    if (mounted && isAuthenticated && role === "TEACHER" &&
        pathname !== "/admin/login" &&
        pathname !== "/admin/change-password" &&
        pathname !== "/admin/students/import" &&
        !pathname.startsWith("/admin/progress-reports")) {
      router.push("/admin/progress-reports");
    }
  }, [mounted, isAuthenticated, role, pathname, router]);

  // Show login page without layout
  if (pathname === "/admin/login") return <div className="dark">{children}</div>;

  if (!mounted || !isAuthenticated) {
    return (
      <div className="dark flex min-h-screen items-center justify-center bg-brand-black">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-crimson border-t-transparent" />
      </div>
    );
  }

  return (
    // `dark` switches the shared CSS variables (cards, inputs, text) to the dark
    // palette, so every admin page renders light text on the dark background.
    <div className="dark flex h-[100dvh] overflow-hidden bg-brand-black text-[var(--text-primary)]">

      {/* Desktop Sidebar */}
      <div className="hidden w-64 shrink-0 lg:block">
        <AdminSidebar />
      </div>

      {/* Mobile Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 z-40 bg-black/60 lg:hidden"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] lg:hidden"
            >
              <AdminSidebar onClose={() => setSidebarOpen(false)} />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-brand-crimson/15 bg-brand-black px-4 sm:px-6">
          <button
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 text-brand-slate hover:text-white lg:hidden"
          >
            <Menu size={17} />
          </button>
          <div className="ml-auto flex min-w-0 items-center gap-3">
            <span className="hidden truncate text-xs text-brand-slate sm:block">
              {user?.name} · {user?.role?.replace("_", " ")}
            </span>
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-brand-slate transition-all hover:border-brand-gold/30 hover:text-brand-gold"
            >
              View Website ↗
            </a>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
