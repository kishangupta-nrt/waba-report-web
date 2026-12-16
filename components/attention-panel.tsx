"use client";

import { AlertCircle, ArrowUpRight, Info, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PlanBadge, StatusBadge } from "@/components/status-badge";
import { migrationStatusFor } from "@/lib/migrations";
import { money, num, pct } from "@/lib/format";
import type { DashboardAggregates } from "@/lib/types";

export function AttentionPanel({
  aggregates,
  collectionTargetPct,
  lastMonthLabel,
}: {
  aggregates: DashboardAggregates;
  collectionTargetPct: number;
  lastMonthLabel: string;
}) {
  const { clients, months, totals } = aggregates;
  const rankedPending = [...clients].sort((a, b) => b.totals.pending - a.totals.pending).slice(0, 5);
  const migrated = clients.filter((client) => migrationStatusFor(client.name));
  const belowTarget = months.filter((month) => month.collectionPct < collectionTargetPct);

  return (
    <section aria-labelledby="attention-title" className="mb-6">
      <div className="mb-3">
        <h2 id="attention-title" className="text-lg font-semibold tracking-tight">
          What needs attention
        </h2>
        <p className="text-xs text-muted-foreground">
          Ranked follow-ups and account status changes for the current view
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Outstanding follow-up</CardTitle>
              <CardDescription>Top 5 accounts by pending amount · {lastMonthLabel} view</CardDescription>
            </div>
            <Badge variant="destructive" className="shrink-0">
              {money(totals.pending)}
            </Badge>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            <Table className="min-w-[560px]">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Client</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead className="text-right">Billed</TableHead>
                  <TableHead className="text-right">Collected</TableHead>
                  <TableHead className="text-right">Pending</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rankedPending.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-16 text-center text-xs text-muted-foreground">
                      No outstanding amounts in this view.
                    </TableCell>
                  </TableRow>
                ) : (
                  rankedPending.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell>
                        <p className="text-[12px] font-medium leading-tight">{client.name}</p>
                        <p className="mt-0.5 text-[10px] text-muted-foreground">{client.accountStatus}</p>
                      </TableCell>
                      <TableCell>
                        <PlanBadge serviceType={client.serviceType} />
                      </TableCell>
                      <TableCell className="text-right text-[12px] tabular">{money(client.totals.billed)}</TableCell>
                      <TableCell className="text-right text-[12px] tabular text-emerald-600 dark:text-emerald-400">
                        {money(client.totals.paid)}
                      </TableCell>
                      <TableCell className="text-right text-[12px] font-medium tabular text-rose-600 dark:text-rose-400">
                        {money(client.totals.pending)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="size-4" /> Migration watchlist
              </CardTitle>
              <CardDescription>Accounts moved to another provider</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {migrated.length === 0 ? (
                <p className="text-xs text-muted-foreground">No migrations in the current view.</p>
              ) : (
                migrated.map((client) => (
                  <div
                    key={client.id}
                    className="rounded-lg border border-amber-200/70 bg-amber-50/60 px-3 py-2 dark:border-amber-900 dark:bg-amber-950/30"
                  >
                    <p className="text-[12px] font-medium leading-tight">{client.name}</p>
                    <p className="mt-1 text-[10px] text-amber-700 dark:text-amber-300">
                      Migrated to another provider
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="size-4" /> Collection watch
              </CardTitle>
              <CardDescription>Target {pct(collectionTargetPct, 0)} per month</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {belowTarget.length === 0 ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  Every month in the view met the collection target.
                </p>
              ) : (
                belowTarget.map((month) => (
                  <div key={month.month} className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-medium">{month.label}</span>
                    <span className="flex items-center gap-2 tabular text-muted-foreground">
                      {pct(month.collectionPct, 0)}
                      <ArrowUpRight className="size-3 text-amber-500" />
                    </span>
                  </div>
                ))
              )}
              <div className="mt-3 border-t border-border pt-3 text-[11px] text-muted-foreground">
                {num(totals.prepaidClients)} prepaid accounts ·{" "}
                {num(totals.migratedClients)} marked migrated · no wallet balance shown
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <CardContent className="flex flex-col gap-2 py-4 text-[11px] leading-relaxed text-muted-foreground sm:flex-row sm:items-start sm:gap-4">
          <span className="flex shrink-0 items-center gap-1.5 font-medium text-foreground">
            <Info className="size-3.5" /> How to read this
          </span>
          <p>
            Collected and pending are derived from the billed and received amounts in the billing
            sheets. Prepaid accounts are paid in advance and are treated as collected; prepaid wallet
            balances are intentionally not reported in this view. {lastMonthLabel} bill is the
            latest-month snapshot carried on the client master, not a lifetime total.
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
