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

  return (
    <Table className="min-w-[900px]">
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
          <TableHead className="w-44">Collection</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {months.map((month) => (
          <TableRow key={month.month}>
            <TableCell className="font-medium">
              <div className="flex items-center gap-2">
                {monthLabel(month.month)}
                <span
                  className="size-1.5 rounded-full"
                  style={{
                    backgroundColor:
                      month.collectionPct >= settings.collectionTargetPct
                        ? "#10b981"
                        : month.collectionPct >= 80
                          ? "#f59e0b"
                          : "#f43f5e",
                  }}
                />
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
                  indicatorClassName={
                    month.collectionPct >= settings.collectionTargetPct
                      ? "bg-emerald-500"
                      : month.collectionPct >= 80
                        ? "bg-amber-500"
                        : "bg-rose-500"
                  }
                />
                <span className="w-11 shrink-0 text-right text-[11px] tabular text-muted-foreground">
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
              <Progress
                value={totals.billed > 0 ? (totals.paid / totals.billed) * 100 : 0}
                indicatorClassName="bg-primary"
              />
              <span className="w-11 shrink-0 text-right text-[11px] tabular text-muted-foreground">
                {pct(totals.billed > 0 ? (totals.paid / totals.billed) * 100 : 0, 0)}
              </span>
            </div>
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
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
