import { AlertTriangle, Wallet } from "lucide-react";
import { PlanBadge, StatusBadge } from "@/components/status-badge";
import { ClientContactList } from "@/components/client-contact-list";
import { serviceKey } from "@/lib/aggregate";
import { migrationStatusFor } from "@/lib/migrations";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ClientAggregate } from "@/lib/types";

function balanceDetails(client: ClientAggregate, isPrepaid: boolean) {
  const overdue = !isPrepaid && (client.currentBalance ?? 0) > 0;
  const hidden = isPrepaid || client.currentBalance == null || client.currentBalance <= 0;
  return {
    text: hidden ? "—" : money(client.currentBalance),
    className: overdue ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground",
  };
}

function hasClientDetails(client: ClientAggregate): boolean {
  return Boolean(
    client.doctorName ||
      client.poc ||
      client.contact ||
      client.email ||
      client.notes ||
      client.feedback,
  );
}

export function DirectoryCards({
  clients,
  lastMonthLabel,
  showContacts,
}: {
  clients: ClientAggregate[];
  lastMonthLabel: string;
  showContacts: boolean;
}) {
  return (
    <div className="scroll-area max-h-[600px] overflow-y-auto border-t border-border min-[1400px]:hidden">
      <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3">
        {clients.map((client, index) => {
          const isPrepaid = serviceKey(client.serviceType) === "Prepaid";
          const migrated = migrationStatusFor(client.name);
          const balance = balanceDetails(client, isPrepaid);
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
                  <dd className={cn("mt-0.5 font-semibold tabular", balance.className)}>
                    {balance.text}
                  </dd>
                </div>
              </dl>

              {showContacts && hasClientDetails(client) ? (
                <div className="mt-3 space-y-1.5 border-t border-border/70 pt-3 text-[11px] text-muted-foreground">
                  <ClientContactList client={client} variant="card" />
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
        {clients.length === 0 ? (
          <p className="col-span-full py-10 text-center text-sm text-muted-foreground">
            No accounts match the current filters.
          </p>
        ) : null}
      </div>
    </div>
  );
}
