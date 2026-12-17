"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ClientCard } from "@/components/client-card";
import { ClientRow } from "@/components/client-row";
import { MoneyCell } from "@/components/table-money-cell";
import { money, num, pct } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ClientAggregate } from "@/lib/types";

type SortKey = "name" | "total" | "marketing" | "utility" | "billed" | "paid" | "pending";

const PAGE_SIZE = 12;

const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: "total", label: "Total messages" },
  { value: "billed", label: "Billed" },
  { value: "paid", label: "Collected" },
  { value: "pending", label: "Pending" },
  { value: "marketing", label: "Marketing" },
  { value: "utility", label: "Utility" },
  { value: "name", label: "Client name" },
];

interface Totals {
  total: number;
  marketing: number;
  utility: number;
  billed: number;
  paid: number;
  pending: number;
}

function SortButton({
  label,
  active,
  direction,
  onClick,
  align = "right",
}: {
  label: string;
  active: boolean;
  direction: "asc" | "desc";
  onClick: () => void;
  align?: "left" | "right";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex w-full items-center gap-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] transition-colors hover:text-foreground",
        align === "right" ? "justify-end" : "justify-start",
        active ? "text-foreground" : "text-muted-foreground",
      )}
    >
      {label}
      <ChevronDown
        className={cn(
          "size-3 transition-transform",
          active ? "opacity-100" : "opacity-30",
          active && direction === "asc" && "rotate-180",
        )}
      />
    </button>
  );
}

function SortHeader({
  label,
  sortKey,
  target,
  sortDir,
  onToggle,
  align,
}: {
  label: string;
  sortKey: SortKey;
  target: SortKey;
  sortDir: "asc" | "desc";
  onToggle: (key: SortKey) => void;
  align?: "left" | "right";
}) {
  return (
    <SortButton
      label={label}
      align={align}
      active={sortKey === target}
      direction={sortDir}
      onClick={() => onToggle(target)}
    />
  );
}

function MobileSortBar({
  sortKey,
  sortDir,
  onSortKey,
  onToggleDir,
}: {
  sortKey: SortKey;
  sortDir: "asc" | "desc";
  onSortKey: (value: SortKey) => void;
  onToggleDir: () => void;
}) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <div className="relative min-w-0 flex-1">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
          <ArrowDownWideNarrow className="size-4" />
        </span>
        <Select
          value={sortKey}
          onChange={(event) => onSortKey(event.target.value as SortKey)}
          aria-label="Sort clients by"
          className="pl-9"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              Sort: {option.label}
            </option>
          ))}
        </Select>
      </div>
      <Button
        variant="outline"
        size="icon"
        onClick={onToggleDir}
        aria-label={sortDir === "desc" ? "Sort ascending" : "Sort descending"}
        title={
          sortDir === "desc"
            ? "Currently descending — switch to ascending"
            : "Currently ascending — switch to descending"
        }
      >
        {sortDir === "desc" ? (
          <ArrowDownWideNarrow className="size-4" />
        ) : (
          <ArrowUpNarrowWide className="size-4" />
        )}
      </Button>
    </div>
  );
}

