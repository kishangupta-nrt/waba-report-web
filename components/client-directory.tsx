"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Mail,
  Phone,
  Stethoscope,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PlanBadge, StatusBadge } from "@/components/status-badge";
import { serviceKey, statusKey } from "@/lib/aggregate";
import { migrationStatusFor } from "@/lib/migrations";
import { money, num } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ClientAggregate } from "@/lib/types";

type Tab = "All" | "Prepaid" | "Postpaid" | "Legacy";

function matchesTab(client: ClientAggregate, tab: Tab): boolean {
  if (tab === "All") return true;
  if (tab === "Prepaid") return serviceKey(client.serviceType) === "Prepaid";
  if (tab === "Postpaid") return serviceKey(client.serviceType) === "Postpaid";
  return (
    serviceKey(client.serviceType) === "Other" || statusKey(client.accountStatus) === "Karix / legacy"
  );
}

export function ClientDirectory({
  clients,
  lastMonthLabel,
  showContacts = true,
  planLocked = false,
}: {
  clients: ClientAggregate[];
  lastMonthLabel: string;
  showContacts?: boolean;
  planLocked?: boolean;
}) {
  const [tab, setTab] = useState<Tab>("All");

  const counts = useMemo(
    () => ({
      All: clients.length,
      Prepaid: clients.filter((c) => matchesTab(c, "Prepaid")).length,
      Postpaid: clients.filter((c) => matchesTab(c, "Postpaid")).length,
      Legacy: clients.filter((c) => matchesTab(c, "Legacy")).length,
    }),
    [clients],
  );

  const filtered = useMemo(() => {
    if (planLocked || tab === "All") return clients;
    return clients.filter((client) => matchesTab(client, tab));
  }, [clients, tab, planLocked]);

  const migratedClients = clients.filter((client) => migrationStatusFor(client.name));

  const postpaidOutstanding = clients
    .filter((c) => serviceKey(c.serviceType) === "Postpaid")
    .reduce((sum, c) => sum + (c.months.at(-1)?.pending ?? 0), 0);

  return (
    <div className="min-w-0">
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
            {migratedClients.length} migrated to another provider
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

      <div className="flex flex-wrap items-center gap-2 px-4 pb-4 sm:px-5">
        {!planLocked ? (
          <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-border/80 bg-muted/30 p-1">
            {(["All", "Prepaid", "Postpaid", "Legacy"] as Tab[]).map((item) => (
              <Button
                key={item}
                size="sm"
                variant={tab === item ? "default" : "ghost"}
                onClick={() => setTab(item)}
                className={cn("h-7 rounded-full px-2.5", tab !== item && "hover:bg-card")}
              >
                {item}
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] tabular",
                    tab === item ? "bg-primary-foreground/20" : "bg-muted text-muted-foreground",
                  )}
                >
                  {counts[item]}
                </span>
              </Button>
            ))}
          </div>
        ) : null}
        <span className={cn("text-[11px] text-muted-foreground", !planLocked && "ml-auto")}>
          {planLocked
            ? "Showing the plan selected in the filters above."
            : "Outstanding is shown for postpaid accounts only"}
        </span>
      </div>

      {/* Mobile / tablet / laptop card directory */}
      <div className="scroll-area max-h-[600px] overflow-y-auto border-t border-border min-[1400px]:hidden">
        <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
          {filtered.map((client, index) => {
            const isPrepaid = serviceKey(client.serviceType) === "Prepaid";
            const migrated = migrationStatusFor(client.name);
            return (
              <article
                key={client.id}
                className="min-w-0 rounded-2xl border border-border/80 bg-card/70 p-3.5 transition-[border-color,box-shadow] duration-300 hover:border-primary/25 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold leading-5">{client.name}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                      #{index + 1} · {client.accountStatus}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <StatusBadge status={client.accountStatus} />
                  </div>
                </div>

                {migrated ? (
                  <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-300">
                    <AlertTriangle className="size-3" /> Migrated to another provider
                  </p>
                ) : null}

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <PlanBadge serviceType={client.serviceType} />
                  {client.serviceType !== "Prepaid" && client.serviceType !== "Postpaid" ? (
                    <span className="truncate text-[10px] text-muted-foreground">
                      {client.serviceType}
                    </span>
                  ) : null}
                </div>

                <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-muted/30 px-2.5 py-2">
                    <dt className="text-[9.5px] uppercase tracking-wide text-muted-foreground">
                      {lastMonthLabel} bill
                    </dt>
                    <dd className="mt-0.5 font-semibold tabular">{money(client.novemberBill)}</dd>
                  </div>
                  <div className="rounded-xl bg-muted/30 px-2.5 py-2">
                    <dt className="flex items-center gap-1 text-[9.5px] uppercase tracking-wide text-muted-foreground">
                      <Wallet className="size-3" /> Balance
                    </dt>
                    <dd
                      className={cn(
                        "mt-0.5 font-semibold tabular",
                        !isPrepaid && (client.currentBalance ?? 0) > 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-muted-foreground",
                      )}
                    >
                      {isPrepaid || client.currentBalance == null || client.currentBalance <= 0
                        ? "—"
                        : money(client.currentBalance)}
                    </dd>
                  </div>
                </dl>

                {showContacts &&
                (client.doctorName ||
                  client.poc ||
                  client.contact ||
                  client.email ||
                  client.notes ||
                  client.feedback) ? (
                  <div className="mt-3 space-y-1.5 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
                    {client.doctorName ? (
                      <p className="flex items-start gap-2">
                        <Stethoscope className="mt-0.5 size-3 shrink-0" />
                        <span className="min-w-0 break-words">{client.doctorName}</span>
                      </p>
                    ) : null}
                    {client.poc ? (
                      <p className="flex items-start gap-2">
                        <UserRound className="mt-0.5 size-3 shrink-0" />
                        <span className="min-w-0 break-words">{client.poc}</span>
                      </p>
                    ) : null}
                    {client.contact ? (
                      <p className="flex items-start gap-2">
                        <Phone className="mt-0.5 size-3 shrink-0" />
                        <span className="min-w-0 break-words tabular">{client.contact}</span>
                      </p>
                    ) : null}
                    {client.email ? (
                      <a
                        href={`mailto:${client.email}`}
                        className="flex items-start gap-2 break-all text-primary hover:underline"
                      >
                        <Mail className="mt-0.5 size-3 shrink-0" />
                        {client.email}
                      </a>
                    ) : null}
                    {client.notes || client.feedback ? (
                      <p className="rounded-lg bg-muted/30 px-2.5 py-2 text-[10.5px] leading-relaxed">
                        {client.notes || client.feedback}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })}
          {filtered.length === 0 ? (
            <p className="col-span-full py-10 text-center text-sm text-muted-foreground">
              No accounts match the current filters.
            </p>
          ) : null}
        </div>
      </div>

      {/* Desktop table */}
      <div className="scroll-area hidden max-h-[520px] overflow-y-auto border-t border-border min-[1400px]:block">
        <Table className="min-w-[960px]">
          <TableHeader className="sticky top-0 z-10 bg-card/95 shadow-[0_1px_0_var(--border)] backdrop-blur">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-12 text-right">#</TableHead>
              <TableHead className="min-w-[220px]">Clinic</TableHead>
              <TableHead>Account status</TableHead>
              <TableHead>Service type</TableHead>
              <TableHead className="text-right">{lastMonthLabel} bill</TableHead>
              <TableHead className="text-right">Prepaid</TableHead>
              {showContacts ? (
                <>
                  <TableHead>Doctor / client</TableHead>
                  <TableHead>POC</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead className="min-w-[180px]">Email</TableHead>
                  <TableHead className="min-w-[150px]">Notes</TableHead>
                </>
              ) : null}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((client, index) => {
              const isPrepaid = serviceKey(client.serviceType) === "Prepaid";
              return (
                <TableRow key={client.id}>
                  <TableCell className="text-right tabular text-[12px] text-muted-foreground">
                    {index + 1}
                  </TableCell>
                  <TableCell>
                    <p className="text-[13px] font-medium leading-5">{client.name}</p>
                    <p className="text-[11px] text-muted-foreground">{client.accountStatus}</p>
                    {migrationStatusFor(client.name) ? (
                      <p className="text-[10px] font-medium text-amber-600 dark:text-amber-400">
                        Migrated to another provider
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={client.accountStatus} />
                  </TableCell>
                  <TableCell>
                    <PlanBadge serviceType={client.serviceType} />
                    {client.serviceType !== "Prepaid" && client.serviceType !== "Postpaid" ? (
                      <p className="mt-1 text-[10px] text-muted-foreground">{client.serviceType}</p>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right tabular text-[13px]">
                    {money(client.novemberBill)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "text-right tabular text-[13px]",
                      !isPrepaid && (client.currentBalance ?? 0) > 0
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-muted-foreground",
                    )}
                  >
                    {isPrepaid || client.currentBalance == null || client.currentBalance <= 0
                      ? "—"
                      : money(client.currentBalance)}
                  </TableCell>
                  {showContacts ? (
                    <>
                      <TableCell className="text-[12px] text-muted-foreground">
                        {client.doctorName || "—"}
                      </TableCell>
                      <TableCell className="text-[12px] text-muted-foreground">
                        {client.poc || "—"}
                      </TableCell>
                      <TableCell className="text-[12px] tabular">{client.contact || "—"}</TableCell>
                      <TableCell className="text-[12px]">
                        {client.email ? (
                          <a
                            href={`mailto:${client.email}`}
                            className="text-primary hover:underline"
                          >
                            {client.email}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-[11px] text-muted-foreground">
                        {client.notes || client.feedback || "—"}
                      </TableCell>
                    </>
                  ) : null}
                </TableRow>
              );
            })}
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={showContacts ? 11 : 6} className="h-20 text-center text-sm text-muted-foreground">
                  No accounts match the current filters.
                </TableCell>
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
