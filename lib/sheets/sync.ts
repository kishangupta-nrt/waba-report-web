import { finishSyncRun, startSyncRun } from "@/lib/data";
import { recentMonths } from "@/lib/months";
import { applyParsedWorkbook } from "./apply";
import { parseDelimited } from "./csv";
import { fetchGoogleWorkbook } from "./google";
import { parseWorkbook } from "./parse";

export interface SyncResult {
  ok: boolean;
  mode: string;
  tabs: string[];
  rowsRead: number;
  rowsApplied: number;
  warnings: string[];
}

export async function runSheetSync(): Promise<SyncResult> {
  const months = recentMonths(5);
  const runId = startSyncRun("google-sheet");
  try {
    const workbook = await fetchGoogleWorkbook({ months });
    const parsed = parseWorkbook(workbook.tabs, { defaultMonth: months.at(-1) });
    if (!parsed.usage.length && !parsed.billing.length) {
      throw new Error(
        "The sheet was read but no usage or billing rows matched. Check the column headers.",
      );
    }
    const applied = applyParsedWorkbook(parsed, "google-sheet");
    const warnings = [...workbook.warnings, ...parsed.warnings];
    const message =
      warnings.join("\n") ||
      `${workbook.mode} · ${workbook.tabs.map((tab) => tab.name).join(", ")}`;
    finishSyncRun(runId, "success", parsed.rowsRead, applied, message);
    return {
      ok: true,
      mode: workbook.mode,
      tabs: workbook.tabs.map((tab) => tab.name),
      rowsRead: parsed.rowsRead,
      rowsApplied: applied,
      warnings,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    finishSyncRun(runId, "error", 0, 0, message);
    throw error;
  }
}

export function importCsv(csv: string, fileName: string): SyncResult {
  const months = recentMonths(5);
  const runId = startSyncRun("csv");
  try {
    const name = fileName.replace(/\.[^.]+$/, "") || "CSV import";
    const parsed = parseWorkbook([{ name, values: parseDelimited(csv) }], {
      defaultMonth: months.at(-1),
    });
    if (!parsed.usage.length && !parsed.billing.length) {
      throw new Error(
        "No usage or billing rows were recognised in the CSV. Download the template to check the headers.",
      );
    }
    const applied = applyParsedWorkbook(parsed, "csv");
    finishSyncRun(runId, "success", parsed.rowsRead, applied, parsed.warnings.join("\n") || name);
    return {
      ok: true,
      mode: "csv",
      tabs: [name],
      rowsRead: parsed.rowsRead,
      rowsApplied: applied,
      warnings: parsed.warnings,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    finishSyncRun(runId, "error", 0, 0, message);
    throw error;
  }
}
