import fs from "node:fs";
import path from "node:path";
import { aggregate } from "../lib/aggregate";
import { getDataset } from "../lib/data";
import { renderReportHtml } from "../lib/report-html";
import { runSheetSync } from "../lib/sheets/sync";

async function main() {
  const shouldSync = process.argv.includes("--sync") || process.env.REPORT_SYNC === "1";

  if (shouldSync) {
    try {
      const result = await runSheetSync();
      console.log(
        `Synced ${result.rowsApplied} rows from ${result.tabs.length} tab(s): ${result.tabs.join(", ")}`,
      );
      for (const warning of result.warnings) console.log(`  ! ${warning}`);
    } catch (error) {
      console.warn(
        `Sheet sync skipped: ${error instanceof Error ? error.message : String(error)}`,
      );
      console.warn("Falling back to the data already in the local database.");
    }
  }

  const dataset = getDataset();
  const aggregates = aggregate(dataset, {});
  const html = renderReportHtml(dataset, aggregates, {
    // The published site is public: keep clinic-level billing but omit PII.
    includeContacts: false,
    generatedAt: new Date().toISOString(),
  });

  const outDir = path.join(process.cwd(), "docs");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "index.html"), html, "utf8");
  fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");

  console.log(
    `Wrote docs/index.html · ${dataset.source} · ${aggregates.totals.clients} clients · ` +
      `${dataset.months[0]} → ${dataset.months.at(-1)} · ` +
      `${aggregates.totals.total.toLocaleString("en-IN")} messages`,
  );
}

void main().catch((error) => {
  console.error(error);
  process.exit(1);
});
