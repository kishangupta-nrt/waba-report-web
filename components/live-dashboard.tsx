"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Download,
  ExternalLink,
  Filter,
  Megaphone,
  MessageSquare,
  Printer,
  RefreshCw,
  Search,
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
import { SyncPanel } from "@/components/sync-panel";
import { MonthlyBreakdownTable } from "@/components/monthly-table";
import { ClientUsageTable } from "@/components/client-table";
import { ClientDirectory } from "@/components/client-directory";
import {
  ChartLegend,
  RevenueChart,
  StatusDonut,
  TopClientsChart,
  VolumeTrendChart,
} from "@/components/charts";
import { aggregate, statusKey } from "@/lib/aggregate";
import { categoryColors } from "@/lib/colors";
import { downloadClientsCsv } from "@/lib/export";
import { money, num, pct, timeAgo } from "@/lib/format";
import { monthLabel, rangeLabel } from "@/lib/months";
import { cn } from "@/lib/utils";
import type { ClientFilters, Dataset, PaymentFilter } from "@/lib/types";

type Notice = { tone: "success" | "error"; text: string };
type DashboardMode = "live" | "static";

const EMPTY_FILTERS: ClientFilters = {
  status: "all",
  service: "all",
  search: "",
  month: "all",
  payment: "all",
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { staggerChildren: 0.1 } },
};

