import { NextResponse } from "next/server";
import { runSheetSync } from "@/lib/sheets/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const result = await runSheetSync();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Google Sheet sync failed." },
      { status: 502 },
    );
  }
}
