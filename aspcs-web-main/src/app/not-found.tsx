import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-brand-black px-4 text-center">
      <p className="font-display text-7xl font-black text-brand-crimson">404</p>
      <h1 className="mt-3 font-display text-2xl font-bold text-white">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-brand-slate">The page you are looking for does not exist or has been moved.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className="btn-primary py-2.5 text-sm">Go to Home</Link>
        <Link href="/contact" className="btn-outline py-2.5 text-sm">Contact Us</Link>
      </div>
    </div>
  );
}
