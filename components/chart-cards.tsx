"use client";

import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import {
  CalendarDays,
  CheckCircle2,
  Megaphone,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ChartLegend } from "@/components/chart-legend";
import { MonthlyBreakdownTable } from "@/components/monthly-table";
import { categoryColors } from "@/lib/colors";
import { money, num, pct } from "@/lib/format";
import { monthLabel } from "@/lib/months";
import { cn } from "@/lib/utils";
import type {
  ClientAggregate,
  DashboardAggregates,
  DashboardSettings,
  MonthAggregate,
  StatusMixEntry,
} from "@/lib/types";

function ChartSkeleton() {
  return <div className="h-[250px] w-full animate-pulse rounded-2xl bg-muted/60 sm:h-[300px] xl:h-[320px]" />;
}

const VolumeTrendChart = dynamic(
  () => import("@/components/charts").then((mod) => mod.VolumeTrendChart),
  { ssr: false, loading: () => <ChartSkeleton /> },
);
const RevenueChart = dynamic(
  () => import("@/components/charts").then((mod) => mod.RevenueChart),
  { ssr: false, loading: () => <ChartSkeleton /> },
);
const TopClientsChart = dynamic(
  () => import("@/components/charts").then((mod) => mod.TopClientsChart),
  { ssr: false, loading: () => <ChartSkeleton /> },
);
const StatusDonut = dynamic(
  () => import("@/components/charts").then((mod) => mod.StatusDonut),
  {
    ssr: false,
    loading: () => (
      <div className="mx-auto h-[172px] w-[172px] animate-pulse rounded-full bg-muted/60" />
    ),
  },
);

function MetricRow({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-card/70 px-2.5 py-2">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className={cn("text-xs font-semibold tabular", tone ?? "text-foreground")}>{value}</span>
    </div>
  );
}

function CardHeading({
  icon: Icon,
  tone,
  title,
  description,
  legend,
}: {
  icon: typeof TrendingUp;
  tone: string;
  title: string;
  description: string;
  legend?: ReactNode;
}) {
  const headerClass = legend
    ? "flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between"
    : "flex-row items-start gap-3";
  return (
    <CardHeader className={headerClass}>
      <div className="flex min-w-0 items-start gap-3">
        <span className={cn("icon-tile size-9 shrink-0", tone)}>
          <Icon className="size-4" />
        </span>
        <div className="min-w-0">
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
      </div>
      {legend}
    </CardHeader>
  );
}

export function VolumeCard({ months }: { months: MonthAggregate[] }) {
  return (
    <Card className="card-lift min-w-0 overflow-hidden xl:col-span-2">
      <CardHeading
        icon={TrendingUp}
        tone="bg-emerald-500/12 text-emerald-600 dark:text-emerald-300"
        title="Monthly message volume"
        description="Marketing, utility, auth & service messages"
        legend={
          <ChartLegend
            items={[
              { label: "Marketing", color: categoryColors.marketing },
              { label: "Utility", color: categoryColors.utility },
              { label: "Auth", color: categoryColors.authentication },
              { label: "Service", color: categoryColors.service },
            ]}
          />
        }
      />
      <CardContent>
        <VolumeTrendChart months={months} />
      </CardContent>
    </Card>
  );
}

export function StatusMixCard({
  statusMix,
  totals,
}: {
  statusMix: StatusMixEntry[];
  totals: Pick<
    DashboardAggregates["totals"],
    "clients" | "prepaidClients" | "postpaidClients" | "activeClients"
  >;
}) {
  return (
    <Card className="card-lift min-w-0 overflow-hidden">
      <CardHeading
        icon={Users}
        tone="bg-sky-500/12 text-sky-600 dark:text-sky-300"
        title="Account mix"
        description="Distribution across the book"
      />
      <CardContent>
        <StatusDonut entries={statusMix} total={totals.clients} centerLabel="accounts" />
        <div className="mt-4 grid gap-1.5 rounded-2xl border border-border/70 bg-muted/25 p-2.5 sm:grid-cols-3 xl:grid-cols-1">
          <MetricRow label="Prepaid clients" value={num(totals.prepaidClients)} />
          <MetricRow label="Postpaid clients" value={num(totals.postpaidClients)} />
          <MetricRow label="Active accounts" value={num(totals.activeClients)} />
        </div>
      </CardContent>
    </Card>
  );
}

