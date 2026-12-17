import { PlanBadge, StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { serviceKey } from "@/lib/aggregate";
import { migrationStatusFor } from "@/lib/migrations";
import { money } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ClientAggregate } from "@/lib/types";

function directoryRowModel(client: ClientAggregate) {
  const isPrepaid = serviceKey(client.serviceType) === "Prepaid";
  const balanceHidden = isPrepaid || client.currentBalance == null || client.currentBalance <= 0;
  return {
    migrated: Boolean(migrationStatusFor(client.name)),
    customPlan: client.serviceType !== "Prepaid" && client.serviceType !== "Postpaid",
    balanceText: balanceHidden ? "—" : money(client.currentBalance),
    balanceOverdue: !isPrepaid && (client.currentBalance ?? 0) > 0,
    doctorName: client.doctorName || "—",
    poc: client.poc || "—",
    contact: client.contact || "—",
    email: client.email,
    notes: client.notes || client.feedback || "—",
  };
}

function DesktopDirectoryRow({
  client,
  index,
  lastMonthLabel,
  showContacts,
}: {
  client: ClientAggregate;
  index: number;
  lastMonthLabel: string;
  showContacts: boolean;
}) {
  const row = directoryRowModel(client);

  return (
    <TableRow>
      <TableCell className="text-right tabular text-[12px] text-muted-foreground">
        {index + 1}
      </TableCell>
      <TableCell>
        <p className="text-[13px] font-medium leading-5">{client.name}</p>
        <p className="text-[11px] text-muted-foreground">{client.accountStatus}</p>
        {row.migrated ? (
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
        {row.customPlan ? (
          <p className="mt-1 text-[10px] text-muted-foreground">{client.serviceType}</p>
        ) : null}
      </TableCell>
      <TableCell className="text-right tabular text-[13px]">
        {money(client.novemberBill)}
      </TableCell>
      <TableCell
        className={cn(
          "text-right tabular text-[13px]",
          row.balanceOverdue ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground",
        )}
      >
        {row.balanceText}
      </TableCell>
      {showContacts ? (
        <>
          <TableCell className="text-[12px] text-muted-foreground">{row.doctorName}</TableCell>
          <TableCell className="text-[12px] text-muted-foreground">{row.poc}</TableCell>
          <TableCell className="text-[12px] tabular">{row.contact}</TableCell>
          <TableCell className="text-[12px]">
            {row.email ? (
              <a href={`mailto:${row.email}`} className="text-primary hover:underline">
                {row.email}
              </a>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </TableCell>
          <TableCell className="text-[11px] text-muted-foreground">{row.notes}</TableCell>
        </>
      ) : null}
    </TableRow>
  );
}

export function DirectoryTable({
  clients,
  lastMonthLabel,
  showContacts,
}: {
  clients: ClientAggregate[];
  lastMonthLabel: string;
  showContacts: boolean;
}) {
  return (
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
          {clients.map((client, index) => (
            <DesktopDirectoryRow
              key={client.id}
              client={client}
              index={index}
              lastMonthLabel={lastMonthLabel}
              showContacts={showContacts}
            />
          ))}
          {clients.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={showContacts ? 11 : 6}
                className="h-20 text-center text-sm text-muted-foreground"
              >
                No accounts match the current filters.
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </div>
  );
}
