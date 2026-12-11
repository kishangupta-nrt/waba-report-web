import { getDataset } from "@/lib/data";
import { LiveDashboard } from "@/components/live-dashboard";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function Page() {
  const dataset = getDataset();
  return <LiveDashboard initialDataset={dataset} />;
}
