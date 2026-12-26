// Runtime proxy to the backend. BACKEND_URL is read on every request, so it
// can be added or changed on Railway without rebuilding the frontend.
import type { NextRequest } from "next/server";
import { backendOrigin } from "@/lib/config";

const HOP = new Set(["connection", "keep-alive", "transfer-encoding", "te", "trailer", "upgrade", "host", "content-length", "accept-encoding", "expect"]);

export async function proxy(req: NextRequest, prefix: string, path: string[]) {
  const url = `${backendOrigin()}${prefix}/${path.map(encodeURIComponent).join("/")}${req.nextUrl.search}`;
  const headers = new Headers();
  req.headers.forEach((v, k) => { if (!HOP.has(k.toLowerCase())) headers.set(k, v); });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip");
  if (ip) headers.set("x-forwarded-for", ip);

  const hasBody = !["GET", "HEAD"].includes(req.method);
  try {
    const res = await fetch(url, {
      method: req.method,
      headers,
      // Buffered (uploads are capped at 10 MB by the backend); streaming
      // request bodies through fetch can stall multipart uploads.
      body: hasBody ? await req.arrayBuffer() : undefined,
      redirect: "manual",
      cache: "no-store",
    });
    const out = new Headers();
    res.headers.forEach((v, k) => { if (!HOP.has(k.toLowerCase()) && k.toLowerCase() !== "content-encoding") out.set(k, v); });
    return new Response(res.body, { status: res.status, headers: out });
  } catch (err) {
    console.error(`[proxy] cannot reach backend at ${backendOrigin()}:`, (err as Error).message);
    return Response.json(
      {
        data: null,
        success: false,
        message: process.env.BACKEND_URL || process.env.NEXT_PUBLIC_API_BASE_URL
          ? "The server is starting or unreachable. Please try again in a moment."
          : "BACKEND_URL is not set on the frontend service.",
        timestamp: new Date().toISOString(),
      },
      { status: 502 }
    );
  }
}
