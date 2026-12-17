"use client";

import dynamic from "next/dynamic";
import { Database, Table2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Reveal } from "@/components/reveal";
import { SectionHeading } from "@/components/section-heading";
import type { SyncPanelProps } from "@/components/sync-panel";
import { num } from "@/lib/format";
import { monthLabel, rangeLabel } from "@/lib/months";
import type { ClientAggregate } from "@/lib/types";

function BlockSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2.5 p-1">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-12 w-full animate-pulse rounded-xl bg-muted/60"
          style={{ animationDelay: `${index * 80}ms` }}
        />
      ))}
    </div>
  );
}

const ClientUsageTable = dynamic(
  () => import("@/components/client-table").then((mod) => mod.ClientUsageTable),
  { loading: () => <BlockSkeleton rows={5} /> },
);
const ClientDirectory = dynamic(
  () => import("@/components/client-directory").then((mod) => mod.ClientDirectory),
  { loading: () => <BlockSkeleton rows={4} /> },
);
const SyncPanel = dynamic(
  () => import("@/components/sync-panel").then((mod) => mod.SyncPanel),
  { loading: () => <BlockSkeleton rows={3} /> },
);

export function ClientUsageSection({
  clients,
  showContacts,
  selectedMonth,
  months,
}: {
  clients: ClientAggregate[];
  showContacts: boolean;
  selectedMonth?: string;
  months: string[];
}) {
  const periodText =
    selectedMonth && selectedMonth !== "all" ? monthLabel(selectedMonth) : rangeLabel(months);
  return (
    <Reveal id="clients" className="section-anchor mb-5 sm:mb-7">
      <SectionHeading
        id="clients-title"
        eyebrow="Accounts"
        title="Per-client usage"
        description={`Total messages, marketing vs utility split and billing from ${periodText}. Tap a row or card for the monthly breakdown.`}
        icon={Table2}
        right={
          <Badge variant="secondary" className="shrink-0">
            {num(clients.length)} clients
          </Badge>
        }
      />
      <Card className="overflow-hidden">
        <CardContent className="p-4 sm:p-5">
          <ClientUsageTable clients={clients} showContacts={showContacts} />
        </CardContent>
      </Card>
    </Reveal>
  );
}

export function DirectorySection({
  clients,
  lastMonthLabel,
  showContacts,
  planLocked,
}: {
  clients: ClientAggregate[];
  lastMonthLabel: string;
  showContacts: boolean;
  planLocked: boolean;
}) {
  return (
    <Reveal id="directory" className="section-anchor mb-5 sm:mb-7">
      <SectionHeading
        id="directory-title"
        eyebrow="Directory"
        title="Client master & prepaid / postpaid book"
        description="Account status, billing model, latest bill, balance and POC details from the billing sheet."
        icon={Database}
        right={
          <Badge variant="outline" className="shrink-0 bg-card/60">
            Prepaid + postpaid
          </Badge>
        }
      />
      <Card className="overflow-hidden">
        <CardContent className="p-0 pt-4">
          <ClientDirectory
            clients={clients}
            lastMonthLabel={lastMonthLabel}
            showContacts={showContacts}
            planLocked={planLocked}
          />
        </CardContent>
      </Card>
    </Reveal>
  );
}

export function SyncSection(props: SyncPanelProps) {
  return (
    <Reveal id="data" className="section-anchor">
      <SyncPanel {...props} />
    </Reveal>
  );
}
