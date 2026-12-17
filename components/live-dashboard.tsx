"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import type { LucideIcon } from "lucide-react";
import {
  AlertCircle,
  ArrowDown,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  Megaphone,
  MessageSquare,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
  Table2,
  TrendingUp,
  Users,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Select } from "@/components/ui/select";
import { KpiCard } from "@/components/kpi-card";
import { ThemeToggle } from "@/components/theme-toggle";
import { ChartLegend } from "@/components/chart-legend";
import { HeroIllustration } from "@/components/hero-illustration";
import { Reveal } from "@/components/reveal";
import { ExecutiveSummary } from "@/components/executive-summary";
import { MonthlyBreakdownTable } from "@/components/monthly-table";
import { aggregate, statusKey } from "@/lib/aggregate";
import { categoryColors } from "@/lib/colors";
import { downloadClientsCsv } from "@/lib/export";
import { dateShort, money, num, pct, timeAgo } from "@/lib/format";
import { buildInsights } from "@/lib/insights";
import { monthLabel, rangeLabel } from "@/lib/months";
import { cn } from "@/lib/utils";
import type { ClientFilters, Dataset, PaymentFilter } from "@/lib/types";

function ChartSkeleton() {
  return <div className="h-[250px] w-full animate-pulse rounded-2xl bg-muted/60 sm:h-[300px] xl:h-[320px]" />;
}

function BlockSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 p-1">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-12 w-full animate-pulse rounded-xl bg-muted/60"
          style={{ animationDelay: `${index * 80}ms` }}
        />
      ))}
    </div>
  );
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
  { ssr: false, loading: () => <div className="mx-auto h-[172px] w-[172px] animate-pulse rounded-full bg-muted/60" /> },
);
const ClientUsageTable = dynamic(
  () => import("@/components/client-table").then((mod) => mod.ClientUsageTable),
  { loading: () => <BlockSkeleton rows={5} /> },
);
const ClientDirectory = dynamic(
  () => import("@/components/client-directory").then((mod) => mod.ClientDirectory),
  { loading: () => <BlockSkeleton rows={4} /> },
);
const SyncPanel = dynamic(
  () => import("@/components/sync-panel").then((mod) => mod.SyncPanel),
  { loading: () => <BlockSkeleton rows={3} /> },
);

type Notice = { tone: "success" | "error"; text: string };
type DashboardMode = "live" | "static";

const EMPTY_FILTERS: ClientFilters = {
  status: "all",
  service: "all",
  search: "",
  month: "all",
  payment: "all",
};

function hasActiveFilters(filters: ClientFilters): boolean {
  return Boolean(
    (filters.status && filters.status !== "all") ||
      (filters.service && filters.service !== "all") ||
      (filters.payment && filters.payment !== "all") ||
      (filters.month && filters.month !== "all") ||
      (filters.search ?? "").trim(),
  );
}

const PAYMENT_VALUES: PaymentFilter[] = ["all", "pending", "paid", "partial"];

function filtersToParams(filters: ClientFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== "all") params.set("status", filters.status);
  if (filters.service && filters.service !== "all") params.set("service", filters.service);
  if (filters.month && filters.month !== "all") params.set("month", filters.month);
  if (filters.payment && filters.payment !== "all") params.set("payment", filters.payment);
  if ((filters.search ?? "").trim()) params.set("q", (filters.search ?? "").trim());
  return params;
}

function readFiltersFromUrl(): ClientFilters | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const payment = params.get("payment") as PaymentFilter | null;
  const next: ClientFilters = {
    status: params.get("status") || "all",
    service: params.get("service") || "all",
    search: params.get("q") || "",
    month: params.get("month") || "all",
    payment: payment && PAYMENT_VALUES.includes(payment) ? payment : "all",
  };
  return hasActiveFilters(next) ? next : null;
}

function SectionHeading({
  eyebrow,
  title,
  description,
  icon: Icon,
  id,
  right,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  icon: LucideIcon;
  id?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <span className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/8 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
          <Icon className="size-3" />
          {eyebrow}
        </span>
        <h2 id={id} className="font-display text-xl font-semibold tracking-tight sm:text-2xl">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 max-w-3xl text-xs leading-relaxed text-muted-foreground sm:text-[13px]">
            {description}
          </p>
        ) : null}
      </div>
      {right ? <div className="shrink-0">{right}</div> : null}
    </div>
  );
}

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