function PageTotalsCard({ totals, count }: { totals: Totals; count: number }) {
  const rows: Array<{ label: string; value: string; tone?: string }> = [
    { label: "Messages", value: num(totals.total) },
    { label: "Billed", value: money(totals.billed) },
    { label: "Collected", value: money(totals.paid), tone: "text-emerald-600 dark:text-emerald-400" },
    { label: "Marketing", value: num(totals.marketing) },
    { label: "Utility", value: num(totals.utility) },
    { label: "Pending", value: money(totals.pending), tone: "text-rose-600 dark:text-rose-400" },
  ];
  return (
    <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold">{count} clients · page total</span>
        <span className="tabular text-muted-foreground">
          {pct(totals.billed ? (totals.paid / totals.billed) * 100 : 0, 0)} collected
        </span>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] sm:grid-cols-3">
        {rows.map((row) => (
          <span key={row.label} className="flex justify-between gap-2">
            <span className="text-muted-foreground">{row.label}</span>
            <span className={cn("font-medium tabular", row.tone)}>{row.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function DesktopClientTable({
  sorted,
  visible,
  totals,
  sortKey,
  sortDir,
  onToggleSort,
  expanded,
  onToggle,
  maxVolume,
  showContacts,
  pageOffset,
}: {
  sorted: ClientAggregate[];
  visible: ClientAggregate[];
  totals: Totals;
  sortKey: SortKey;
  sortDir: "asc" | "desc";
  onToggleSort: (key: SortKey) => void;
  expanded: number | null;
  onToggle: (id: number) => void;
  maxVolume: number;
  showContacts: boolean;
  pageOffset: number;
}) {
  const headerProps = { sortKey, sortDir, onToggle: onToggleSort };
  return (
    <div className="hidden xl:block">
      <Table className="min-w-[1040px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-12 text-right">#</TableHead>
            <TableHead className="min-w-[220px]">
              <SortHeader {...headerProps} label="Client" target="name" align="left" />
            </TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Plan</TableHead>
            <TableHead className="text-right">
              <SortHeader {...headerProps} label="Total msgs" target="total" />
            </TableHead>
            <TableHead className="text-right">
              <SortHeader {...headerProps} label="Marketing" target="marketing" />
            </TableHead>
            <TableHead className="text-right">
              <SortHeader {...headerProps} label="Utility" target="utility" />
            </TableHead>
            <TableHead className="text-right">
              <SortHeader {...headerProps} label="Billed" target="billed" />
            </TableHead>
            <TableHead className="text-right">
              <SortHeader {...headerProps} label="Collected" target="paid" />
            </TableHead>
            <TableHead className="text-right">
              <SortHeader {...headerProps} label="Pending" target="pending" />
            </TableHead>
            <TableHead className="w-8" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.length === 0 ? (
            <TableRow>
              <TableCell colSpan={11} className="h-24 text-center text-sm text-muted-foreground">
                No clients match the current filters.
              </TableCell>
            </TableRow>
          ) : null}
          {visible.map((client, index) => (
            <ClientRow
              key={client.id}
              serial={pageOffset + index + 1}
              client={client}
              isOpen={expanded === client.id}
              maxVolume={maxVolume}
              showContacts={showContacts}
              onToggle={() => onToggle(client.id)}
            />
          ))}
        </TableBody>
        <TableFooter>
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={4} className="font-semibold">
              {sorted.length} clients
            </TableCell>
            <TableCell className="text-right font-semibold tabular">{num(totals.total)}</TableCell>
            <TableCell className="text-right font-semibold tabular">{num(totals.marketing)}</TableCell>
            <TableCell className="text-right font-semibold tabular">{num(totals.utility)}</TableCell>
            <MoneyCell value={totals.billed} />
            <MoneyCell value={totals.paid} tone="paid" />
            <MoneyCell value={totals.pending} tone="pending" />
            <TableCell />
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}

function ClientPagination({
  safePage,
  pageCount,
  sortedCount,
  onPage,
}: {
  safePage: number;
  pageCount: number;
  sortedCount: number;
  onPage: (page: number) => void;
}) {
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-border/70 px-1 pt-4 sm:flex-row">
      <p className="text-xs text-muted-foreground">
        Showing{" "}
        <span className="font-medium text-foreground">
          {sortedCount === 0 ? 0 : safePage * PAGE_SIZE + 1}–
          {Math.min((safePage + 1) * PAGE_SIZE, sortedCount)}
        </span>{" "}
        of <span className="font-medium text-foreground">{sortedCount}</span> clients
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={safePage === 0}
          onClick={() => onPage(Math.max(0, safePage - 1))}
        >
          Previous
        </Button>
        <span className="min-w-10 text-center text-xs tabular text-muted-foreground">
          {safePage + 1} / {pageCount}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={safePage >= pageCount - 1}
          onClick={() => onPage(Math.min(pageCount - 1, safePage + 1))}
        >
          Next
        </Button>
      </div>
    </div>
  );
}

export function ClientUsageTable({
  clients,
  showContacts = true,
}: {
  clients: ClientAggregate[];
  showContacts?: boolean;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("total");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [expanded, setExpanded] = useState<number | null>(null);

  const clientKey = clients.length
    ? `${clients.length}:${clients[0]?.id}:${clients[clients.length - 1]?.id}`
    : "0";
  const viewKey = `${clientKey}:${sortKey}:${sortDir}`;
  const [pageState, setPageState] = useState({ viewKey: "", page: 0 });
  const page = pageState.viewKey === viewKey ? pageState.page : 0;

  function setPage(next: number) {
    setPageState({ viewKey, page: next });
  }

  const sorted = useMemo(() => {
    const copy = [...clients];
    copy.sort((a, b) => {
      let diff = 0;
      if (sortKey === "name") diff = a.name.localeCompare(b.name);
      else if (sortKey === "total") diff = a.totals.total - b.totals.total;
      else if (sortKey === "billed") diff = a.totals.billed - b.totals.billed;
      else if (sortKey === "paid") diff = a.totals.paid - b.totals.paid;
      else if (sortKey === "pending") diff = a.totals.pending - b.totals.pending;
      else diff = a.totals[sortKey] - b.totals[sortKey];
      return sortDir === "asc" ? diff : -diff;
    });
    return copy;
  }, [clients, sortKey, sortDir]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageOffset = safePage * PAGE_SIZE;
  const visible = sorted.slice(pageOffset, pageOffset + PAGE_SIZE);
  const maxVolume = Math.max(...sorted.map((c) => c.totals.total), 1);

  const totals = useMemo(
    () =>
      sorted.reduce(
        (acc, client) => ({
          total: acc.total + client.totals.total,
          marketing: acc.marketing + client.totals.marketing,
          utility: acc.utility + client.totals.utility,
          billed: acc.billed + client.totals.billed,
          paid: acc.paid + client.totals.paid,
          pending: acc.pending + client.totals.pending,
        }),
        { total: 0, marketing: 0, utility: 0, billed: 0, paid: 0, pending: 0 },
      ),
    [sorted],
  );

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "desc");
    }
  }

  return (
    <div className="min-w-0">
      {/* Mobile / tablet / laptop controls + cards */}
      <div className="xl:hidden">
        <MobileSortBar
          sortKey={sortKey}
          sortDir={sortDir}
          onSortKey={setSortKey}
          onToggleDir={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
        />

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No clients match the current filters.
          </div>
        ) : (
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            {visible.map((client, index) => (
              <ClientCard
                key={client.id}
                serial={pageOffset + index + 1}
                client={client}
                isOpen={expanded === client.id}
                maxVolume={maxVolume}
                showContacts={showContacts}
                onToggle={() => setExpanded(expanded === client.id ? null : client.id)}
              />
            ))}
          </div>
        )}

        <PageTotalsCard totals={totals} count={sorted.length} />
      </div>

      <DesktopClientTable
        sorted={sorted}
        visible={visible}
        totals={totals}
        sortKey={sortKey}
        sortDir={sortDir}
        onToggleSort={toggleSort}
        expanded={expanded}
        onToggle={(id) => setExpanded(expanded === id ? null : id)}
        maxVolume={maxVolume}
        showContacts={showContacts}
        pageOffset={pageOffset}
      />

      <ClientPagination
        safePage={safePage}
        pageCount={pageCount}
        sortedCount={sorted.length}
        onPage={setPage}
      />
    </div>
  );
}
