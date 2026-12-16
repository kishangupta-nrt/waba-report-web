import { money, num, pct } from "./format";
import { migrationStatusFor } from "./migrations";
import type { DashboardAggregates, Dataset } from "./types";

export type InsightTone = "good" | "warn" | "bad" | "info";

export interface Insight {
  id: string;
  tone: InsightTone;
  title: string;
  detail: string;
}

/** Shared by the dashboard executive view and the standalone HTML report. */
export function buildInsights(
  dataset: Dataset,
  aggregates: DashboardAggregates,
  periodLabel: string,
): Insight[] {
  const { totals, months, clients } = aggregates;
  const lastMonth = months[months.length - 1];
  const previous = months[months.length - 2];
  const target = dataset.settings.collectionTargetPct;
  const insights: Insight[] = [];

  if (lastMonth) {
    const up = totals.lastMonthDeltaPct >= 0;
    insights.push({
      id: "volume",
      tone: up ? "good" : "warn",
      title: `Volume ${up ? "up" : "down"} ${pct(Math.abs(totals.lastMonthDeltaPct))} in ${lastMonth.label}`,
      detail: `${num(lastMonth.total)} messages vs ${num(previous?.total ?? 0)} in ${
        previous?.label ?? "the prior period"
      } · ${num(Math.round(totals.averageMonthlyVolume))} monthly average`,
    });
  }

  const onTarget = totals.collectionPct >= target;
  insights.push({
    id: "collection",
    tone: onTarget ? "good" : totals.collectionPct >= 80 ? "warn" : "bad",
    title: `Collection ${onTarget ? "meets" : "is below"} the ${pct(target, 0)} target`,
    detail: `${money(totals.paid)} collected from ${money(totals.billed)} billed · ${money(
      totals.pending,
    )} outstanding across ${periodLabel}`,
  });

  const rankedPending = [...clients].sort((a, b) => b.totals.pending - a.totals.pending);
  const topPending = rankedPending.slice(0, 5);
  const pendingShare = totals.pending
    ? (topPending.reduce((sum, c) => sum + c.totals.pending, 0) / totals.pending) * 100
    : 0;
  if (totals.pending > 0) {
    insights.push({
      id: "concentration",
      tone: pendingShare >= 50 ? "warn" : "info",
      title: `Top 5 accounts hold ${pct(pendingShare, 0)} of outstanding`,
      detail: `${topPending
        .slice(0, 3)
        .map((c) => `${c.name} (${money(c.totals.pending)})`)
        .join(", ")}${topPending.length > 3 ? ` and ${topPending.length - 3} more` : ""}`,
    });
  }

  const migrated = clients.filter((client) => migrationStatusFor(client.name));
  if (migrated.length) {
    insights.push({
      id: "migration",
      tone: "warn",
      title: `${migrated.length} account${migrated.length === 1 ? "" : "s"} migrated to another provider`,
      detail: migrated.map((client) => client.name).join(" · "),
    });
  }

  const issues: string[] = [];
  if (totals.unknownStatusClients) {
    issues.push(`${totals.unknownStatusClients} unknown status${totals.unknownStatusClients === 1 ? "" : "es"}`);
  }
  if (totals.zeroUsageClients) {
    issues.push(`${totals.zeroUsageClients} account${totals.zeroUsageClients === 1 ? "" : "s"} with no usage`);
  }
  insights.push({
    id: "data-quality",
    tone: issues.length ? "warn" : "good",
    title: issues.length ? "Account master needs cleanup" : "Account master is clean",
    detail: issues.length
      ? issues.join(" · ")
      : "No unknown statuses or zero-usage accounts in the current view.",
  });

  insights.push({
    id: "prepaid",
    tone: "info",
    title: `${totals.prepaidClients} prepaid accounts in the book`,
    detail: `${totals.migratedClients} marked migrated · wallet balances are not reported in this view`,
  });

  return insights;
}
