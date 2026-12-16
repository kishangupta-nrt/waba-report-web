export type DataSource = "seed" | "google-sheet" | "csv";

export interface ClientRecord {
  id: number;
  name: string;
  accountStatus: string;
  serviceType: string;
  novemberBill: number | null;
  currentBalance: number | null;
  doctorName: string | null;
  poc: string | null;
  contact: string | null;
  feedback: string | null;
  email: string | null;
  notes: string | null;
}

export interface UsageRecord {
  clientId: number;
  month: string;
  marketing: number;
  utility: number;
  authentication: number;
  service: number;
}

export interface BillingRecord {
  clientId: number;
  month: string;
  billed: number;
  paid: number;
  pending: number;
}

export interface SyncRun {
  id: number;
  source: string;
  startedAt: string;
  finishedAt: string | null;
  status: "running" | "success" | "error";
  rowsRead: number;
  rowsApplied: number;
  message: string | null;
}

export interface DashboardSettings {
  monthlyVolumeTarget: number;
  collectionTargetPct: number;
  currency: string;
  rates: {
    marketing: number;
    utility: number;
    authentication: number;
    service: number;
  };
}

export interface SheetInfo {
  id: string;
  gid: string;
  url: string;
}

export interface Dataset {
  generatedAt: string;
  source: DataSource;
  sheet: SheetInfo;
  months: string[];
  clients: ClientRecord[];
  usage: UsageRecord[];
  billing: BillingRecord[];
  lastSync: SyncRun | null;
  settings: DashboardSettings;
}

export interface ClientMonth {
  month: string;
  marketing: number;
  utility: number;
  authentication: number;
  service: number;
  total: number;
  billed: number;
  paid: number;
  pending: number;
}

export interface ClientTotals {
  marketing: number;
  utility: number;
  authentication: number;
  service: number;
  total: number;
  billed: number;
  paid: number;
  pending: number;
}

export interface ClientAggregate extends ClientRecord {
  totals: ClientTotals;
  months: ClientMonth[];
  monthsActive: number;
}

export interface MonthAggregate {
  month: string;
  label: string;
  marketing: number;
  utility: number;
  authentication: number;
  service: number;
  total: number;
  billed: number;
  paid: number;
  pending: number;
  collectionPct: number;
  volumeProgressPct: number;
}

export interface StatusMixEntry {
  key: string;
  label: string;
  count: number;
  volume: number;
  pending: number;
  color: string;
}

export interface DashboardAggregates {
  months: MonthAggregate[];
  clients: ClientAggregate[];
  totals: ClientTotals & {
    clients: number;
    activeClients: number;
    prepaidClients: number;
    postpaidClients: number;
    collectionPct: number;
    averageMonthlyVolume: number;
    lastMonthVolume: number;
    lastMonthDeltaPct: number;
    lastMonthBilled: number;
    lastMonthPending: number;
    lastMonthPaid: number;
    previousMonthVolume: number;
    previousMonthBilled: number;
    previousMonthPaid: number;
    previousMonthPending: number;
    previousMonthMarketing: number;
    previousMonthUtility: number;
    lastMonthBilledDeltaPct: number;
    lastMonthPaidDeltaPct: number;
    lastMonthPendingDeltaPct: number;
    lastMonthMarketingShareDeltaPts: number;
    lastMonthUtilityShareDeltaPts: number;
    volumeVsAveragePct: number;
    migratedClients: number;
    zeroUsageClients: number;
    unknownStatusClients: number;
  };
  statusMix: StatusMixEntry[];
  serviceMix: StatusMixEntry[];
  topClients: ClientAggregate[];
}

export type PaymentFilter = "all" | "pending" | "paid" | "partial";

export interface ClientFilters {
  status?: string;
  service?: string;
  search?: string;
  /** "all" or a YYYY-MM month key. */
  month?: string;
  payment?: PaymentFilter;
}
