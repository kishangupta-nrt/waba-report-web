"use client";

import type { Dispatch, SetStateAction } from "react";
import { Download, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { money, num } from "@/lib/format";
import { monthLabel } from "@/lib/months";
import { cn } from "@/lib/utils";
import type { ClientFilters, DashboardAggregates, PaymentFilter } from "@/lib/types";

function FilterControls({
  filters,
  setFilters,
  statusOptions,
  monthOptions,
}: {
  filters: ClientFilters;
  setFilters: Dispatch<SetStateAction<ClientFilters>>;
  statusOptions: Array<[string, number]>;
  monthOptions: string[];
}) {
  return (
    <>
      <div className="relative min-w-0 flex-1 xl:max-w-[340px]">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={filters.search ?? ""}
          onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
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
    </>
  );
}

function AutoRefreshSwitch({
  autoRefresh,
  onToggle,
}: {
  autoRefresh: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="mr-1 flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-2.5 py-1">
      <button
        type="button"
        role="switch"
        aria-checked={autoRefresh}
        aria-label="Toggle automatic refresh"
        onClick={onToggle}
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
      <span className="whitespace-nowrap text-[10.5px] text-muted-foreground">Auto 30s</span>
    </div>
  );
}

export function DashboardFilters({
  filters,
  setFilters,
  statusOptions,
  monthOptions,
  totals,
  totalClients,
  activeChips,
  filtered,
  isStatic,
  autoRefresh,
  onToggleAutoRefresh,
  onClearFilter,
  onResetFilters,
  onDownloadCsv,
  canDownloadCsv,
}: {
  filters: ClientFilters;
  setFilters: Dispatch<SetStateAction<ClientFilters>>;
  statusOptions: Array<[string, number]>;
  monthOptions: string[];
  totals: DashboardAggregates["totals"];
  totalClients: number;
  activeChips: Array<{ key: keyof ClientFilters; label: string }>;
  filtered: boolean;
  isStatic: boolean;
  autoRefresh: boolean;
  onToggleAutoRefresh: () => void;
  onClearFilter: (key: keyof ClientFilters) => void;
  onResetFilters: () => void;
  onDownloadCsv: () => void;
  canDownloadCsv: boolean;
}) {
  return (
    <Card className="glass-panel no-print mb-5 rounded-2xl border-border/70 p-3 sm:mb-7 sm:p-4">
      <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
        <FilterControls
          filters={filters}
          setFilters={setFilters}
          statusOptions={statusOptions}
          monthOptions={monthOptions}
        />
      </div>

      <div className="mt-3 flex flex-col gap-2.5 border-t border-border/60 pt-3 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-[11.5px] leading-relaxed text-muted-foreground">
          Showing <span className="font-semibold text-foreground">{num(totals.clients)}</span> of{" "}
          <span className="font-semibold text-foreground">{num(totalClients)}</span> clients ·{" "}
          {money(totals.billed)} billed ·{" "}
          <span className={cn(totals.pending > 0 && "font-medium text-rose-600 dark:text-rose-400")}>
            {money(totals.pending)}
          </span>{" "}
          pending
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {!isStatic ? (
            <AutoRefreshSwitch autoRefresh={autoRefresh} onToggle={onToggleAutoRefresh} />
          ) : null}
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => onClearFilter(chip.key)}
              className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/8 px-2.5 py-1 text-[10.5px] font-medium text-foreground transition-colors hover:bg-primary/15"
            >
              {chip.label}
              <X className="size-3 text-muted-foreground" />
            </button>
          ))}
          {filtered ? (
            <Button variant="ghost" size="sm" onClick={onResetFilters}>
              <X /> Reset all
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            onClick={onDownloadCsv}
            disabled={!canDownloadCsv}
            title="Download the current filtered client view as CSV"
          >
            <Download /> CSV
          </Button>
        </div>
      </div>
    </Card>
  );
}
