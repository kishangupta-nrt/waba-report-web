import { getDb, getSetting, nowIso } from "./db";
import { applyMigrationStatuses } from "./migrations";
import { seedDatabase, DEFAULT_RATES, REPORT_MONTHS } from "./seed";
import type {
  BillingRecord,
  ClientRecord,
  DashboardSettings,
  Dataset,
  DataSource,
  SyncRun,
  UsageRecord,
} from "./types";

const SHEET_ID = process.env.NEXT_PUBLIC_SHEET_ID ?? "1CbxA0qWbL_8i67Ohj-GCrwSZYX55jDn8dIKYa2T5ke8";
const SHEET_GID = process.env.NEXT_PUBLIC_SHEET_GID ?? "103085594";

export function sheetInfo() {
  return {
    id: SHEET_ID,
    gid: SHEET_GID,
    url: `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit?gid=${SHEET_GID}#gid=${SHEET_GID}`,
  };
}

function parseRates(raw: string | null) {
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    if (parsed && typeof parsed.marketing === "number") return parsed;
  } catch {
    /* ignore malformed settings */
  }
  return DEFAULT_RATES;
}

function settingsSnapshot(): DashboardSettings {
  const rates = parseRates(getSetting("rates", ""));
  return {
    monthlyVolumeTarget: Number(getSetting("monthly_volume_target", "1000000")) || 1000000,
    collectionTargetPct: Number(getSetting("collection_target_pct", "92")) || 92,
    currency: getSetting("currency", "INR"),
    rates,
  };
}

export function getLastSync(): SyncRun | null {
  const row = getDb()
    .prepare(
      `SELECT id, source, started_at, finished_at, status, rows_read, rows_applied, message
       FROM sync_runs ORDER BY id DESC LIMIT 1`,
    )
    .get() as
    | {
        id: number;
        source: string;
        started_at: string;
        finished_at: string | null;
        status: SyncRun["status"];
        rows_read: number;
        rows_applied: number;
        message: string | null;
      }
    | undefined;
  if (!row) return null;
  return {
    id: Number(row.id),
    source: row.source,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    status: row.status,
    rowsRead: Number(row.rows_read),
    rowsApplied: Number(row.rows_applied),
    message: row.message,
  };
}

export function getDataset(): Dataset {
  seedDatabase();
  const db = getDb();

  const clientRows = db
    .prepare(
      `SELECT id, name, account_status, service_type, november_bill, current_balance,
              doctor_name, poc, contact, feedback, email, notes
       FROM clients ORDER BY name COLLATE NOCASE`,
    )
    .all() as Array<Record<string, unknown>>;

  const clients: ClientRecord[] = clientRows.map((row) => ({
    id: Number(row.id),
    name: String(row.name),
    accountStatus: String(row.account_status ?? "Unknown"),
    serviceType: String(row.service_type ?? "Postpaid"),
    novemberBill: row.november_bill == null ? null : Number(row.november_bill),
    currentBalance: row.current_balance == null ? null : Number(row.current_balance),
    doctorName: row.doctor_name == null ? null : String(row.doctor_name),
    poc: row.poc == null ? null : String(row.poc),
    contact: row.contact == null ? null : String(row.contact),
    feedback: row.feedback == null ? null : String(row.feedback),
    email: row.email == null ? null : String(row.email),
    notes: row.notes == null ? null : String(row.notes),
  }));

  const usageRows = db
    .prepare(
      `SELECT client_id, month, marketing, utility, authentication, service
       FROM usage_monthly`,
    )
    .all() as Array<Record<string, unknown>>;

  const usage: UsageRecord[] = usageRows.map((row) => ({
    clientId: Number(row.client_id),
    month: String(row.month),
    marketing: Number(row.marketing),
    utility: Number(row.utility),
    authentication: Number(row.authentication),
    service: Number(row.service),
  }));

  const billingRows = db
    .prepare(`SELECT client_id, month, billed, paid, pending FROM billing_monthly`)
    .all() as Array<Record<string, unknown>>;

  const billing: BillingRecord[] = billingRows.map((row) => ({
    clientId: Number(row.client_id),
    month: String(row.month),
    billed: Number(row.billed),
    paid: Number(row.paid),
    pending: Number(row.pending),
  }));

  const monthsWithData = Array.from(new Set(usage.map((u) => u.month))).sort();
  const months = monthsWithData.length ? monthsWithData : REPORT_MONTHS;

  const source = (getSetting("data_source", "seed") as DataSource) ?? "seed";

  return {
    generatedAt: nowIso(),
    source,
    sheet: sheetInfo(),
    months,
    clients: applyMigrationStatuses(clients),
    usage,
    billing,
    lastSync: getLastSync(),
    settings: settingsSnapshot(),
  };
}

export function startSyncRun(source: string): number {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO sync_runs (source, started_at, status, rows_read, rows_applied, message)
       VALUES (?, ?, 'running', 0, 0, NULL)`,
    )
    .run(source, nowIso());
  return Number(result.lastInsertRowid);
}

export function finishSyncRun(
  id: number,
  status: "success" | "error",
  rowsRead: number,
  rowsApplied: number,
  message: string | null,
): void {
  getDb()
    .prepare(
      `UPDATE sync_runs
       SET status = ?, rows_read = ?, rows_applied = ?, message = ?, finished_at = ?
       WHERE id = ?`,
    )
    .run(status, rowsRead, rowsApplied, message, nowIso(), id);
}

export function touchDataset(source: DataSource): void {
  const db = getDb();
  const now = nowIso();
  db.prepare(`INSERT INTO settings (key, value) VALUES ('data_source', ?)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(source);
  db.prepare(`INSERT INTO settings (key, value) VALUES ('dataset_updated_at', ?)
              ON CONFLICT(key) DO UPDATE SET value = excluded.value`).run(now);
}
