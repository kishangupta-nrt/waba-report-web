import fs from "node:fs";
import path from "node:path";
import { getDataset } from "../lib/data";
import type { ClientRecord, Dataset } from "../lib/types";

/**
 * The published dashboard is public. Drop every contact/PII field before the
 * dataset is embedded in the static build (the fields are nulled rather than
 * removed so the shared TypeScript types keep working).
 */
function sanitizeClient(client: ClientRecord): ClientRecord {
  return {
    ...client,
    doctorName: null,
    poc: null,
    contact: null,
    email: null,
    feedback: null,
    notes: null,
  };
}

export function publicDataset(dataset: Dataset): Dataset {
  return { ...dataset, clients: dataset.clients.map(sanitizeClient) };
}

function main() {
  const dataset = getDataset();
  const safe = publicDataset(dataset);
  const outDir = path.join(process.cwd(), "report-app", "data");
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, "dataset.json"), JSON.stringify(safe), "utf8");

  console.log(
    `Wrote report-app/data/dataset.json · ${safe.source} · ${safe.clients.length} clients · ` +
      `${safe.months[0]} → ${safe.months.at(-1)} · PII stripped`,
  );
}

if (process.argv[1]?.endsWith("build-public-data.ts")) {
  try {
    main();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}
