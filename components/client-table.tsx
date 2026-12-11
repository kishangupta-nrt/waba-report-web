"use client";

import { useEffect, useMemo, useState } from "react";
import { ChevronDown, Mail, Phone, Stethoscope, UserRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { PlanBadge, StatusBadge } from "@/components/status-badge";
import { money, num, pct } from "@/lib/format";
import { monthLabel } from "@/lib/months";
import { cn } from "@/lib/utils";
import type { ClientAggregate } from "@/lib/types";

type SortKey = "name" | "total" | "marketing" | "utility" | "billed" | "paid" | "pending";

const PAGE_SIZE = 12;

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
        "inline-flex w-full items-center gap-1 text-[11px] font-semibold uppercase tracking-wide transition-colors hover:text-foreground",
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
    <div>
      <Table className="min-w-[980px]">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-12 text-right">#</TableHead>
            <TableHead className="min-w-[230px]">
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

      <div className="flex flex-col items-center justify-between gap-3 px-1 pt-4 sm:flex-row">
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
          <span className="text-xs tabular text-muted-foreground">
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
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-[11px] font-semibold text-secondary-foreground">
              {client.name
                .split(/\s+/)
                .slice(0, 2)
                .map((part) => part[0])
                .join("")
                .toUpperCase()}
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
              isOpen && "rotate-180",
            )}
          />
        </TableCell>
      </TableRow>
      {isOpen ? (
        <TableRow className="bg-muted/25 hover:bg-muted/25">
          <TableCell colSpan={11} className="p-0">
            <div className="grid gap-5 px-5 py-4 lg:grid-cols-[1.6fr_1fr]">
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Monthly breakdown · {monthLabel(client.months[0]?.month ?? "")} –{" "}
                  {monthLabel(client.months[client.months.length - 1]?.month ?? "")}
                </p>
                <div className="overflow-hidden rounded-lg border border-border bg-card">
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
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap gap-2">
                  {client.novemberBill != null ? (
                    <Badge variant="outline">Nov bill {money(client.novemberBill)}</Badge>
                  ) : null}
                  {client.currentBalance != null ? (
                    <Badge variant="info">
                      Wallet / balance {money(client.currentBalance)}
                    </Badge>
                  ) : null}
                  <Badge variant="secondary">Collection {pct(
                    client.totals.billed ? (client.totals.paid / client.totals.billed) * 100 : 0,
                    0,
                  )}</Badge>
                </div>
                {showContacts ? (
                  <>
                    <div className="space-y-1.5 text-muted-foreground">
                      {client.doctorName ? (
                        <p className="flex items-center gap-2">
                          <Stethoscope className="size-3.5" /> {client.doctorName}
                        </p>
                      ) : null}
                      {client.poc ? (
                        <p className="flex items-center gap-2">
                          <UserRound className="size-3.5" /> {client.poc}
                        </p>
                      ) : null}
                      {client.contact ? (
                        <p className="flex items-center gap-2">
                          <Phone className="size-3.5" /> {client.contact}
                        </p>
                      ) : null}
                      {client.email ? (
                        <a
                          href={`mailto:${client.email}`}
                          onClick={(event) => event.stopPropagation()}
                          className="flex items-center gap-2 hover:text-foreground"
                        >
                          <Mail className="size-3.5" /> {client.email}
                        </a>
                      ) : null}
                    </div>
                    {client.notes || client.feedback ? (
                      <p className="rounded-lg border border-border bg-card px-3 py-2 text-[11px] text-muted-foreground">
                        {client.feedback || client.notes}
                      </p>
                    ) : null}
                  </>
                ) : null}
              </div>
            </div>
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}
