import { BarChart3, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/section-heading";
import {
  CollectionCard,
  MonthlyBreakdownCard,
  RevenueCard,
  StatusMixCard,
  TopClientsCard,
  VolumeCard,
} from "@/components/chart-cards";
import type {
  ClientAggregate,
  DashboardAggregates,
  DashboardSettings,
  MonthAggregate,
  StatusMixEntry,
} from "@/lib/types";

export function DashboardCharts({
  totals,
  clientCount,
  months,
  lastMonth,
  statusMix,
  topClients,
  settings,
  monthFilter,
  periodLabel,
}: {
  totals: Pick<
    DashboardAggregates["totals"],
    "clients" | "prepaidClients" | "postpaidClients" | "activeClients"
  >;
  clientCount: number;
  months: MonthAggregate[];
  lastMonth?: MonthAggregate;
  statusMix: StatusMixEntry[];
  topClients: ClientAggregate[];
  settings: DashboardSettings;
  monthFilter?: string;
  periodLabel: string;
}) {
  return (
    <Reveal id="charts" className="section-anchor mb-5 sm:mb-7">
      <SectionHeading
        id="charts-title"
        eyebrow="Analytics"
        title="Performance at a glance"
        description="Volume, revenue, account mix and collection health for the current view."
        icon={BarChart3}
        right={
          <Badge variant="secondary" className="hidden sm:inline-flex">
            <TrendingUp className="size-3" /> {periodLabel}
          </Badge>
        }
      />

      <div className="grid min-w-0 gap-4 xl:grid-cols-3">
        <VolumeCard months={months} />
        <StatusMixCard statusMix={statusMix} totals={totals} />
        <RevenueCard months={months} />
        <CollectionCard months={months} lastMonth={lastMonth} settings={settings} />
      </div>

      <div className="mt-4 grid min-w-0 gap-4">
        <TopClientsCard clients={topClients} clientCount={clientCount} monthFilter={monthFilter} />
        <MonthlyBreakdownCard months={months} settings={settings} />
      </div>
    </Reveal>
  );
}