export function LiveDashboard({
  initialDataset,
  mode = "live",
}: {
  initialDataset: Dataset;
  mode?: DashboardMode;
}) {
  const isStatic = mode === "static";
  const [dataset, setDataset] = useState<Dataset>(initialDataset);
  const [filters, setFilters] = useState<ClientFilters>(EMPTY_FILTERS);
  const [refreshing, setRefreshing] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(!isStatic);
  const [lastFetched, setLastFetched] = useState(initialDataset.generatedAt);
  const [notice, setNotice] = useState<Notice | null>(null);
  const restoredRef = useRef(false);

  const aggregates = useMemo(() => aggregate(dataset, filters), [dataset, filters]);
  const { totals, months } = aggregates;
  const lastMonth = months[months.length - 1];
  const filtered = hasActiveFilters(filters);

  const singleMonth = filters.month && filters.month !== "all" ? filters.month : null;
  const periodKey = singleMonth ? singleMonth : `${dataset.months[0]}-to-${dataset.months.at(-1)}`;
  const periodLabel = singleMonth ? monthLabel(singleMonth) : rangeLabel(dataset.months);
  const insights = useMemo(
    () => buildInsights(dataset, aggregates, periodLabel),
    [dataset, aggregates, periodLabel],
  );

  const statusOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const client of dataset.clients) {
      const key = statusKey(client.accountStatus);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    );
  }, [dataset.clients]);

  const monthOptions = useMemo(() => [...dataset.months].sort(), [dataset.months]);

  const activeChips = useMemo(() => {
    const chips: Array<{ key: keyof ClientFilters; label: string }> = [];
    if (filters.status && filters.status !== "all") {
      chips.push({ key: "status", label: `Status: ${filters.status}` });
    }
    if (filters.service && filters.service !== "all") {
      chips.push({ key: "service", label: `Plan: ${filters.service}` });
    }
    if (filters.month && filters.month !== "all") {
      chips.push({ key: "month", label: monthLabel(filters.month) });
    }
    if (filters.payment && filters.payment !== "all") {
      const labels: Record<Exclude<PaymentFilter, "all">, string> = {
        pending: "Payment: pending",
        paid: "Payment: fully paid",
        partial: "Payment: partly paid",
      };
      chips.push({ key: "payment", label: labels[filters.payment] });
    }
    if ((filters.search ?? "").trim()) {
      chips.push({ key: "search", label: `Search: ${filters.search}` });
    }
    return chips;
  }, [filters]);

  // Restore a shared filtered view from the URL once, then keep the address
  // bar in sync so stakeholders can copy the current view.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!restoredRef.current) {
      restoredRef.current = true;
      const next = readFiltersFromUrl();
      if (next) {
        setFilters(next);
        return;
      }
    }
    const qs = filtersToParams(filters).toString();
    const url = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
    if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== url) {
      window.history.replaceState(null, "", url);
    }
  }, [filters]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(timer);
  }, [notice]);

  const load = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      const next = (await response.json()) as Dataset;
      setDataset(next);
      setLastFetched(new Date().toISOString());
    } catch (error) {
      if (!silent) {
        setNotice({
          tone: "error",
          text: error instanceof Error ? error.message : "Could not refresh the dashboard.",
        });
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!autoRefresh || isStatic) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, 30000);
    return () => clearInterval(timer);
  }, [autoRefresh, isStatic, load]);

  async function handleSync() {
    setSyncing(true);
    try {
      const response = await fetch("/api/sync", { method: "POST" });
      const json = await response.json();
      if (!response.ok || !json.ok) {
        throw new Error(json.error ?? "Google Sheet sync failed.");
      }
      setNotice({
        tone: "success",
        text: `Synced ${num(json.rowsApplied)} rows from Google Sheets${json.warnings?.length ? ` · ${json.warnings.length} warning(s)` : ""}.`,
      });
      await load(true);
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "Google Sheet sync failed.",
      });
    } finally {
      setSyncing(false);
    }
  }

  async function handleImport(file: File) {
    setImporting(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/import", { method: "POST", body });
      const json = await response.json();
      if (!response.ok || !json.ok) throw new Error(json.error ?? "CSV import failed.");
      setNotice({
        tone: "success",
        text: `Imported ${num(json.rowsApplied)} rows from ${file.name}.`,
      });
      await load(true);
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "CSV import failed.",
      });
    } finally {
      setImporting(false);
    }
  }

  async function handleReset() {
    const confirmed = window.confirm(
      "Replace every local record with the bundled sample dataset? Synced sheet data will be cleared.",
    );
    if (!confirmed) return;
    setSyncing(true);
    try {
      const response = await fetch("/api/reset", { method: "POST" });
      if (!response.ok) throw new Error("Reset failed.");
      setNotice({ tone: "success", text: "Sample dataset restored." });
      await load(true);
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "Reset failed.",
      });
    } finally {
      setSyncing(false);
    }
  }

  function clearFilter(key: keyof ClientFilters) {
    setFilters((prev) => ({ ...prev, [key]: key === "search" ? "" : "all" }));
  }

  const snapshotDateStr = dateShort(dataset.generatedAt);

  const filterQuery = filtersToParams(filters).toString();
  const reportHref = filterQuery ? `/api/report/html?${filterQuery}` : "/api/report/html";
  const reportDownloadHref = `${reportHref}${filterQuery ? "&" : "?"}download=1`;

  const sourceLabel =
    dataset.source === "seed"
      ? "Sample data"
      : dataset.source === "google-sheet"
        ? "Google Sheet sync"
        : "CSV import";

  const totalSeries = months.map((month) => month.total);
  const marketingSeries = months.map((month) => month.marketing);
  const utilitySeries = months.map((month) => month.utility);
  const paidSeries = months.map((month) => month.paid);
  const pendingSeries = months.map((month) => month.pending);
  const clientSeries = aggregates.statusMix.map((entry) => entry.count);
  const hasSeries = months.length > 1;

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground">
      <div className="app-backdrop" aria-hidden="true" />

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
                Message volume &amp; collections · {rangeLabel(dataset.months)}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {isStatic ? (
              <span className="hidden items-center gap-1.5 rounded-full border border-sky-300/60 bg-sky-500/10 px-2.5 py-1 text-[10.5px] font-medium text-sky-700 md:inline-flex dark:border-sky-800 dark:text-sky-300">
                <CalendarDays className="size-3" />
                Snapshot
                <span className="text-sky-600/70 dark:text-sky-400/70">· {snapshotDateStr}</span>
              </span>
            ) : (
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-300/60 bg-emerald-500/10 px-2.5 py-1 text-[10.5px] font-medium text-emerald-700 md:inline-flex dark:border-emerald-800 dark:text-emerald-300">
                <span className="live-dot text-emerald-500" aria-hidden="true" />
                Live
                <span className="text-emerald-600/70 dark:text-emerald-400/70" suppressHydrationWarning>
                  · {timeAgo(lastFetched)}
                </span>
              </span>
            )}

            {isStatic ? (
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
            ) : (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => load()}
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
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1480px] px-3 pb-16 pt-4 sm:px-4 sm:pt-6 lg:px-8">
        {/* Hero */}
        <section
          id="overview"
          aria-labelledby="hero-title"
          className="section-anchor hero-frame enter mb-5 sm:mb-7"
        >
          <div className="relative grid gap-4 p-5 sm:gap-6 sm:p-7 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-2 lg:p-9 xl:p-11">
            <div className="relative z-10 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className="border-border/80 bg-card/70 backdrop-blur">
                  <Sparkles className="size-3 text-primary" /> Stakeholder report · {rangeLabel(dataset.months)}
                </Badge>
                <Badge
                  variant={dataset.source === "seed" ? "warning" : "success"}
                  className="backdrop-blur"
                >
                  {dataset.source === "seed" ? <AlertCircle className="size-3" /> : <CheckCircle2 className="size-3" />}
                  {sourceLabel}
                </Badge>
              </div>

              <h1
                id="hero-title"
                className="mt-4 max-w-3xl font-display text-[28px] font-semibold leading-[1.06] tracking-[-0.035em] text-balance sm:text-4xl lg:text-[42px] xl:text-[50px]"
              >
                WhatsApp messaging &amp;{" "}
                <span className="gradient-text">collections performance</span>
              </h1>
              <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-muted-foreground sm:text-sm">
                Per-clinic message volume, marketing vs utility split, and month-wise paid vs
                pending amounts across {num(totals.clients)} accounts.
              </p>

              <dl className="mt-5 flex flex-wrap gap-2">
                <div className="rounded-xl border border-border/70 bg-card/65 px-3 py-2 shadow-sm backdrop-blur-sm">
                  <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Period
                  </dt>
                  <dd className="mt-0.5 text-xs font-semibold sm:text-[13px]">
                    {singleMonth ? monthLabel(singleMonth) : rangeLabel(dataset.months)}
                  </dd>
                </div>
                <div className="rounded-xl border border-border/70 bg-card/65 px-3 py-2 shadow-sm backdrop-blur-sm">
                  <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Accounts
                  </dt>
                  <dd className="mt-0.5 text-xs font-semibold tabular sm:text-[13px]">
                    {num(totals.clients)}
                  </dd>
                </div>
                <div className="rounded-xl border border-border/70 bg-card/65 px-3 py-2 shadow-sm backdrop-blur-sm">
                  <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                    Last month
                  </dt>
                  <dd className="mt-0.5 text-xs font-semibold sm:text-[13px]">
                    {lastMonth ? monthLabel(lastMonth.month) : "—"}
                  </dd>
                </div>
              </dl>

              <div className="no-print mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                {isStatic ? (
                  <Button size="lg" onClick={() => window.print()} className="w-full sm:w-auto">
                    <Printer /> Print / Save PDF
                  </Button>
                ) : (
                  <>
                    <Button size="lg" asChild className="w-full sm:w-auto">
                      <a href={reportDownloadHref}>
                        <Download /> Export report
                      </a>
                    </Button>
                    <Button variant="outline" size="lg" asChild className="w-full sm:w-auto">
                      <a href={reportHref} target="_blank" rel="noreferrer">
                        <ExternalLink /> Preview report
                      </a>
                    </Button>
                  </>
                )}
                <a
                  href="#charts"
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-card/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  Explore insights <ArrowDown className="size-4" />
                </a>
              </div>
            </div>

            <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[380px] lg:max-w-[480px]">
              <HeroIllustration className="h-auto w-full" />
            </div>
          </div>
        </section>

        {dataset.source === "seed" ? (
          <div className="no-print mb-5 flex items-start gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/85 p-3.5 text-xs text-amber-900 shadow-sm sm:mb-7 sm:items-center dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
            <span className="icon-tile size-8 shrink-0 bg-amber-500/15 text-amber-600 dark:text-amber-300">
              <AlertCircle className="size-4" />
            </span>
            <p className="min-w-0 leading-relaxed">
              <span className="font-semibold">Sample dataset loaded.</span> Connect the Google Sheet
              or import a CSV to see live billing numbers.
            </p>
          </div>
        ) : null}

        {/* Filters */}
        <Card className="glass-panel no-print mb-5 rounded-2xl border-border/70 p-3 sm:mb-7 sm:p-4">
          <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
            <div className="relative min-w-0 flex-1 xl:max-w-[340px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={filters.search ?? ""}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, search: event.target.value }))
                }
                placeholder="Search clinic, doctor, POC, email…"
                className="pl-9"
                aria-label="Search clients"
              />
            </div>
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
              <Select
                value={filters.status ?? "all"}
                onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
                aria-label="Filter by account status"
              >
                <option value="all">All statuses</option>
                {statusOptions.map(([status, count]) => (
                  <option key={status} value={status}>
                    {status} ({count})
                  </option>
                ))}
              </Select>
              <Select
                value={filters.service ?? "all"}
                onChange={(event) => setFilters((prev) => ({ ...prev, service: event.target.value }))}
                aria-label="Filter by service type"
              >
                <option value="all">All plans</option>
                <option value="Prepaid">Prepaid</option>
                <option value="Postpaid">Postpaid</option>
                <option value="Other">Other</option>
              </Select>
              <Select
                value={filters.month ?? "all"}
                onChange={(event) => setFilters((prev) => ({ ...prev, month: event.target.value }))}
                aria-label="Filter by month"
              >
                <option value="all">All months</option>
                {monthOptions.map((month) => (
                  <option key={month} value={month}>
                    {monthLabel(month)}
                  </option>
                ))}
              </Select>
              <Select
                value={filters.payment ?? "all"}
                onChange={(event) =>
                  setFilters((prev) => ({ ...prev, payment: event.target.value as PaymentFilter }))
                }
                aria-label="Filter by payment state"
              >
                <option value="all">Any payment</option>
                <option value="pending">Pending</option>
                <option value="partial">Partly paid</option>
                <option value="paid">Fully paid</option>
              </Select>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2.5 border-t border-border/60 pt-3 lg:flex-row lg:items-center lg:justify-between">
            <p className="text-[11.5px] leading-relaxed text-muted-foreground">
              Showing <span className="font-semibold text-foreground">{num(totals.clients)}</span> of{" "}
              <span className="font-semibold text-foreground">{num(dataset.clients.length)}</span> clients ·{" "}
              {money(totals.billed)} billed ·{" "}
              <span className={cn(totals.pending > 0 && "font-medium text-rose-600 dark:text-rose-400")}>
                {money(totals.pending)}
              </span>{" "}
              pending
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {!isStatic ? (
                <div className="mr-1 flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-2.5 py-1">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoRefresh}
                    aria-label="Toggle automatic refresh"
                    onClick={() => setAutoRefresh((value) => !value)}
                    className={cn(
                      "relative h-4 w-8 shrink-0 rounded-full transition-colors",
                      autoRefresh ? "bg-primary" : "bg-muted-foreground/30",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 size-3 rounded-full bg-white shadow transition-all duration-300",
                        autoRefresh ? "left-[18px]" : "left-0.5",
                      )}
                    />
                  </button>
                  <span className="whitespace-nowrap text-[10.5px] text-muted-foreground">
                    Auto 30s
                  </span>
                </div>
              ) : null}
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => clearFilter(chip.key)}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/8 px-2.5 py-1 text-[10.5px] font-medium text-foreground transition-colors hover:bg-primary/15"
                >
                  {chip.label}
                  <X className="size-3 text-muted-foreground" />
                </button>
              ))}
              {filtered ? (
                <Button variant="ghost" size="sm" onClick={() => setFilters(EMPTY_FILTERS)}>
                  <X /> Reset all
                </Button>
              ) : null}
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadClientsCsv(aggregates.clients, periodKey, periodLabel)}
                disabled={aggregates.clients.length === 0}
                title="Download the current filtered client view as CSV"
              >
                <Download /> CSV
              </Button>
            </div>
          </div>
        </Card>

        {/* KPI cards */}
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

        {/* Executive insights */}
        <Reveal id="insights" className="section-anchor">
          <ExecutiveSummary insights={insights} periodLabel={periodLabel} />
        </Reveal>

        {/* Charts */}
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
            <Card className="card-lift min-w-0 overflow-hidden xl:col-span-2">
              <CardHeader className="flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="icon-tile size-9 shrink-0 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
                    <TrendingUp className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <CardTitle>Monthly message volume</CardTitle>
                    <CardDescription>Marketing, utility, auth &amp; service messages</CardDescription>
                  </div>
                </div>
                <ChartLegend
                  items={[
                    { label: "Marketing", color: categoryColors.marketing },
                    { label: "Utility", color: categoryColors.utility },
                    { label: "Auth", color: categoryColors.authentication },
                    { label: "Service", color: categoryColors.service },
                  ]}
                />
              </CardHeader>
              <CardContent>
                <VolumeTrendChart months={months} />
              </CardContent>
            </Card>

            <Card className="card-lift min-w-0 overflow-hidden">
              <CardHeader className="flex-row items-start gap-3">
                <span className="icon-tile size-9 shrink-0 bg-sky-500/12 text-sky-600 dark:text-sky-300">
                  <Users className="size-4" />
                </span>
                <div className="min-w-0">
                  <CardTitle>Account mix</CardTitle>
                  <CardDescription>Distribution across the book</CardDescription>
                </div>
              </CardHeader>
              <CardContent>
                <StatusDonut
                  entries={aggregates.statusMix}
                  total={totals.clients}
                  centerLabel="accounts"
                />
                <div className="mt-4 grid gap-1.5 rounded-2xl border border-border/70 bg-muted/25 p-2.5 sm:grid-cols-3 xl:grid-cols-1">
                  <MetricRow label="Prepaid clients" value={num(totals.prepaidClients)} />
                  <MetricRow label="Postpaid clients" value={num(totals.postpaidClients)} />
                  <MetricRow label="Active accounts" value={num(totals.activeClients)} />
                </div>
              </CardContent>
            </Card>

            <Card className="card-lift min-w-0 overflow-hidden xl:col-span-2">
              <CardHeader className="flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="icon-tile size-9 shrink-0 bg-violet-500/12 text-violet-600 dark:text-violet-300">
                    <Wallet className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <CardTitle>Billed vs collected vs pending</CardTitle>
                    <CardDescription>Monthly revenue and collection efficiency</CardDescription>
                  </div>
                </div>
                <ChartLegend
                  items={[
                    { label: "Collected", color: "#10b981" },
                    { label: "Pending", color: "#f43f5e" },
                    { label: "Collection %", color: "#8b5cf6" },
                  ]}
                />
              </CardHeader>
              <CardContent>
                <RevenueChart months={months} />
              </CardContent>
            </Card>

            <Card className="card-lift min-w-0 overflow-hidden">
              <CardHeader className="flex-row items-start gap-3">
                <span className="icon-tile size-9 shrink-0 bg-amber-500/14 text-amber-600 dark:text-amber-300">
                  <CheckCircle2 className="size-4" />
                </span>
                <div className="min-w-0">
                  <CardTitle>Collection progress</CardTitle>
                  <CardDescription>
                    Target {pct(dataset.settings.collectionTargetPct, 0)} collected each month
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="space-y-3.5">
                {months.map((month) => (
                  <div key={month.month} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="flex items-center gap-1.5 font-medium">
                        <span
                          className={cn(
                            "size-1.5 rounded-full",
                            month.collectionPct >= dataset.settings.collectionTargetPct
                              ? "bg-emerald-500"
                              : month.collectionPct >= 80
                                ? "bg-amber-500"
                                : "bg-rose-500",
                          )}
                        />
                        {month.label}
                      </span>
                      <span className="tabular text-muted-foreground">
                        {pct(month.collectionPct, 0)} · {money(month.paid)}
                      </span>
                    </div>
                    <Progress
                      value={month.collectionPct}
                      indicatorClassName={
                        month.collectionPct >= dataset.settings.collectionTargetPct
                          ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                          : month.collectionPct >= 80
                            ? "bg-gradient-to-r from-amber-500 to-yellow-400"
                            : "bg-gradient-to-r from-rose-500 to-orange-400"
                      }
                    />
                  </div>
                ))}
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
                      {num(lastMonth.total)} of {num(dataset.settings.monthlyVolumeTarget)} messages
                    </p>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          </div>

          <div className="mt-4 grid min-w-0 gap-4">
            <Card className="card-lift min-w-0 overflow-hidden">
              <CardHeader className="flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="icon-tile size-9 shrink-0 bg-rose-500/12 text-rose-600 dark:text-rose-300">
                    <Megaphone className="size-4" />
                  </span>
                  <div className="min-w-0">
                    <CardTitle>Top clients by volume</CardTitle>
                    <CardDescription>
                      {filters.month && filters.month !== "all"
                        ? `${monthLabel(filters.month)} message volume, stacked by category`
                        : "Five-month message volume, stacked by category"}
                    </CardDescription>
                  </div>
                </div>
                <ChartLegend
                  items={[
                    { label: "Marketing", color: categoryColors.marketing },
                    { label: "Utility", color: categoryColors.utility },
                    { label: "Auth + service", color: categoryColors.authentication },
                  ]}
                />
              </CardHeader>
              <CardContent>
                <TopClientsChart
                  clients={aggregates.topClients}
                  totalCount={aggregates.clients.length}
                />
              </CardContent>
            </Card>

            <Card className="card-lift min-w-0 overflow-hidden">
              <CardHeader className="flex-row items-start gap-3">
                <span className="icon-tile size-9 shrink-0 bg-sky-500/12 text-sky-600 dark:text-sky-300">
                  <CalendarDays className="size-4" />
                </span>
                <div className="min-w-0">
                  <CardTitle>Monthly breakdown</CardTitle>
                  <CardDescription>Usage, billing and collection by month</CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-0 pb-0">
                <MonthlyBreakdownTable months={months} settings={dataset.settings} />
              </CardContent>
            </Card>
          </div>
        </Reveal>

        {/* Client usage */}
        <Reveal id="clients" className="section-anchor mb-5 sm:mb-7">
          <SectionHeading
            id="clients-title"
            eyebrow="Accounts"
            title="Per-client usage"
            description={`Total messages, marketing vs utility split and billing from ${
              filters.month && filters.month !== "all"
                ? monthLabel(filters.month)
                : rangeLabel(dataset.months)
            }. Tap a row or card for the monthly breakdown.`}
            icon={Table2}
            right={
              <Badge variant="secondary" className="shrink-0">
                {num(aggregates.clients.length)} clients
              </Badge>
            }
          />
          <Card className="overflow-hidden">
            <CardContent className="p-4 sm:p-5">
              <ClientUsageTable clients={aggregates.clients} showContacts={!isStatic} />
            </CardContent>
          </Card>
        </Reveal>

        {/* Client directory */}
        <Reveal id="directory" className="section-anchor mb-5 sm:mb-7">
          <SectionHeading
            id="directory-title"
            eyebrow="Directory"
            title="Client master & prepaid / postpaid book"
            description="Account status, billing model, latest bill, balance and POC details from the billing sheet."
            icon={Database}
            right={
              <Badge variant="outline" className="shrink-0 bg-card/60">
                Prepaid + postpaid
              </Badge>
            }
          />
          <Card className="overflow-hidden">
            <CardContent className="p-0 pt-4">
              <ClientDirectory
                clients={aggregates.clients}
                lastMonthLabel={lastMonth ? monthLabel(lastMonth.month) : "—"}
                showContacts={!isStatic}
                planLocked={Boolean(filters.service && filters.service !== "all")}
              />
            </CardContent>
          </Card>
        </Reveal>

        {isStatic ? null : (
          <Reveal id="data" className="section-anchor">
            <SyncPanel
              dataset={dataset}
              syncing={syncing}
              importing={importing}
              onSync={handleSync}
              onImport={handleImport}
              onReset={handleReset}
            />
          </Reveal>
        )}

        <footer className="mt-8 flex flex-col gap-3 border-t border-border/70 pt-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-sky-500 text-[10px] font-bold text-white">
              N
            </span>
            <p className="min-w-0 leading-relaxed">
              NRT Doctors WABA billing dashboard · {isStatic ? "static snapshot" : "local SQLite"} ·{" "}
              {dataset.source === "seed" ? "sample data" : "synced data"} · generated{" "}
              <span suppressHydrationWarning>
                {new Date(dataset.generatedAt).toLocaleString("en-IN")}
              </span>
            </p>
          </div>
          <p className="leading-relaxed tabular">
            {rangeLabel(dataset.months)} · {num(totals.total)} messages · {money(totals.paid)}{" "}
            collected
          </p>
        </footer>
      </main>

      {notice ? (
        <div
          role="status"
          className={cn(
            "animate-pop fixed bottom-4 left-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-start gap-3 rounded-2xl border p-4 text-sm shadow-2xl backdrop-blur-xl sm:bottom-5 sm:left-auto sm:right-5 sm:w-[min(92vw,380px)]",
            notice.tone === "success"
              ? "border-emerald-300/70 bg-emerald-50/95 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/90 dark:text-emerald-100"
              : "border-rose-300/70 bg-rose-50/95 text-rose-900 dark:border-rose-900 dark:bg-rose-950/90 dark:text-rose-100",
          )}
        >
          {notice.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
          )}
          <p className="min-w-0 flex-1 leading-relaxed">{notice.text}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded-lg p-1 opacity-60 transition-opacity hover:opacity-100"
            aria-label="Dismiss"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