const [filterTrigger, setFilterTrigger] = useState(0);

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
  const [restored, setRestored] = useState(false);

  const aggregates = useMemo(() => aggregate(dataset, filters), [dataset, filters]);
  const { totals, months } = aggregates;
  const lastMonth = months[months.length - 1];
  const filtered = hasActiveFilters(filters);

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

  // Restore a shared filtered view from the URL (query params only).
  useEffect(() => {
    const next = readFiltersFromUrl();
    if (next) setFilters(next);
    setRestored(true);
  }, []);

  // Keep the address bar in sync so stakeholders can copy the current view.
  useEffect(() => {
    if (typeof window === "undefined" || !restored) return;
    const qs = filtersToParams(filters).toString();
    const url = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
    if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== url) {
      window.history.replaceState(null, "", url);
    }
  }, [filters, restored]);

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
      if (!silent) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!autoRefresh || isStatic) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, 30000);
    return () => clearInterval(timer);
  }, [autoRefresh, isStatic, load]);

  useEffect(() => {
    setFilterTrigger((t) => t + 1);
  }, [filters.status, filters.service, filters.month, filters.payment]);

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
        text: `Synced ${num(json.rowsApplied)} rows from Google Sheets${
          json.warnings?.length ? ` · ${json.warnings.length} warning(s)` : ""
        }.`,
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

  const snapshotDate = new Date(dataset.generatedAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const singleMonth = filters.month && filters.month !== "all" ? filters.month : null;
  const periodKey = singleMonth
    ? singleMonth
    : `${dataset.months[0]}-to-${dataset.months.at(-1)}`;
  const periodLabel = singleMonth ? monthLabel(singleMonth) : rangeLabel(dataset.months);
  const filterQuery = filtersToParams(filters).toString();
  const reportHref = filterQuery ? `/api/report/html?${filterQuery}` : "/api/report/html";
  const reportDownloadHref = `${reportHref}${filterQuery ? "&" : "?"}download=1`;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-xl no-print">
        <div className="mx-auto flex h-16 max-w-[1480px] items-center gap-3 px-4 lg:px-8">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-sm">
            N
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight">NRT Doctors · WABA Billing</p>
            <p className="hidden text-[11px] text-muted-foreground sm:block">
              Message volume &amp; collections · {rangeLabel(dataset.months)}
            </p>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {isStatic ? (
              <span className="hidden items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700 md:inline-flex dark:border-sky-900 dark:bg-sky-950/60 dark:text-sky-300">
                <CalendarDays className="size-3" />
                Snapshot
                <span className="text-sky-600/70 dark:text-sky-400/70">· {snapshotDate}</span>
              </span>
            ) : (
              <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 md:inline-flex dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-70" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                </span>
                Live
                <span className="text-emerald-600/70 dark:text-emerald-400/70" suppressHydrationWarning>
                  · {timeAgo(lastFetched)}
                </span>
              </span>
            )}

            {isStatic ? (
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer />
                <span className="hidden sm:inline">Print / PDF</span>
              </Button>
            ) : (
              <>
                <Button variant="outline" size="sm" onClick={() => load()} disabled={refreshing}>
                  <RefreshCw className={cn(refreshing && "animate-spin")} />
                  <span className="hidden sm:inline">Refresh</span>
                </Button>
                <Button variant="outline" size="sm" asChild className="hidden lg:inline-flex">
                  <a href={reportHref} target="_blank" rel="noreferrer">
                    <ExternalLink /> Preview report
                  </a>
                </Button>
                <Button size="sm" asChild>
                  <a href={reportDownloadHref}>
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

      <main className="mx-auto max-w-[1480px] px-4 pb-16 lg:px-8">
        <section className="relative -mx-4 mb-6 overflow-hidden border-b border-border/60 px-4 py-8 lg:-mx-8 lg:px-8">
          <div className="pointer-events-none absolute inset-0 grid-fade opacity-60" />
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div>
              <Badge variant="outline" className="mb-3 bg-card/70">
                <Filter className="size-3" /> Stakeholder report · {rangeLabel(dataset.months)}
              </Badge>
              <h1 className="max-w-3xl text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
                WhatsApp Business messaging &amp; collections performance
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
                Per-clinic message volume, marketing vs utility split, and month-wise paid vs
                pending amounts across {num(totals.clients)} accounts.
              </p>
            </div>
            <dl className="grid grid-cols-3 gap-4 text-xs sm:gap-8">
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Period</dt>
                <dd className="mt-1 font-medium">
                  {filters.month && filters.month !== "all" ? monthLabel(filters.month) : rangeLabel(dataset.months)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Accounts</dt>
                <dd className="mt-1 font-medium tabular">{num(totals.clients)}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-wide text-muted-foreground">Last month</dt>
                <dd className="mt-1 font-medium">{lastMonth ? monthLabel(lastMonth.month) : "—"}</dd>
              </div>
            </dl>
          </div>
          {dataset.source === "seed" ? (
            <div className="relative mt-5 inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-1.5 text-[11px] text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              <AlertCircle className="size-3.5" />
              Showing the bundled sample dataset. Connect the Google Sheet or import a CSV to see
              live billing numbers.
            </div>
          ) : null}
        </section>

        <Card className="mb-6 p-3 no-print">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative flex-1">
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
              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                <Select
                  value={filters.status ?? "all"}
                  onChange={(event) => setFilters((prev) => ({ ...prev, status: event.target.value }))}
                  aria-label="Filter by account status"
                  className="sm:w-44"
                >
                  <option value="all">All account statuses</option>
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
                  className="sm:w-36"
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
                  className="sm:w-36"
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
                  onChange={(event) => setFilters((prev) => ({ ...prev, payment: event.target.value as PaymentFilter }))}
                  aria-label="Filter by payment state"
                  className="sm:w-40"
                >
                  <option value="all">Any payment state</option>
                  <option value="pending">Pending</option>
                  <option value="partial">Partly paid</option>
                  <option value="paid">Fully paid</option>
                </Select>
                {!isStatic ? (
                  <div className="col-span-2 flex items-center justify-end gap-2 sm:col-span-1 lg:justify-start">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={autoRefresh}
                      aria-label="Toggle automatic refresh"
                      onClick={() => setAutoRefresh((value) => !value)}
                      className={cn(
                        "relative h-5 w-9 shrink-0 rounded-full transition-colors",
                        autoRefresh ? "bg-primary" : "bg-muted",
                      )}
                    >
                      <span
                        className={cn(
                          "absolute top-0.5 size-4 rounded-full bg-white shadow transition-all",
                          autoRefresh ? "left-[18px]" : "left-0.5",
                        )}
                      />
                    </button>
                    <span className="whitespace-nowrap text-[11px] text-muted-foreground">
                      Auto-refresh 30s
                    </span>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-border/70 pt-3">
              <p className="text-xs text-muted-foreground">
                Showing{" "}
                <span className="font-medium text-foreground">{num(totals.clients)}</span> of{" "}
                <span className="font-medium text-foreground">{num(dataset.clients.length)}</span>{" "}
                clients · {money(totals.billed)} billed ·{" "}
                <span className={cn(totals.pending > 0 && "text-rose-600 dark:text-rose-400")}>
                  {money(totals.pending)}
                </span>{" "}
                pending
              </p>
              <div className="ml-auto flex flex-wrap items-center gap-1.5">
                {activeChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => clearFilter(chip.key)}
                    className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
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
          </div>
        </Card>

        <section aria-label="Key metrics" className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            <KpiCard
              label="Total message volume"
              value={num(totals.total)}
              hint={`${num(Math.round(totals.averageMonthlyVolume))} avg / month`}
              icon={MessageSquare}
              tone="emerald"
              delta={totals.lastMonthDeltaPct}
            />
            <KpiCard
              label="Marketing messages"
              value={num(totals.marketing)}
              hint={`${pct(totals.total ? (totals.marketing / totals.total) * 100 : 0)} of volume`}
              icon={Megaphone}
              tone="violet"
            />
            <KpiCard
              label="Utility messages"
              value={num(totals.utility)}
              hint={`${pct(totals.total ? (totals.utility / totals.total) * 100 : 0)} of volume`}
              icon={Zap}
              tone="sky"
            />
            <KpiCard
              label="Collected"
              value={money(totals.paid)}
              hint={`${pct(totals.collectionPct)} of ${money(totals.billed)} billed`}
              icon={Wallet}
              tone="emerald"
            />
            <KpiCard
              label="Pending"
              value={money(totals.pending)}
              hint={`${pct(totals.billed ? (totals.pending / totals.billed) * 100 : 0)} of billed outstanding`}
              icon={AlertCircle}
              tone="rose"
            />
            <KpiCard
              label="Client accounts"
              value={num(totals.clients)}
              hint={`${totals.activeClients} active · ${totals.prepaidClients} prepaid · ${totals.postpaidClients} postpaid`}
              icon={Users}
              tone="slate"
            />
          </motion.div>
        </section>

        {filterTrigger > 0 && (
          <div className="mt-3 p-3 bg-blue-50 rounded-lg text-sm text-blue-600">
            <span className="font-medium">Current view is filtered</span>
            <span className="ml-2 cursor-pointer" onClick={() => setFilterTrigger(0)}>
              reset
            </span>
          </div>
        )}

        <section aria-label="Charts" className="mb-6 grid gap-4 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>Monthly message volume</CardTitle>
                <CardDescription>Marketing, utility, auth &amp; service messages</CardDescription>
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

          <Card>
            <CardHeader>
              <CardTitle>Account mix</CardTitle>
              <CardDescription>Distribution across the book</CardDescription>
            </CardHeader>
            <CardContent>
              <StatusDonut
                entries={aggregates.statusMix}
                total={totals.clients}
                centerLabel="accounts"
              />
              <div className="mt-4 grid gap-2 rounded-lg border border-border bg-muted/25 p-3 text-xs sm:grid-cols-3 xl:grid-cols-1">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Prepaid clients</span>
                  <span className="font-medium tabular">{num(totals.prepaidClients)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Postpaid clients</span>
                  <span className="font-medium tabular">{num(totals.postpaidClients)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Active accounts</span>
                  <span className="font-medium tabular">{num(totals.activeClients)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="xl:col-span-2">
            <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
              <div>
                <CardTitle>Billed vs collected vs pending</CardTitle>
                <CardDescription>Monthly revenue and collection efficiency</CardDescription>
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

          <Card>
            <CardHeader>
              <CardTitle>Collection progress</CardTitle>
              <CardDescription>
                Target {pct(dataset.settings.collectionTargetPct, 0)} collected each month
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {months.map((month) => (
                <div key={month.month} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{month.label}</span>
                    <span className="tabular text-muted-foreground">
                      {pct(month.collectionPct, 0)} · {money(month.paid)}
                    </span>
                  </div>
                  <Progress
                    value={month.collectionPct}
                    indicatorClassName={
                      month.collectionPct >= dataset.settings.collectionTargetPct
                        ? "bg-emerald-500"
                        : month.collectionPct >= 80
                          ? "bg-amber-500"
                          : "bg-rose-500"
                    }
                  />
                </div>
              ))}
              {lastMonth ? (
                <div className="mt-4 rounded-lg border border-border bg-muted/25 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium">{lastMonth.label} volume vs target</span>
                    <span className="tabular text-muted-foreground">
                      {pct(lastMonth.volumeProgressPct, 0)}
                    </span>
                  </div>
                  <Progress value={lastMonth.volumeProgressPct} className="mt-2" />
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    {num(lastMonth.total)} of {num(dataset.settings.monthlyVolumeTarget)} messages
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </section>

        <section className="mb-6 grid gap-4 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Top clients by volume</CardTitle>
              <CardDescription>
                {filters.month && filters.month !== "all"
                  ? `${monthLabel(filters.month)} message volume, stacked by category`
                  : "Five-month message volume, stacked by category"}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TopClientsChart clients={aggregates.topClients} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Monthly breakdown</CardTitle>
              <CardDescription>Usage, billing and collection by month</CardDescription>
            </CardHeader>
            <CardContent className="px-0 pb-0">
              <MonthlyBreakdownTable months={months} settings={dataset.settings} />
            </CardContent>
          </Card>
        </section>

        <Card className="mb-6">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Per-client usage</CardTitle>
              <CardDescription>
                Total messages, marketing vs utility split and billing from{" "}
                {filters.month && filters.month !== "all"
                  ? monthLabel(filters.month)
                  : rangeLabel(dataset.months)}
                . Click a row for the monthly breakdown.
              </CardDescription>
            </div>
            <Badge variant="secondary" className="shrink-0">
              {num(aggregates.clients.length)} clients
            </Badge>
          </CardHeader>
          <CardContent className="px-5">
            <ClientUsageTable clients={aggregates.clients} showContacts={!isStatic} />
          </CardContent>
        </Card>

        <Card className="mb-6">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>Client master &amp; prepaid / postpaid book</CardTitle>
              <CardDescription>
                Account status, billing model, November bill, balance and POC details from the
                billing sheet.
              </CardDescription>
            </div>
            <Badge variant="outline" className="shrink-0">
              Prepaid + postpaid
            </Badge>
          </CardHeader>
          <CardContent className="p-0 pt-1">
            <ClientDirectory
              clients={aggregates.clients}
              lastMonthLabel={lastMonth ? monthLabel(lastMonth.month) : "—"}
              showContacts={!isStatic}
              planLocked={Boolean(filters.service && filters.service !== "all")}
            />
          </CardContent>
        </Card>

        {isStatic ? null : (
          <SyncPanel
            dataset={dataset}
            syncing={syncing}
            importing={importing}
            onSync={handleSync}
            onImport={handleImport}
            onReset={handleReset}
          />
        )}

        <footer className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-border pt-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center">
          <p>
            NRT Doctors WABA billing dashboard ·{" "}
            {isStatic ? "static snapshot" : "local SQLite"} ·{" "}
            {dataset.source === "seed" ? "sample data" : "synced data"} · generated{" "}
            <span suppressHydrationWarning>{new Date(dataset.generatedAt).toLocaleString("en-IN")}</span>
          </p>
          <p>
            {rangeLabel(dataset.months)} · {num(totals.total)} messages · {money(totals.paid)}{" "}
            collected
          </p>
        </footer>
      </main>

      {notice ? (
        <div
          role="status"
          className={cn(
            "fixed bottom-5 right-5 z-50 flex w-[min(92vw,380px)] items-start gap-3 rounded-xl border p-4 text-sm shadow-xl",
            notice.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-100"
              : "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-100",
          )}
        >
          {notice.tone === "success" ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
          )}
          <p className="flex-1 leading-relaxed">{notice.text}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="rounded p-0.5 opacity-60 hover:opacity-100"
            aria-label="Dismiss"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
