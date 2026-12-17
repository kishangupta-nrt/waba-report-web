"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  ChevronDown,
  Mail,
  Phone,
  Stethoscope,
  UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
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
import { PlanBadge, StatusBadge } from "@/components/status-badge";
import { money, num, pct } from "@/lib/format";
import { monthLabel } from "@/lib/months";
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

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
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

export function ClientUsageTable({
  clients,
  showContacts = true,
}: {
  clients: ClientAggregate[];
  showContacts?: boolean;
}) {
  const [sortKey, setSortKey] = useState<SortKey>("total");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<number | null>(null);

  const clientKey = clients.length
    ? `${clients.length}:${clients[0]?.id}:${clients[clients.length - 1]?.id}`
    : "0";

  useEffect(() => {
    setPage(0);
  }, [clientKey, sortKey, sortDir]);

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
  const visible = sorted.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);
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
        <div className="mb-3 flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              <ArrowDownWideNarrow className="size-4" />
            </span>
            <Select
              value={sortKey}
              onChange={(event) => setSortKey(event.target.value as SortKey)}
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
            onClick={() => setSortDir((d) => (d === "asc" ? "desc" : "asc"))}
            aria-label={sortDir === "desc" ? "Sort ascending" : "Sort descending"}
            title={sortDir === "desc" ? "Currently descending — switch to ascending" : "Currently ascending — switch to descending"}
          >
            {sortDir === "desc" ? (
              <ArrowDownWideNarrow className="size-4" />
            ) : (
              <ArrowUpNarrowWide className="size-4" />
            )}
          </Button>
        </div>

        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No clients match the current filters.
          </div>
        ) : (
          <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            {visible.map((client, index) => (
              <ClientCard
                key={client.id}
                serial={safePage * PAGE_SIZE + index + 1}
                client={client}
                isOpen={expanded === client.id}
                maxVolume={maxVolume}
                showContacts={showContacts}
                onToggle={() => setExpanded(expanded === client.id ? null : client.id)}
              />
            ))}
          </div>
        )}

        <div className="mt-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">{sorted.length} clients · page total</span>
            <span className="tabular text-muted-foreground">
              {pct(totals.billed ? (totals.paid / totals.billed) * 100 : 0, 0)} collected
            </span>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] sm:grid-cols-3">
            <span className="flex justify-between gap-2">
              <span className="text-muted-foreground">Messages</span>
              <span className="font-medium tabular">{num(totals.total)}</span>
            </span>
            <span className="flex justify-between gap-2">
              <span className="text-muted-foreground">Billed</span>
              <span className="font-medium tabular">{money(totals.billed)}</span>
            </span>
            <span className="flex justify-between gap-2">
              <span className="text-muted-foreground">Collected</span>
              <span className="font-medium tabular text-emerald-600 dark:text-emerald-400">
                {money(totals.paid)}
              </span>
            </span>
            <span className="flex justify-between gap-2">
              <span className="text-muted-foreground">Marketing</span>
              <span className="font-medium tabular">{num(totals.marketing)}</span>
            </span>
            <span className="flex justify-between gap-2">
              <span className="text-muted-foreground">Utility</span>
              <span className="font-medium tabular">{num(totals.utility)}</span>
            </span>
            <span className="flex justify-between gap-2">
              <span className="text-muted-foreground">Pending</span>
              <span className="font-medium tabular text-rose-600 dark:text-rose-400">
                {money(totals.pending)}
              </span>
            </span>
          </div>
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden xl:block">
        <Table className="min-w-[1040px]">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-12 text-right">#</TableHead>
              <TableHead className="min-w-[220px]">
                <SortButton
                  label="Client"
                  align="left"
                  active={sortKey === "name"}
                  direction={sortDir}
                  onClick={() => toggleSort("name")}
                />
              </TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Plan</TableHead>
              <TableHead className="text-right">
                <SortButton
                  label="Total msgs"
                  active={sortKey === "total"}
                  direction={sortDir}
                  onClick={() => toggleSort("total")}
                />
              </TableHead>
              <TableHead className="text-right">
                <SortButton
                  label="Marketing"
                  active={sortKey === "marketing"}
                  direction={sortDir}
                  onClick={() => toggleSort("marketing")}
                />
              </TableHead>
              <TableHead className="text-right">
                <SortButton
                  label="Utility"
                  active={sortKey === "utility"}
                  direction={sortDir}
                  onClick={() => toggleSort("utility")}
                />
              </TableHead>
              <TableHead className="text-right">
                <SortButton
                  label="Billed"
                  active={sortKey === "billed"}
                  direction={sortDir}
                  onClick={() => toggleSort("billed")}
                />
              </TableHead>
              <TableHead className="text-right">
                <SortButton
                  label="Collected"
                  active={sortKey === "paid"}
                  direction={sortDir}
                  onClick={() => toggleSort("paid")}
                />
              </TableHead>
              <TableHead className="text-right">
                <SortButton
                  label="Pending"
                  active={sortKey === "pending"}
                  direction={sortDir}
                  onClick={() => toggleSort("pending")}
                />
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
            {visible.map((client, index) => {
              const isOpen = expanded === client.id;
              return (
                <ClientRow
                  key={client.id}
                  serial={safePage * PAGE_SIZE + index + 1}
                  client={client}
                  isOpen={isOpen}
                  maxVolume={maxVolume}
                  showContacts={showContacts}
                  onToggle={() => setExpanded(isOpen ? null : client.id)}
                />
              );
            })}
          </TableBody>
          <TableFooter>
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={4} className="font-semibold">
                {sorted.length} clients
              </TableCell>
              <TableCell className="text-right font-semibold tabular">{num(totals.total)}</TableCell>
              <TableCell className="text-right font-semibold tabular">{num(totals.marketing)}</TableCell>
              <TableCell className="text-right font-semibold tabular">{num(totals.utility)}</TableCell>
              <TableCell className="text-right font-semibold tabular">{money(totals.billed)}</TableCell>
              <TableCell className="text-right font-semibold tabular text-emerald-600 dark:text-emerald-400">
                {money(totals.paid)}
              </TableCell>
              <TableCell className="text-right font-semibold tabular text-rose-600 dark:text-rose-400">
                {money(totals.pending)}
              </TableCell>
              <TableCell />
            </TableRow>
          </TableFooter>
        </Table>
      </div>

      <div className="flex flex-col items-center justify-between gap-3 border-t border-border/70 px-1 pt-4 sm:flex-row">
        <p className="text-xs text-muted-foreground">
          Showing{" "}
          <span className="font-medium text-foreground">
            {sorted.length === 0 ? 0 : safePage * PAGE_SIZE + 1}–
            {Math.min((safePage + 1) * PAGE_SIZE, sorted.length)}
          </span>{" "}
          of <span className="font-medium text-foreground">{sorted.length}</span> clients
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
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
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