export function RevenueCard({ months }: { months: MonthAggregate[] }) {
  return (
    <Card className="card-lift min-w-0 overflow-hidden xl:col-span-2">
      <CardHeading
        icon={Wallet}
        tone="bg-violet-500/12 text-violet-600 dark:text-violet-300"
        title="Billed vs collected vs pending"
        description="Monthly revenue and collection efficiency"
        legend={
          <ChartLegend
            items={[
              { label: "Collected", color: "#10b981" },
              { label: "Pending", color: "#f43f5e" },
              { label: "Collection %", color: "#8b5cf6" },
            ]}
          />
        }
      />
      <CardContent>
        <RevenueChart months={months} />
      </CardContent>
    </Card>
  );
}

function collectionTone(value: number, target: number) {
  if (value >= target) return { dot: "bg-emerald-500", bar: "bg-gradient-to-r from-emerald-500 to-teal-400" };
  if (value >= 80) return { dot: "bg-amber-500", bar: "bg-gradient-to-r from-amber-500 to-yellow-400" };
  return { dot: "bg-rose-500", bar: "bg-gradient-to-r from-rose-500 to-orange-400" };
}

export function CollectionCard({
  months,
  lastMonth,
  settings,
}: {
  months: MonthAggregate[];
  lastMonth?: MonthAggregate;
  settings: DashboardSettings;
}) {
  return (
    <Card className="card-lift min-w-0 overflow-hidden">
      <CardHeading
        icon={CheckCircle2}
        tone="bg-amber-500/14 text-amber-600 dark:text-amber-300"
        title="Collection progress"
        description={`Target ${pct(settings.collectionTargetPct, 0)} collected each month`}
      />
      <CardContent className="space-y-3.5">
        {months.map((month) => {
          const tone = collectionTone(month.collectionPct, settings.collectionTargetPct);
          return (
            <div key={month.month} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                  <span className={cn("size-1.5 rounded-full", tone.dot)} />
                  {month.label}
                </span>
                <span className="tabular text-muted-foreground">
                  {pct(month.collectionPct, 0)} · {money(month.paid)}
                </span>
              </div>
              <Progress value={month.collectionPct} indicatorClassName={tone.bar} />
            </div>
          );
        })}
        {lastMonth ? (
          <div className="mt-4 rounded-2xl border border-border/70 bg-gradient-to-br from-primary/8 to-transparent p-3.5">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium">{lastMonth.label} volume vs target</span>
              <span className="tabular font-semibold text-primary">
                {pct(lastMonth.volumeProgressPct, 0)}
              </span>
            </div>
            <Progress
              value={lastMonth.volumeProgressPct}
              className="mt-2"
              indicatorClassName="bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500"
            />
            <p className="mt-1.5 text-[11px] text-muted-foreground">
              {num(lastMonth.total)} of {num(settings.monthlyVolumeTarget)} messages
            </p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function topClientsDescription(monthFilter?: string): string {
  if (monthFilter && monthFilter !== "all") {
    return `${monthLabel(monthFilter)} message volume, stacked by category`;
  }
  return "Five-month message volume, stacked by category";
}

export function TopClientsCard({
  clients,
  clientCount,
  monthFilter,
}: {
  clients: ClientAggregate[];
  clientCount: number;
  monthFilter?: string;
}) {
  return (
    <Card className="card-lift min-w-0 overflow-hidden">
      <CardHeading
        icon={Megaphone}
        tone="bg-rose-500/12 text-rose-600 dark:text-rose-300"
        title="Top clients by volume"
        description={topClientsDescription(monthFilter)}
        legend={
          <ChartLegend
            items={[
              { label: "Marketing", color: categoryColors.marketing },
              { label: "Utility", color: categoryColors.utility },
              { label: "Auth + service", color: categoryColors.authentication },
            ]}
          />
        }
      />
      <CardContent>
        <TopClientsChart clients={clients} totalCount={clientCount} />
      </CardContent>
    </Card>
  );
}

export function MonthlyBreakdownCard({
  months,
  settings,
}: {
  months: MonthAggregate[];
  settings: DashboardSettings;
}) {
  return (
    <Card className="card-lift min-w-0 overflow-hidden">
      <CardHeading
        icon={CalendarDays}
        tone="bg-sky-500/12 text-sky-600 dark:text-sky-300"
        title="Monthly breakdown"
        description="Usage, billing and collection by month"
      />
      <CardContent className="p-0 pb-0">
        <MonthlyBreakdownTable months={months} settings={settings} />
      </CardContent>
    </Card>
  );
}
