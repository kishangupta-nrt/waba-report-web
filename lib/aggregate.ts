import { monthLabel } from "./months";
import { statusColors } from "./colors";
import { migrationStatusFor } from "./migrations";
import type {
  BillingRecord,
  ClientAggregate,
  ClientFilters,
  ClientMonth,
  ClientRecord,
  DashboardAggregates,
  DashboardSettings,
  Dataset,
  MonthAggregate,
  StatusMixEntry,
  UsageRecord,
} from "./types";

export function statusKey(status: string): string {
  const s = (status ?? "").toLowerCase();
  if (s.includes("active") && !s.includes("inactive")) return "Active";
  if (s.includes("karix")) return "Karix / legacy";
  if (s.includes("restricted") || s.includes("meta")) return "Restricted";
  if (s.includes("payment") || s.includes("wait")) return "Payment follow-up";
  if (s.includes("migrat")) return "Migrated";
  if (s.includes("inactive")) return "Inactive";
  return "Unknown";
}

export function serviceKey(serviceType: string): "Prepaid" | "Postpaid" | "Other" {
  const s = (serviceType ?? "").toLowerCase();
  if (s.startsWith("prepaid")) return "Prepaid";
  if (s.startsWith("postpaid")) return "Postpaid";
  return "Other";
}

function emptyTotals() {
  return {
    marketing: 0,
    utility: 0,
    authentication: 0,
    service: 0,
    total: 0,
    billed: 0,
    paid: 0,
    pending: 0,
  };
}

function pctDelta(current: number, previous: number): number {
  if (!previous) return 0;
  return ((current - previous) / previous) * 100;
}