function ClientMeta({
  client,
  showContacts,
}: {
  client: ClientAggregate;
  showContacts: boolean;
}) {
  if (!showContacts) return null;
  const hasDetails =
    client.doctorName ||
    client.poc ||
    client.contact ||
    client.email ||
    client.notes ||
    client.feedback;
  if (!hasDetails) return null;
  return (
    <div className="space-y-3 text-xs">
      <div className="flex flex-wrap gap-1.5">
        {client.novemberBill != null ? (
          <Badge variant="outline">Nov bill {money(client.novemberBill)}</Badge>
        ) : null}
        {client.currentBalance != null ? (
          <Badge variant="info">Balance {money(client.currentBalance)}</Badge>
        ) : null}
        <Badge variant="secondary">
          Collection{" "}
          {pct(client.totals.billed ? (client.totals.paid / client.totals.billed) * 100 : 0, 0)}
        </Badge>
      </div>
      <div className="grid gap-1.5 text-muted-foreground sm:grid-cols-2">
        {client.doctorName ? (
          <p className="flex items-center gap-2">
            <Stethoscope className="size-3.5 shrink-0" /> {client.doctorName}
          </p>
        ) : null}
        {client.poc ? (
          <p className="flex items-center gap-2">
            <UserRound className="size-3.5 shrink-0" /> {client.poc}
          </p>
        ) : null}
        {client.contact ? (
          <p className="flex items-center gap-2">
            <Phone className="size-3.5 shrink-0" /> {client.contact}
          </p>
        ) : null}
        {client.email ? (
          <a
            href={`mailto:${client.email}`}
            onClick={(event) => event.stopPropagation()}
            className="flex min-w-0 items-center gap-2 break-all hover:text-foreground"
          >
            <Mail className="size-3.5 shrink-0" /> {client.email}
          </a>
        ) : null}
      </div>
      {client.notes || client.feedback ? (
        <p className="rounded-xl border border-border/80 bg-card px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
          {client.feedback || client.notes}
        </p>
      ) : null}
    </div>
  );
}

