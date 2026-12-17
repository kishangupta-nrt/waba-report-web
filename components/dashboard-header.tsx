"use client";

import {
  CalendarDays,
  Download,
  ExternalLink,
  Printer,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

function StatusPill({
  isStatic,
  snapshotDateStr,
  lastFetched,
}: {
  isStatic: boolean;
  snapshotDateStr: string;
  lastFetched: string;
}) {
  if (isStatic) {
    return (
      <span className="hidden items-center gap-1.5 rounded-full border border-sky-300/60 bg-sky-500/10 px-2.5 py-1 text-[10.5px] font-medium text-sky-700 md:inline-flex dark:border-sky-800 dark:text-sky-300">
        <CalendarDays className="size-3" />
        Snapshot
        <span className="text-sky-600/70 dark:text-sky-400/70">· {snapshotDateStr}</span>
      </span>
    );
  }
  return (
    <span className="hidden items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-500/10 px-2.5 py-1 text-[10.5px] font-medium text-emerald-700 md:inline-flex dark:border-emerald-800 dark:text-emerald-300">
      <span className="live-dot text-emerald-500" aria-hidden="true" />
      Live
      <span className="text-emerald-600/70 dark:text-emerald-400/70" suppressHydrationWarning>
        · {timeAgo(lastFetched)}
      </span>
    </span>
  );
}

function HeaderActions({
  isStatic,
  refreshing,
  onRefresh,
  reportHref,
  reportDownloadHref,
}: {
  isStatic: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  reportHref: string;
  reportDownloadHref: string;
}) {
  if (isStatic) {
    return (
      <Button
        variant="outline"
        size="sm"
        onClick={() => window.print()}
        className="px-2.5 sm:px-3"
        aria-label="Print or save as PDF"
      >
        <Printer />
        <span className="hidden sm:inline">Print / PDF</span>
      </Button>
    );
  }
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={onRefresh}
        disabled={refreshing}
        className="px-2.5 sm:px-3"
        aria-label="Refresh dashboard"
      >
        <RefreshCw className={cn(refreshing && "animate-spin")} />
        <span className="hidden sm:inline">Refresh</span>
      </Button>
      <Button variant="outline" size="sm" asChild className="hidden lg:inline-flex">
        <a href={reportHref} target="_blank" rel="noreferrer">
          <ExternalLink /> Preview report
        </a>
      </Button>
      <Button size="sm" asChild className="px-2.5 sm:px-3">
        <a href={reportDownloadHref} aria-label="Export HTML report">
          <Download />
          <span className="hidden sm:inline">Export HTML</span>
        </a>
      </Button>
    </>
  );
}

export function DashboardHeader({
  isStatic,
  snapshotDate,
  lastFetched,
  periodRange,
  refreshing,
  onRefresh,
  reportHref,
  reportDownloadHref,
}: {
  isStatic: boolean;
  snapshotDate: string;
  lastFetched: string;
  periodRange: string;
  refreshing: boolean;
  onRefresh: () => void;
  reportHref: string;
  reportDownloadHref: string;
}) {
  return (
    <header className="no-print sticky top-0 z-40 px-3 pt-2.5 sm:px-4 sm:pt-3 lg:px-8">
      <div className="glass-panel mx-auto flex h-14 max-w-[1480px] items-center gap-2 rounded-2xl px-2.5 shadow-[var(--shadow-soft)] sm:h-16 sm:gap-3 sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          <span className="relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 via-teal-500 to-sky-500 font-display text-sm font-bold text-white shadow-lg shadow-emerald-500/25 sm:size-10">
            N
            <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-card bg-lime-400" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-[13px] font-semibold tracking-tight sm:text-sm">
              <span className="sm:hidden">NRT WABA</span>
              <span className="hidden sm:inline">NRT Doctors · WABA Billing</span>
            </p>
            <p className="hidden truncate text-[11px] text-muted-foreground md:block">
              Message volume &amp; collections · {periodRange}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <StatusPill
            isStatic={isStatic}
            snapshotDateStr={snapshotDate}
            lastFetched={lastFetched}
          />
          <HeaderActions
            isStatic={isStatic}
            refreshing={refreshing}
            onRefresh={onRefresh}
            reportHref={reportHref}
            reportDownloadHref={reportDownloadHref}
          />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
