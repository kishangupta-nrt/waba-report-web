import { NextResponse } from "next/server";
import { getDataset } from "@/lib/data";
import { seedDatabase } from "@/lib/seed";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  seedDatabase({ reset: true });
  return NextResponse.json({ ok: true, dataset: getDataset() });
}
