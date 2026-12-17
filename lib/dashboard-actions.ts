import { num } from "@/lib/format";

export async function syncFromSheet(): Promise<string> {
  const response = await fetch("/api/sync", { method: "POST" });
  const json = await response.json();
  if (!response.ok || !json.ok) {
    throw new Error(json.error ?? "Google Sheet sync failed.");
  }
  const warning = json.warnings?.length ? ` · ${json.warnings.length} warning(s)` : "";
  return `Synced ${num(json.rowsApplied)} rows from Google Sheets${warning}.`;
}

export async function importCsvFile(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const response = await fetch("/api/import", { method: "POST", body });
  const json = await response.json();
  if (!response.ok || !json.ok) throw new Error(json.error ?? "CSV import failed.");
  return `Imported ${num(json.rowsApplied)} rows from ${file.name}.`;
}

export async function resetSampleDataset(): Promise<string> {
  const response = await fetch("/api/reset", { method: "POST" });
  if (!response.ok) throw new Error("Reset failed.");
  return "Sample dataset restored.";
}