export function aggregate(
  dataset: Dataset,
  filters: ClientFilters = {},
): DashboardAggregates {
  const allMonths = [...dataset.months].sort();
  const monthFilter = filters.month && filters.month !== "all" ? filters.month : null;
  const months =
    monthFilter && allMonths.includes(monthFilter) ? [monthFilter] : allMonths;
  const settings: DashboardSettings = dataset.settings;

  const search = (filters.search ?? "").trim().toLowerCase();
  const wantedStatus = filters.status && filters.status !== "all" ? filters.status : null;
  const wantedService = filters.service && filters.service !== "all" ? filters.service : null;
  const wantedPayment =
    filters.payment && filters.payment !== "all" ? filters.payment : null;

  const usageByClient = new Map<number, Map<string, UsageRecord>>();
  for (const record of dataset.usage) {
    if (!usageByClient.has(record.clientId)) usageByClient.set(record.clientId, new Map());
    usageByClient.get(record.clientId)!.set(record.month, record);
  }
  const billingByClient = new Map<number, Map<string, BillingRecord>>();
  for (const record of dataset.billing) {
    if (!billingByClient.has(record.clientId)) billingByClient.set(record.clientId, new Map());
    billingByClient.get(record.clientId)!.set(record.month, record);
  }

  const clientAggregates: ClientAggregate[] = [];
  const monthTotals = new Map<string, ReturnType<typeof emptyTotals>>();

  for (const client of dataset.clients) {
    if (wantedStatus && statusKey(client.accountStatus) !== wantedStatus) continue;
    if (wantedService && serviceKey(client.serviceType) !== wantedService) continue;
    if (search) {
      const haystack = [
        client.name,
        client.doctorName,
        client.poc,
        client.email,
        client.contact,
        client.notes,
        client.accountStatus,
        client.serviceType,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(search)) continue;
    }

    const totals = emptyTotals();
    const clientMonths: ClientMonth[] = [];
    let monthsActive = 0;

    for (const month of months) {
      const usage = usageByClient.get(client.id)?.get(month);
      const bill = billingByClient.get(client.id)?.get(month);
      const marketing = usage?.marketing ?? 0;
      const utility = usage?.utility ?? 0;
      const authentication = usage?.authentication ?? 0;
      const service = usage?.service ?? 0;
      const total = marketing + utility + authentication + service;
      const billed = bill?.billed ?? 0;
      const paid = bill?.paid ?? 0;
      const pending = bill?.pending ?? 0;

      clientMonths.push({
        month,
        marketing,
        utility,
        authentication,
        service,
        total,
        billed,
        paid,
        pending,
      });

      totals.marketing += marketing;
      totals.utility += utility;
      totals.authentication += authentication;
      totals.service += service;
      totals.total += total;
      totals.billed += billed;
      totals.paid += paid;
      totals.pending += pending;
      if (total > 0) monthsActive += 1;
    }

    const matchesPayment =
      !wantedPayment ||
      (wantedPayment === "pending" && totals.pending > 0) ||
      (wantedPayment === "paid" && totals.billed > 0 && totals.pending <= 0) ||
      (wantedPayment === "partial" && totals.paid > 0 && totals.pending > 0);
    if (!matchesPayment) continue;

    for (const month of clientMonths) {
      if (!monthTotals.has(month.month)) monthTotals.set(month.month, emptyTotals());
      const agg = monthTotals.get(month.month)!;
      agg.marketing += month.marketing;
      agg.utility += month.utility;
      agg.authentication += month.authentication;
      agg.service += month.service;
      agg.total += month.total;
      agg.billed += month.billed;
      agg.paid += month.paid;
      agg.pending += month.pending;
    }

    clientAggregates.push({ ...client, totals, months: clientMonths, monthsActive });
  }

  const monthAggregates: MonthAggregate[] = months.map((month) => {
    const t = monthTotals.get(month) ?? emptyTotals();
    return {
      month,
      label: monthLabel(month),
      ...t,
      collectionPct: t.billed > 0 ? (t.paid / t.billed) * 100 : 0,
      volumeProgressPct:
        settings.monthlyVolumeTarget > 0 ? (t.total / settings.monthlyVolumeTarget) * 100 : 0,
    };
  });

  const totals = emptyTotals();
  for (const client of clientAggregates) {
    totals.marketing += client.totals.marketing;
    totals.utility += client.totals.utility;
    totals.authentication += client.totals.authentication;
    totals.service += client.totals.service;
    totals.total += client.totals.total;
    totals.billed += client.totals.billed;
    totals.paid += client.totals.paid;
    totals.pending += client.totals.pending;
  }

  const activeClients = clientAggregates.filter(
    (c) => statusKey(c.accountStatus) === "Active",
  ).length;
  const prepaidClients = clientAggregates.filter(
    (c) => serviceKey(c.serviceType) === "Prepaid",
  ).length;
  const postpaidClients = clientAggregates.filter(
    (c) => serviceKey(c.serviceType) === "Postpaid",
  ).length;

  const lastMonth = monthAggregates[monthAggregates.length - 1];
  const previousMonth = monthAggregates[monthAggregates.length - 2];
  const lastMonthDeltaPct = previousMonth?.total
    ? ((lastMonth?.total ?? 0) - previousMonth.total) / previousMonth.total * 100
    : 0;

  const previousShareTotal = previousMonth?.total ?? 0;
  const lastShareTotal = lastMonth?.total ?? 0;
  const migratedClients = clientAggregates.filter((c) => migrationStatusFor(c.name)).length;
  const zeroUsageClients = clientAggregates.filter((c) => c.totals.total === 0).length;
  const unknownStatusClients = clientAggregates.filter(
    (c) => statusKey(c.accountStatus) === "Unknown",
  ).length;

  const statusMixMap = new Map<string, StatusMixEntry>();
  for (const client of clientAggregates) {
    const key = statusKey(client.accountStatus);
    if (!statusMixMap.has(key)) {
      statusMixMap.set(key, {
        key,
        label: key,
        count: 0,
        volume: 0,
        pending: 0,
        color: statusColors[key] ?? statusColors.Unknown,
      });
    }
    const entry = statusMixMap.get(key)!;
    entry.count += 1;
    entry.volume += client.totals.total;
    entry.pending += client.totals.pending;
  }

  const serviceMixMap = new Map<string, StatusMixEntry>();
  const servicePalette: Record<string, string> = {
    Prepaid: "#0ea5e9",
    Postpaid: "#8b5cf6",
    Other: "#94a3b8",
  };
  for (const client of clientAggregates) {
    const key = serviceKey(client.serviceType);
    if (!serviceMixMap.has(key)) {
      serviceMixMap.set(key, {
        key,
        label: key,
        count: 0,
        volume: 0,
        pending: 0,
        color: servicePalette[key],
      });
    }
    const entry = serviceMixMap.get(key)!;
    entry.count += 1;
    entry.volume += client.totals.total;
    entry.pending += client.totals.pending;
  }

  return {
    months: monthAggregates,
    clients: clientAggregates,
    totals: {
      ...totals,
      clients: clientAggregates.length,
      activeClients,
      prepaidClients,
      postpaidClients,
      collectionPct: totals.billed > 0 ? (totals.paid / totals.billed) * 100 : 0,
      averageMonthlyVolume:
        monthAggregates.length > 0 ? totals.total / monthAggregates.length : 0,
      lastMonthVolume: lastMonth?.total ?? 0,
      lastMonthDeltaPct,
      lastMonthBilled: lastMonth?.billed ?? 0,
      lastMonthPaid: lastMonth?.paid ?? 0,
      lastMonthPending: lastMonth?.pending ?? 0,
      previousMonthVolume: previousMonth?.total ?? 0,
      previousMonthBilled: previousMonth?.billed ?? 0,
      previousMonthPaid: previousMonth?.paid ?? 0,
      previousMonthPending: previousMonth?.pending ?? 0,
      previousMonthMarketing: previousMonth?.marketing ?? 0,
      previousMonthUtility: previousMonth?.utility ?? 0,
      lastMonthBilledDeltaPct: pctDelta(lastMonth?.billed ?? 0, previousMonth?.billed ?? 0),
      lastMonthPaidDeltaPct: pctDelta(lastMonth?.paid ?? 0, previousMonth?.paid ?? 0),
      lastMonthPendingDeltaPct: pctDelta(lastMonth?.pending ?? 0, previousMonth?.pending ?? 0),
      lastMonthMarketingShareDeltaPts: lastShareTotal
        ? ((lastMonth?.marketing ?? 0) / lastShareTotal) * 100 -
          (previousShareTotal ? (previousMonth?.marketing ?? 0) / previousShareTotal * 100 : 0)
        : 0,
      lastMonthUtilityShareDeltaPts: lastShareTotal
        ? ((lastMonth?.utility ?? 0) / lastShareTotal) * 100 -
          (previousShareTotal ? (previousMonth?.utility ?? 0) / previousShareTotal * 100 : 0)
        : 0,
      volumeVsAveragePct: pctDelta(
        lastMonth?.total ?? 0,
        monthAggregates.length ? totals.total / monthAggregates.length : 0,
      ),
      migratedClients,
      zeroUsageClients,
      unknownStatusClients,
    },
    statusMix: Array.from(statusMixMap.values()).sort((a, b) => b.count - a.count),
    serviceMix: Array.from(serviceMixMap.values()).sort((a, b) => b.count - a.count),
    topClients: [...clientAggregates]
      .sort((a, b) => b.totals.total - a.totals.total)
      .slice(0, 10),
  };
}

export function emptyAggregate(settings: DashboardSettings, months: string[]): DashboardAggregates {
  return aggregate(
    {
      generatedAt: new Date().toISOString(),
      source: "seed",
      sheet: { id: "", gid: "", url: "" },
      months,
      clients: [],
      usage: [],
      billing: [],
      lastSync: null,
      settings,
    },
    {},
  );
}

export function clientDisplayStatus(status: string): string {
  return statusKey(status);
}

export function primaryContact(client: ClientRecord): string {
  return client.doctorName || client.poc || client.name;
}
