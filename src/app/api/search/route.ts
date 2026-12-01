import { NextResponse } from "next/server";
import { searchAll } from "@/lib/search";

export const dynamic = "force-dynamic";

// Beveiligd door src/proxy.ts (alleen met geldige sessie).
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q") ?? "";
  if (q.length > 100) return NextResponse.json({ groups: [] });
  return NextResponse.json({ groups: await searchAll(q) });
}
