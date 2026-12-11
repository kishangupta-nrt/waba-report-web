import { NextResponse } from "next/server";
import { importCsv } from "@/lib/sheets/sync";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ ok: false, error: "Attach a CSV file." }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { ok: false, error: "The CSV is larger than 5 MB." },
        { status: 413 },
      );
    }
    const text = await file.text();
    if (!text.trim()) {
      return NextResponse.json({ ok: false, error: "The CSV file is empty." }, { status: 400 });
    }
    const result = importCsv(text, file.name);
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "CSV import failed." },
      { status: 400 },
    );
  }
}
