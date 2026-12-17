import { ChevronDown } from "lucide-react";
import { PlanBadge, StatusBadge } from "@/components/status-badge";
import { ClientMeta } from "@/components/client-detail";
import type { ClientViewProps } from "@/components/client-card";
import { Progress } from "@/components/ui/progress";
import { TableCell, TableRow } from "@/components/ui/table";
import { initialsOf, money, num } from "@/lib/format";
import { monthLabel } from "@/lib/months";
import { cn } from "@/lib/utils";
import type { ClientAggregate } from "@/lib/types";

function ClientMonthlyTable({ client }: { client: ClientAggregate }) {
  return (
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
  );
}

export function ClientRow({
  serial,
  client,
  isOpen,
  maxVolume,
  showContacts,
  onToggle,
}: ClientViewProps) {
  const shareOfMax = (client.totals.total / maxVolume) * 100;
  const subtitle = client.doctorName || client.poc;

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
              {subtitle ? (
                <p className="truncate text-[11px] text-muted-foreground">{subtitle}</p>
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
                <ClientMonthlyTable client={client} />
              </div>
              <ClientMeta client={client} showContacts={showContacts} />
            </div>
          </TableCell>
        </TableRow>
      ) : null}
    </>
  );
}
