import { ChevronDown } from "lucide-react";
import { PlanBadge, StatusBadge } from "@/components/status-badge";
import { ClientCollectionBadges, ClientMeta } from "@/components/client-detail";
import { Progress } from "@/components/ui/progress";
import { initialsOf, money, num, pct } from "@/lib/format";
import { monthLabel } from "@/lib/months";
import { cn } from "@/lib/utils";
import type { ClientAggregate } from "@/lib/types";

export interface ClientViewProps {
  serial: number;
  client: ClientAggregate;
  isOpen: boolean;
  maxVolume: number;
  showContacts: boolean;
  onToggle: () => void;
}

function ClientMonthlyCards({ client }: { client: ClientAggregate }) {
  return (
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
  );
}

function ClientCardExpanded({
  client,
  showContacts,
  collectionPct,
}: {
  client: ClientAggregate;
  showContacts: boolean;
  collectionPct: number;
}) {
  return (
    <div className="animate-pop space-y-4 border-t border-border/70 bg-muted/15 p-3.5 sm:p-4">
      <div>
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          Monthly breakdown · {monthLabel(client.months[0]?.month ?? "")} –{" "}
          {monthLabel(client.months[client.months.length - 1]?.month ?? "")}
        </p>
        <ClientMonthlyCards client={client} />
      </div>
      {showContacts ? (
        <ClientMeta client={client} showContacts={showContacts} />
      ) : (
        <ClientCollectionBadges client={client} />
      )}
    </div>
  );
}

export function ClientCard({
  serial,
  client,
  isOpen,
  maxVolume,
  showContacts,
  onToggle,
}: ClientViewProps) {
  const shareOfMax = (client.totals.total / maxVolume) * 100;
  const collectionPct = client.totals.billed
    ? (client.totals.paid / client.totals.billed) * 100
    : 0;
  const subtitle = client.doctorName || client.poc;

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
                {subtitle ? (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{subtitle}</span>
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
        <ClientCardExpanded
          client={client}
          showContacts={showContacts}
          collectionPct={collectionPct}
        />
      ) : null}
    </article>
  );
}
