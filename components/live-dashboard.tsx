"use client";

import { useMemo } from "react";
import { DashboardCharts } from "@/components/dashboard-charts";
import { DashboardFilters } from "@/components/dashboard-filters";
import { DashboardFooter, DashboardToast } from "@/components/dashboard-footer";
import { DashboardHeader } from "@/components/dashboard-header";
import { DashboardHero } from "@/components/dashboard-hero";
import { DashboardKpis } from "@/components/dashboard-kpis";
import {
  ClientUsageSection,
  DirectorySection,
  SyncSection,
} from "@/components/dashboard-tables";
import { ExecutiveSummary } from "@/components/executive-summary";
import { Reveal } from "@/components/reveal";
import { useDashboardActions, useDashboardData } from "@/components/use-dashboard-data";
import { useDashboardFilters } from "@/components/use-dashboard-filters";
import { aggregate, statusKey } from "@/lib/aggregate";
import {
  EMPTY_FILTERS,
  dataSourceLabel,
  filtersToParams,
  hasActiveFilters,
} from "@/lib/dashboard-view";
import { downloadClientsCsv } from "@/lib/export";
import { dateShort } from "@/lib/format";
import { buildInsights } from "@/lib/insights";
import { monthLabel, rangeLabel } from "@/lib/months";
import type { Dataset } from "@/lib/types";

type DashboardMode = "live" | "static";

export function LiveDashboard({
  initialDataset,
  mode = "live",
}: {
  initialDataset: Dataset;
  mode?: DashboardMode;
}) {
  const isStatic = mode === "static";
  const { dataset, refreshing, lastFetched, autoRefresh, setAutoRefresh, load } =
    useDashboardData(initialDataset, isStatic);
  const {
    syncing,
    importing,
    notice,
    setNotice,
    handleSync,
    handleImport,
    handleReset,
    handleRefresh,
  } = useDashboardActions(load);
  const { filters, setFilters, activeChips, clearFilter } = useDashboardFilters();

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

  const query = filtersToParams(filters).toString();
  const reportHref = query ? `/api/report/html?${query}` : "/api/report/html";
  const reportDownloadHref = `${reportHref}${query ? "&" : "?"}download=1`;

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground">
      <div className="app-backdrop" aria-hidden="true" />

      <DashboardHeader
        isStatic={isStatic}
        snapshotDate={dateShort(dataset.generatedAt)}
        lastFetched={lastFetched}
        periodRange={rangeLabel(dataset.months)}
        refreshing={refreshing}
        onRefresh={handleRefresh}
        reportHref={reportHref}
        reportDownloadHref={reportDownloadHref}
      />

      <main className="mx-auto max-w-[1480px] px-3 pb-16 pt-4 sm:px-4 sm:pt-6 lg:px-8">
        <DashboardHero
          dataset={dataset}
          totals={totals}
          lastMonth={lastMonth}
          singleMonth={singleMonth}
          isStatic={isStatic}
          reportHref={reportHref}
          reportDownloadHref={reportDownloadHref}
          sourceLabel={dataSourceLabel(dataset.source)}
        />

        <DashboardFilters
          filters={filters}
          setFilters={setFilters}
          statusOptions={statusOptions}
          monthOptions={monthOptions}
          totals={totals}
          totalClients={dataset.clients.length}
          activeChips={activeChips}
          filtered={filtered}
          isStatic={isStatic}
          autoRefresh={autoRefresh}
          onToggleAutoRefresh={() => setAutoRefresh((value) => !value)}
          onClearFilter={clearFilter}
          onResetFilters={() => setFilters(EMPTY_FILTERS)}
          onDownloadCsv={() => downloadClientsCsv(aggregates.clients, periodKey, periodLabel)}
          canDownloadCsv={aggregates.clients.length > 0}
        />

        <DashboardKpis totals={totals} months={months} statusMix={aggregates.statusMix} />

        <Reveal id="insights" className="section-anchor">
          <ExecutiveSummary insights={insights} periodLabel={periodLabel} />
        </Reveal>

        <DashboardCharts
          totals={totals}
          clientCount={aggregates.clients.length}
          months={months}
          lastMonth={lastMonth}
          statusMix={aggregates.statusMix}
          topClients={aggregates.topClients}
          settings={dataset.settings}
          monthFilter={filters.month}
          periodLabel={periodLabel}
        />

        <ClientUsageSection
          clients={aggregates.clients}
          showContacts={!isStatic}
          selectedMonth={filters.month}
          months={dataset.months}
        />

        <DirectorySection
          clients={aggregates.clients}
          lastMonthLabel={lastMonth ? monthLabel(lastMonth.month) : "—"}
          showContacts={!isStatic}
          planLocked={Boolean(filters.service && filters.service !== "all")}
        />

        {isStatic ? null : (
          <SyncSection
            dataset={dataset}
            syncing={syncing}
            importing={importing}
            onSync={handleSync}
            onImport={handleImport}
            onReset={handleReset}
          />
        )}

        <DashboardFooter dataset={dataset} isStatic={isStatic} totals={totals} />
      </main>

      {notice ? <DashboardToast notice={notice} onDismiss={() => setNotice(null)} /> : null}
    </div>
  );
}