function ClientCard({
  serial,
  client,
  isOpen,
  maxVolume,
  showContacts,
  onToggle,
}: {
  serial: number;
  client: ClientAggregate;
  isOpen: boolean;
  maxVolume: number;
  showContacts: boolean;
  onToggle: () => void;
}) {
  const shareOfMax = (client.totals.total / maxVolume) * 100;
  const collectionPct = client.totals.billed
    ? (client.totals.paid / client.totals.billed) * 100
    : 0;

  return (
    <article
      className={cn(
        "surface-card min-w-0 overflow-hidden rounded-2xl transition-[border-color,box-shadow] duration-300",
        isOpen && "border-primary/35 shadow-[var(--shadow-lift)]",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full items-start gap-3 p-3.5 text-left transition-colors hover:bg-muted/35 sm:p-4"
      >
        <span className="relative flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/15 to-sky-500/15 text-[11px] font-semibold text-primary ring-1 ring-primary/15">
          {initialsOf(client.name)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-semibold leading-5">{client.name}</span>
              <span className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
                <span className="tabular">#{String(serial).padStart(2, "0")}</span>
                {client.doctorName || client.poc ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{client.doctorName || client.poc}</span>
                  </>
                ) : null}
              </span>
            </span>
            <ChevronDown
              className={cn(
                "mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-300",
                isOpen && "rotate-180 text-primary",
              )}
            />
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={client.accountStatus} />
            <PlanBadge serviceType={client.serviceType} />
          </span>
        </span>
      </button>

      <div className="px-3.5 pb-3.5 sm:px-4 sm:pb-4">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-muted/25 px-3 py-2">
          <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Total messages
          </span>
          <span className="flex items-center gap-2">
            <Progress value={shareOfMax} className="h-1 w-16 sm:w-24" />
            <span className="font-display text-base font-semibold leading-none tabular">
              {num(client.totals.total)}
            </span>
          </span>
        </div>

        <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {(
            [
              ["Marketing", num(client.totals.marketing), "text-foreground"],
              ["Utility", num(client.totals.utility), "text-foreground"],
              ["Billed", money(client.totals.billed), "text-foreground"],
              ["Collected", money(client.totals.paid), "text-emerald-600 dark:text-emerald-400"],
              [
                "Pending",
                money(client.totals.pending),
                client.totals.pending > 0 ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground",
              ],
              ["Collection", pct(collectionPct, 0), "text-foreground"],
            ] as const
          ).map(([label, value, tone]) => (
            <div key={label} className="min-w-0 rounded-xl bg-muted/25 px-2.5 py-2">
              <dt className="truncate text-[9.5px] font-medium uppercase tracking-wide text-muted-foreground">
                {label}
              </dt>
              <dd className={cn("mt-0.5 truncate text-[13px] font-semibold tabular", tone)}>
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {isOpen ? (
        <div className="animate-pop space-y-4 border-t border-border/70 bg-muted/15 p-3.5 sm:p-4">
          <div>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              Monthly breakdown · {monthLabel(client.months[0]?.month ?? "")} –{" "}
              {monthLabel(client.months[client.months.length - 1]?.month ?? "")}
            </p>
            <div className="space-y-2">
              {client.months.map((month) => (
                <div key={month.month} className="rounded-xl border border-border/70 bg-card px-3 py-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="font-semibold">{monthLabel(month.month)}</span>
                    <span className="tabular font-medium">{num(month.total)} msgs</span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground sm:grid-cols-3">
                    <span className="flex justify-between gap-2">
                      <span>Mkt</span>
                      <span className="tabular text-foreground/80">{num(month.marketing)}</span>
                    </span>
                    <span className="flex justify-between gap-2">
                      <span>Util</span>
                      <span className="tabular text-foreground/80">{num(month.utility)}</span>
                    </span>
                    <span className="flex justify-between gap-2">
                      <span>Billed</span>
                      <span className="tabular text-foreground/80">{money(month.billed)}</span>
                    </span>
                    <span className="flex justify-between gap-2">
                      <span>Paid</span>
                      <span className="tabular text-emerald-600 dark:text-emerald-400">
                        {money(month.paid)}
                      </span>
                    </span>
                    <span className="flex justify-between gap-2">
                      <span>Pending</span>
                      <span
                        className={cn(
                          "tabular",
                          month.pending > 0
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-foreground/80",
                        )}
                      >
                        {money(month.pending)}
                      </span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {showContacts ? (
            <ClientMeta client={client} showContacts={showContacts} />
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {client.novemberBill != null ? (
                <Badge variant="outline">Nov bill {money(client.novemberBill)}</Badge>
              ) : null}
              {client.currentBalance != null ? (
                <Badge variant="info">Balance {money(client.currentBalance)}</Badge>
              ) : null}
              <Badge variant="secondary">Collection {pct(collectionPct, 0)}</Badge>
            </div>
          )}
        </div>
      ) : null}
    </article>
  );
}

function ClientRow({
  serial,
  client,
  isOpen,
  maxVolume,
  showContacts,
  onToggle,
}: {
  serial: number;
  client: ClientAggregate;
  isOpen: boolean;
  maxVolume: number;
  showContacts: boolean;
  onToggle: () => void;
}) {
  const shareOfMax = (client.totals.total / maxVolume) * 100;

  return (
    <>
      <TableRow
        className={cn("cursor-pointer", isOpen && "bg-muted/40")}
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        <TableCell className="text-right tabular text-[12px] text-muted-foreground">
          {serial}
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/15 to-sky-500/15 text-[11px] font-semibold text-primary ring-1 ring-primary/15">
              {initialsOf(client.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium leading-5">{client.name}</p>
              {client.doctorName || client.poc ? (
                <p className="truncate text-[11px] text-muted-foreground">
                  {client.doctorName || client.poc}
                </p>
              ) : null}
            </div>
          </div>
        </TableCell>
        <TableCell>
          <StatusBadge status={client.accountStatus} />
        </TableCell>
        <TableCell>
          <PlanBadge serviceType={client.serviceType} />
        </TableCell>
        <TableCell className="text-right">
          <div className="flex flex-col items-end gap-1">
            <span className="tabular text-[13px] font-medium">{num(client.totals.total)}</span>
            <Progress value={shareOfMax} className="h-1 w-20" indicatorClassName="bg-primary/70" />
          </div>
        </TableCell>
        <TableCell className="text-right tabular text-[13px]">{num(client.totals.marketing)}</TableCell>
        <TableCell className="text-right tabular text-[13px]">{num(client.totals.utility)}</TableCell>
        <TableCell className="text-right tabular text-[13px]">{money(client.totals.billed)}</TableCell>
        <TableCell className="text-right tabular text-[13px] text-emerald-600 dark:text-emerald-400">
          {money(client.totals.paid)}
        </TableCell>
        <TableCell
          className={cn(
            "text-right tabular text-[13px]",
            client.totals.pending > 0 && "text-rose-600 dark:text-rose-400",
          )}
        >
          {money(client.totals.pending)}
        </TableCell>
        <TableCell>
          <ChevronDown
            className={cn(
              "size-4 text-muted-foreground transition-transform",
              isOpen && "rotate-180 text-primary",
            )}
          />
        </TableCell>
      </TableRow>
      {isOpen ? (
        <TableRow className="bg-muted/25 hover:bg-muted/25">
          <TableCell colSpan={11} className="p-0">
            <div className="grid gap-5 px-5 py-4 lg:grid-cols-[1.6fr_1fr]">
              <div className="min-w-0">
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  Monthly breakdown · {monthLabel(client.months[0]?.month ?? "")} –{" "}
                  {monthLabel(client.months[client.months.length - 1]?.month ?? "")}
                </p>
                <div className="scroll-area overflow-x-auto rounded-xl border border-border bg-card">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/50 text-[10px] uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th className="px-2.5 py-1.5 text-left font-semibold">Month</th>
                        <th className="px-2.5 py-1.5 text-right font-semibold">Marketing</th>
                        <th className="px-2.5 py-1.5 text-right font-semibold">Utility</th>
                        <th className="px-2.5 py-1.5 text-right font-semibold">Total</th>
                        <th className="px-2.5 py-1.5 text-right font-semibold">Billed</th>
                        <th className="px-2.5 py-1.5 text-right font-semibold">Paid</th>
                        <th className="px-2.5 py-1.5 text-right font-semibold">Pending</th>
                      </tr>
                    </thead>
                    <tbody>
                      {client.months.map((month) => (
                        <tr key={month.month} className="border-t border-border/60">
                          <td className="px-2.5 py-1.5 font-medium">{monthLabel(month.month)}</td>
                          <td className="px-2.5 py-1.5 text-right tabular">{num(month.marketing)}</td>
                          <td className="px-2.5 py-1.5 text-right tabular">{num(month.utility)}</td>
                          <td className="px-2.5 py-1.5 text-right font-medium tabular">{num(month.total)}</td>
                          <td className="px-2.5 py-1.5 text-right tabular">{money(month.billed)}</td>
                          <td className="px-2.5 py-1.5 text-right tabular text-emerald-600 dark:text-emerald-400">
                            {money(month.paid)}
                          </td>
                          <td
                            className={cn(
                              "px-2.5 py-1.5 text-right tabular",
                              month.pending > 0 && "text-rose-600 dark:text-rose-400",
                            )}
                          >
                            {money(month.pending)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <ClientMeta client={client} showContacts={showContacts} />
            </div>
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}
