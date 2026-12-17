import { AlertTriangle, Building2, Users } from "lucide-react";
import { money, num } from "@/lib/format";

interface DirectoryCounts {
  All: number;
  Prepaid: number;
  Postpaid: number;
  Legacy: number;
}

export function DirectorySummary({
  counts,
  migratedCount,
  postpaidOutstanding,
  lastMonthLabel,
}: {
  counts: DirectoryCounts;
  migratedCount: number;
  postpaidOutstanding: number;
  lastMonthLabel: string;
}) {
  return (
    <div className="grid gap-3 px-4 pb-4 sm:grid-cols-3 sm:px-5">
      <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br from-sky-500/8 to-transparent px-4 py-3.5">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          <span className="icon-tile size-6 bg-sky-500/12 text-sky-600 dark:text-sky-300">
            <Users className="size-3.5" />
          </span>
          Prepaid status
        </p>
        <p className="mt-2 font-display text-xl font-semibold tabular">
          {num(counts.Prepaid)}{" "}
          <span className="text-xs font-normal text-muted-foreground">accounts</span>
        </p>
        <p className="mt-0.5 text-[10.5px] text-amber-600 dark:text-amber-400">
          {migratedCount} migrated to another provider
        </p>
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br from-rose-500/8 to-transparent px-4 py-3.5">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          <span className="icon-tile size-6 bg-rose-500/12 text-rose-600 dark:text-rose-300">
            <AlertTriangle className="size-3.5" />
          </span>
          {lastMonthLabel} postpaid due
        </p>
        <p className="mt-2 font-display text-xl font-semibold tabular text-rose-600 dark:text-rose-400">
          {money(postpaidOutstanding)}
        </p>
        <p className="mt-0.5 text-[10.5px] text-muted-foreground">
          Outstanding on postpaid accounts
        </p>
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br from-primary/8 to-transparent px-4 py-3.5">
        <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
          <span className="icon-tile size-6 bg-primary/12 text-primary">
            <Building2 className="size-3.5" />
          </span>
          Accounts in view
        </p>
        <p className="mt-2 font-display text-xl font-semibold tabular">
          {num(counts.All)}
          <span className="ml-2 text-[11px] font-normal text-muted-foreground">
            {counts.Prepaid} prepaid / {counts.Postpaid} postpaid
          </span>
        </p>
        <p className="mt-0.5 text-[10.5px] text-muted-foreground">
          {counts.Legacy} legacy or other plans
        </p>
      </div>
    </div>
  );
}
