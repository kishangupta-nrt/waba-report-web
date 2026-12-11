import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

export type SqliteDb = DatabaseSync;

const globalForDb = globalThis as unknown as { __wabaDb?: SqliteDb };

export function databaseFile(): string {
  const configured = process.env.WABA_DB_PATH;
  if (configured && configured.trim()) {
    return path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
  }
  return path.join(process.cwd(), "data", "waba.db");
}

const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS clients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    name_key TEXT NOT NULL UNIQUE,
    account_status TEXT NOT NULL DEFAULT 'Unknown',
    service_type TEXT NOT NULL DEFAULT 'Postpaid',
    november_bill REAL,
    current_balance REAL,
    doctor_name TEXT,
    poc TEXT,
    contact TEXT,
    feedback TEXT,
    email TEXT,
    notes TEXT,
    source TEXT NOT NULL DEFAULT 'seed',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS usage_monthly (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    month TEXT NOT NULL,
    marketing INTEGER NOT NULL DEFAULT 0,
    utility INTEGER NOT NULL DEFAULT 0,
    authentication INTEGER NOT NULL DEFAULT 0,
    service INTEGER NOT NULL DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'seed',
    updated_at TEXT NOT NULL,
    UNIQUE(client_id, month)
  );

  CREATE TABLE IF NOT EXISTS billing_monthly (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    month TEXT NOT NULL,
    billed REAL NOT NULL DEFAULT 0,
    paid REAL NOT NULL DEFAULT 0,
    pending REAL NOT NULL DEFAULT 0,
    source TEXT NOT NULL DEFAULT 'seed',
    updated_at TEXT NOT NULL,
    UNIQUE(client_id, month)
  );

  CREATE TABLE IF NOT EXISTS sync_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL,
    started_at TEXT NOT NULL,
    finished_at TEXT,
    status TEXT NOT NULL,
    rows_read INTEGER NOT NULL DEFAULT 0,
    rows_applied INTEGER NOT NULL DEFAULT 0,
    message TEXT
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_usage_month ON usage_monthly(month);
  CREATE INDEX IF NOT EXISTS idx_billing_month ON billing_monthly(month);
`;

export function getDb(): SqliteDb {
  if (globalForDb.__wabaDb) return globalForDb.__wabaDb;

  const file = databaseFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(SCHEMA);
  globalForDb.__wabaDb = db;
  return db;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function setSetting(key: string, value: string): void {
  getDb()
    .prepare(
      "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
    )
    .run(key, value);
}

export function getSetting(key: string, fallback: string): string {
  const row = getDb().prepare("SELECT value FROM settings WHERE key = ?").get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? fallback;
}

export function countClients(): number {
  const row = getDb().prepare("SELECT COUNT(*) AS c FROM clients").get() as { c: number };
  return Number(row?.c ?? 0);
}
