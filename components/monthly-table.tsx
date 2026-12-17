"use client";

import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { money, num, pct } from "@/lib/format";
import { categoryColors } from "@/lib/colors";
import { monthLabel } from "@/lib/months";
import type { DashboardSettings, MonthAggregate } from "@/lib/types";
import { cn } from "@/lib/utils";

function collectionColor(pctValue: number, target: number): string {
  if (pctValue >= target) return "bg-emerald-500";
  if (pctValue >= 80) return "bg-amber-500";
  return "bg-rose-500";
}

function StatusDot({ pctValue, target }: { pctValue: number; target: number }) {
  return (
    <span
      className={cn(
        "size-1.5 rounded-full",
        pctValue >= target ? "bg-emerald-500" : pctValue >= 80 ? "bg-amber-500" : "bg-rose-500",
      )}
    />
  );
}

export function MonthlyBreakdownTable({
  months,
  settings,
}: {
  months: MonthAggregate[];
  settings: DashboardSettings;
}) {
  const totals = months.reduce(
    (acc, month) => ({
      marketing: acc.marketing + month.marketing,
      utility: acc.utility + month.utility,
      authentication: acc.authentication + month.authentication,
      service: acc.service + month.service,
      total: acc.total + month.total,
      billed: acc.billed + month.billed,
      paid: acc.paid + month.paid,
      pending: acc.pending + month.pending,
    }),
    {
      marketing: 0,
      utility: 0,
      authentication: 0,
      service: 0,
      total: 0,
      billed: 0,
      paid: 0,
      pending: 0,
    },
  );
  const overallPct = totals.billed > 0 ? (totals.paid / totals.billed) * 100 : 0;

  return (
    <div className="min-w-0">
      {/* Mobile / tablet / laptop cards */}
      <div className="grid gap-3 px-4 pb-4 sm:grid-cols-2 sm:px-5 lg:hidden">
        {months.map((month) => (
          <article
            key={month.month}
            className="rounded-2xl border border-border/80 bg-card/70 p-4 shadow-sm transition-colors hover:border-primary/25"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 font-display text-sm font-semibold">
                  {monthLabel(month.month)}
                  <StatusDot pctValue={month.collectionPct} target={settings.collectionTargetPct} />
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {num(month.total)} messages
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-semibold tabular",
                  month.collectionPct >= settings.collectionTargetPct
                    ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                    : month.collectionPct >= 80
                      ? "bg-amber-500/14 text-amber-700 dark:text-amber-300"
                      : "bg-rose-500/12 text-rose-700 dark:text-rose-300",
                )}
              >
                {pct(month.collectionPct, 0)} collected
              </span>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Billed</dt>
                <dd className="mt-0.5 font-medium tabular">{money(month.billed)}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Collected
                </dt>
                <dd className="mt-0.5 font-medium tabular text-emerald-600 dark:text-emerald-400">
                  {money(month.paid)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Pending
                </dt>
                <dd
                  className={cn(
                    "mt-0.5 font-medium tabular",
                    month.pending > 0 && "text-rose-600 dark:text-rose-400",
                  )}
                >
                  {money(month.pending)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  Collection
                </dt>
                <dd className="mt-0.5 flex items-center gap-2">
                  <Progress
                    value={month.collectionPct}
                    className="h-1.5 min-w-0 flex-1"
                    indicatorClassName={collectionColor(month.collectionPct, settings.collectionTargetPct)}
                  />
                  <span className="w-9 shrink-0 text-right text-[10px] tabular text-muted-foreground">
                    {pct(month.collectionPct, 0)}
                  </span>
                </dd>
              </div>
            </dl>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-border/70 pt-3 text-[11px] sm:grid-cols-4">
              {(
                [
                  ["Marketing", month.marketing, categoryColors.marketing],
                  ["Utility", month.utility, categoryColors.utility],
                  ["Auth", month.authentication, categoryColors.authentication],
                  ["Service", month.service, categoryColors.service],
                ] as const
              ).map(([label, value, color]) => (
                <div key={label} className="flex items-center gap-1.5">
                  <span
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span className="text-muted-foreground">{label}</span>
                  <span className="ml-auto font-medium tabular">{num(value)}</span>
                </div>
              ))}
            </div>
          </article>
        ))}

        <article className="rounded-2xl border border-primary/25 bg-primary/5 p-4 sm:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-sm font-semibold">All months · {months.length}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {num(totals.total)} messages billed across the period
              </p>
            </div>
            <span className="rounded-full bg-primary/12 px-2.5 py-1 text-[11px] font-semibold tabular text-primary">
              {pct(overallPct, 0)} collected
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-xs sm:grid-cols-4">
            <div>
              <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Billed</dt>
              <dd className="mt-0.5 font-semibold tabular">{money(totals.billed)}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">
                Collected
              </dt>
              <dd className="mt-0.5 font-semibold tabular text-emerald-600 dark:text-emerald-400">
                {money(totals.paid)}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Pending</dt>
              <dd className="mt-0.5 font-semibold tabular text-rose-600 dark:text-rose-400">
                {money(totals.pending)}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Total msgs</dt>
              <dd className="mt-0.5 font-semibold tabular">{num(totals.total)}</dd>
            </div>
          </dl>
        </article>
      </div>

      {/* Laptop / desktop table */}
      <div className="hidden lg:block">
        <Table className="min-w-[820px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-28">Month</TableHead>
              <TableHead className="text-right">Marketing</TableHead>
              <TableHead className="text-right">Utility</TableHead>
              <TableHead className="text-right">Auth</TableHead>
              <TableHead className="text-right">Service</TableHead>
              <TableHead className="text-right">Total msgs</TableHead>
              <TableHead className="text-right">Billed</TableHead>
              <TableHead className="text-right">Collected</TableHead>
              <TableHead className="text-right">Pending</TableHead>
              <TableHead className="w-40">Collection</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {months.map((month) => (
              <TableRow key={month.month}>
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    {monthLabel(month.month)}
                    <StatusDot pctValue={month.collectionPct} target={settings.collectionTargetPct} />
                  </div>
                </TableCell>
                <TableCell className="text-right tabular">{num(month.marketing)}</TableCell>
                <TableCell className="text-right tabular">{num(month.utility)}</TableCell>
                <TableCell className="text-right tabular text-muted-foreground">
                  {num(month.authentication)}
                </TableCell>
                <TableCell className="text-right tabular text-muted-foreground">
                  {num(month.service)}
                </TableCell>
                <TableCell className="text-right font-medium tabular">{num(month.total)}</TableCell>
                <TableCell className="text-right tabular">{money(month.billed)}</TableCell>
                <TableCell className="text-right tabular text-emerald-600 dark:text-emerald-400">
                  {money(month.paid)}
                </TableCell>
                <TableCell
                  className={cn(
                    "text-right tabular",
                    month.pending > 0 && "text-rose-600 dark:text-rose-400",
                  )}
                >
                  {money(month.pending)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Progress
                      value={month.collectionPct}
                      className="h-1.5"
                      indicatorClassName={collectionColor(month.collectionPct, settings.collectionTargetPct)}
                    />
                    <span className="w-10 shrink-0 text-right text-[11px] tabular text-muted-foreground">
                      {pct(month.collectionPct, 0)}
                    </span>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow className="hover:bg-transparent">
              <TableCell className="font-semibold">Total</TableCell>
              <TableCell className="text-right font-semibold tabular">{num(totals.marketing)}</TableCell>
              <TableCell className="text-right font-semibold tabular">{num(totals.utility)}</TableCell>
              <TableCell className="text-right font-semibold tabular">{num(totals.authentication)}</TableCell>
              <TableCell className="text-right font-semibold tabular">{num(totals.service)}</TableCell>
              <TableCell className="text-right font-semibold tabular">{num(totals.total)}</TableCell>
              <TableCell className="text-right font-semibold tabular">{money(totals.billed)}</TableCell>
              <TableCell className="text-right font-semibold tabular text-emerald-600 dark:text-emerald-400">
                {money(totals.paid)}
              </TableCell>
              <TableCell className="text-right font-semibold tabular text-rose-600 dark:text-rose-400">
                {money(totals.pending)}
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  <Progress value={overallPct} />
                  <span className="w-10 shrink-0 text-right text-[11px] tabular text-muted-foreground">
                    {pct(overallPct, 0)}
                  </span>
                </div>
              </TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </div>
  );
}

export function CategoryLegend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
      {(
        [
          ["Marketing", categoryColors.marketing],
          ["Utility", categoryColors.utility],
          ["Authentication", categoryColors.authentication],
          ["Service", categoryColors.service],
        ] as const
      ).map(([label, color]) => (
        <span key={label} className="flex items-center gap-1.5">
          <span className="size-2 rounded-full" style={{ backgroundColor: color }} />
          {label}
        </span>
      ))}
    </div>
  );
}
