import { AlertCircle, Megaphone, MessageSquare, Users, Wallet, Zap } from "lucide-react";
import { KpiCard } from "@/components/kpi-card";
import { money, num, pct } from "@/lib/format";
import type { DashboardAggregates, MonthAggregate, StatusMixEntry } from "@/lib/types";

export function DashboardKpis({
  totals,
  months,
  statusMix,
}: {
  totals: DashboardAggregates["totals"];
  months: MonthAggregate[];
  statusMix: StatusMixEntry[];
}) {
  const hasSeries = months.length > 1;
  const totalSeries = months.map((month) => month.total);
  const marketingSeries = months.map((month) => month.marketing);
  const utilitySeries = months.map((month) => month.utility);
  const paidSeries = months.map((month) => month.paid);
  const pendingSeries = months.map((month) => month.pending);
  const clientSeries = statusMix.map((entry) => entry.count);

  return (
    <section
      aria-label="Key metrics"
      className="mb-5 grid min-w-0 gap-3 sm:mb-7 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
    >
      <KpiCard
        label="Total message volume"
        value={num(totals.total)}
        hint={`${num(Math.round(totals.averageMonthlyVolume))} avg / month`}
        icon={MessageSquare}
        tone="emerald"
        delta={totals.lastMonthDeltaPct}
        sparkline={hasSeries ? totalSeries : undefined}
        delay={0}
      />
      <KpiCard
        label="Marketing messages"
        value={num(totals.marketing)}
        hint={`${pct(totals.total ? (totals.marketing / totals.total) * 100 : 0)} of volume`}
        icon={Megaphone}
        tone="violet"
        sparkline={hasSeries ? marketingSeries : undefined}
        delay={60}
      />
      <KpiCard
        label="Utility messages"
        value={num(totals.utility)}
        hint={`${pct(totals.total ? (totals.utility / totals.total) * 100 : 0)} of volume`}
        icon={Zap}
        tone="sky"
        sparkline={hasSeries ? utilitySeries : undefined}
        delay={120}
      />
      <KpiCard
        label="Collected"
        value={money(totals.paid)}
        hint={`${pct(totals.collectionPct)} of ${money(totals.billed)} billed`}
        icon={Wallet}
        tone="emerald"
        sparkline={hasSeries ? paidSeries : undefined}
        delay={180}
      />
      <KpiCard
        label="Pending"
        value={money(totals.pending)}
        hint={`${pct(totals.billed ? (totals.pending / totals.billed) * 100 : 0)} of billed outstanding`}
        icon={AlertCircle}
        tone="rose"
        sparkline={hasSeries ? pendingSeries : undefined}
        delay={240}
      />
      <KpiCard
        label="Client accounts"
        value={num(totals.clients)}
        hint={`${totals.activeClients} active · ${totals.prepaidClients} prepaid · ${totals.postpaidClients} postpaid`}
        icon={Users}
        tone="slate"
        sparkline={clientSeries.length > 1 ? clientSeries : undefined}
        delay={300}
      />
    </section>
  );
}
