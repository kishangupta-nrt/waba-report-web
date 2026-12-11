import type { ClientAggregate } from "./types";

function cell(value: string | number | null | undefined): string {
  if (value == null) return "";
  const text = String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * CSV of the current filtered view — raw numbers so the file can be sorted and
 * pivoted in Excel or Sheets.
 */
export function clientsToCsv(
  clients: ClientAggregate[],
  period: string,
): string {
  const header = [
    "#",
    "Clinic",
    "Account status",
    "Plan",
    `Months active (of ${period})`,
    "Total messages",
    "Marketing",
    "Utility",
    "Authentication",
    "Service",
    "Billed",
    "Collected",
    "Pending",
    "Collection %",
  ];

  const rows = clients.map((client, index) => {
    const { totals } = client;
    const collectionPct = totals.billed > 0 ? (totals.paid / totals.billed) * 100 : 0;
    return [
      index + 1,
      client.name,
      client.accountStatus,
      client.serviceType,
      client.monthsActive,
      totals.total,
      totals.marketing,
      totals.utility,
      totals.authentication,
      totals.service,
      Math.round(totals.billed),
      Math.round(totals.paid),
      Math.round(totals.pending),
      collectionPct.toFixed(1),
    ];
  });

  return [header, ...rows].map((row) => row.map(cell).join(",")).join("\r\n");
}

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function downloadClientsCsv(
  clients: ClientAggregate[],
  period: string,
  label: string,
): void {
  const csv = clientsToCsv(clients, label);
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `nrt-waba-clients-${slug(period)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
