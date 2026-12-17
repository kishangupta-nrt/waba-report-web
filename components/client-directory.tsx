"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { DirectoryCards } from "@/components/directory-cards";
import { DirectorySummary } from "@/components/directory-summary";
import { DirectoryTable } from "@/components/directory-table";
import { serviceKey, statusKey } from "@/lib/aggregate";
import { migrationStatusFor } from "@/lib/migrations";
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

  const migratedCount = clients.filter((client) => migrationStatusFor(client.name)).length;
  const postpaidOutstanding = clients
    .filter((c) => serviceKey(c.serviceType) === "Postpaid")
    .reduce((sum, c) => sum + (c.months.at(-1)?.pending ?? 0), 0);

  return (
    <div className="min-w-0">
      <DirectorySummary
        counts={counts}
        migratedCount={migratedCount}
        postpaidOutstanding={postpaidOutstanding}
        lastMonthLabel={lastMonthLabel}
      />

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

      <DirectoryCards
        clients={filtered}
        lastMonthLabel={lastMonthLabel}
        showContacts={showContacts}
      />
      <DirectoryTable
        clients={filtered}
        lastMonthLabel={lastMonthLabel}
        showContacts={showContacts}
      />
    </div>
  );
}
