"use client";

import { useMemo, useState } from "react";
import { Wallet, AlertTriangle, Users } from "lucide-react";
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
import { money, num } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ClientAggregate } from "@/lib/types";

type Tab = "All" | "Prepaid" | "Postpaid" | "Legacy";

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
      Prepaid: clients.filter((c) => serviceKey(c.serviceType) === "Prepaid").length,
      Postpaid: clients.filter((c) => serviceKey(c.serviceType) === "Postpaid").length,
      Legacy: clients.filter(
        (c) =>
          serviceKey(c.serviceType) === "Other" ||
          statusKey(c.accountStatus) === "Karix / legacy",
      ).length,
    }),
    [clients],
  );

  const filtered = useMemo(() => {
    if (planLocked || tab === "All") return clients;
    if (tab === "Prepaid") return clients.filter((c) => serviceKey(c.serviceType) === "Prepaid");
    if (tab === "Postpaid") return clients.filter((c) => serviceKey(c.serviceType) === "Postpaid");
    return clients.filter(
      (c) =>
        serviceKey(c.serviceType) === "Other" ||
        statusKey(c.accountStatus) === "Karix / legacy",
    );
  }, [clients, tab, planLocked]);

  const prepaidWallet = clients
    .filter((c) => serviceKey(c.serviceType) === "Prepaid")
    .reduce((sum, c) => sum + (c.currentBalance ?? 0), 0);

  const postpaidOutstanding = clients
    .filter((c) => serviceKey(c.serviceType) === "Postpaid")
    .reduce((sum, c) => sum + (c.months.at(-1)?.pending ?? 0), 0);

  return (
    <div>
      <div className="grid gap-3 px-5 pb-4 sm:grid-cols-3">
        <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
            <Wallet className="size-3.5" /> Prepaid wallet balance
          </p>
          <p className="mt-1 text-lg font-semibold tabular">{money(prepaidWallet)}</p>
        </div>
        <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
            <AlertTriangle className="size-3.5" /> {lastMonthLabel} postpaid outstanding
          </p>
          <p className="mt-1 text-lg font-semibold tabular text-rose-600 dark:text-rose-400">
            {money(postpaidOutstanding)}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-muted-foreground">
            <Users className="size-3.5" /> Accounts in view
          </p>
          <p className="mt-1 text-lg font-semibold tabular">
            {num(counts.All)}{" "}
            <span className="text-xs font-normal text-muted-foreground">
              · {counts.Prepaid} prepaid / {counts.Postpaid} postpaid
            </span>
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-5 pb-4">
        {!planLocked
          ? (["All", "Prepaid", "Postpaid", "Legacy"] as Tab[]).map((item) => (
              <Button
                key={item}
                size="sm"
                variant={tab === item ? "default" : "outline"}
                onClick={() => setTab(item)}
                className="rounded-full"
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
            ))
          : null}
        <span className={cn("text-[11px] text-muted-foreground", !planLocked && "ml-auto")}>
          {planLocked
            ? "Showing the plan selected in the filters above."
            : "Balance = prepaid wallet credit / postpaid outstanding"}
        </span>
      </div>

      <div className="scroll-area max-h-[460px] overflow-auto border-t border-border">
        <Table className="min-w-[1080px]">
          <TableHeader className="sticky top-0 z-10 bg-card shadow-[0_1px_0_var(--border)]">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-12 text-right">#</TableHead>
              <TableHead className="min-w-[230px]">Clinic</TableHead>
              <TableHead>Account status</TableHead>
              <TableHead>Service type</TableHead>
              <TableHead className="text-right">Nov bill</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              {showContacts ? (
                <>
                  <TableHead>Doctor / client</TableHead>
                  <TableHead>POC</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead className="min-w-[200px]">Email</TableHead>
                  <TableHead className="min-w-[160px]">Notes</TableHead>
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
                      isPrepaid
                        ? "text-sky-600 dark:text-sky-400"
                        : (client.currentBalance ?? 0) > 0
                          ? "text-rose-600 dark:text-rose-400"
                          : "text-muted-foreground",
                    )}
                  >
                    {money(client.currentBalance)}
                  </TableCell>
                  {showContacts ? (
                    <>
                      <TableCell className="text-[12px] text-muted-foreground">
                        {client.doctorName || "—"}
                      </TableCell>
                      <TableCell className="text-[12px] text-muted-foreground">{client.poc || "—"}</TableCell>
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
