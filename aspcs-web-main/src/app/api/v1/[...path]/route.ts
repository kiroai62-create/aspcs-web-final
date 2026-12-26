import type { NextRequest } from "next/server";
import { proxy } from "@/lib/server/proxy";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ path: string[] }> };
const handle = async (req: NextRequest, { params }: Ctx) => proxy(req, "/api/v1", (await params).path);

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE, handle as HEAD, handle as OPTIONS };
