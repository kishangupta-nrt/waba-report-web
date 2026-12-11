import { LiveDashboard } from "@/components/live-dashboard";
import type { Dataset } from "@/lib/types";
import dataset from "../data/dataset.json";

/**
 * Static build of the dashboard. The dataset is generated at build time by
 * `scripts/build-public-data.ts` from the local SQLite database, with contact
 * details removed so the published page contains no PII.
 */
export default function Page() {
  return <LiveDashboard initialDataset={dataset as unknown as Dataset} mode="static" />;
}
