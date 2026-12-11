import { NextResponse } from "next/server";
import { getDataset } from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(getDataset(), {
    headers: { "cache-control": "no-store" },
  });
}
