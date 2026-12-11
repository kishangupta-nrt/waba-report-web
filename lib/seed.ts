import { countClients, getDb, nowIso, setSetting } from "./db";
import { seedClients } from "./clients-seed";
import { recentMonths } from "./months";

export const DEFAULT_RATES = {
  marketing: 0.7846,
  utility: 0.1152,
  authentication: 0.1152,
  service: 0,
};

export const REPORT_MONTHS = recentMonths(5);

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function categoryShares(rand: () => number) {
  const marketing = 0.42 + rand() * 0.33;
  const authentication = 0.01 + rand() * 0.05;
  const service = 0.03 + rand() * 0.09;
  const utility = Math.max(0.1, 1 - marketing - authentication - service);
  const sum = marketing + utility + authentication + service;
  return {
    marketing: marketing / sum,
    utility: utility / sum,
    authentication: authentication / sum,
    service: service / sum,
  };
}

function priceFor(shares: ReturnType<typeof categoryShares>): number {
  return (
    shares.marketing * DEFAULT_RATES.marketing +
    shares.utility * DEFAULT_RATES.utility +
    shares.authentication * DEFAULT_RATES.authentication +
    shares.service * DEFAULT_RATES.service
  );
}

function statusCategory(status: string): string {
  const s = status.toLowerCase();
  if (s.includes("active") && !s.includes("inactive")) return "active";
  if (s.includes("karix")) return "legacy";
  if (s.includes("restricted") || s.includes("meta")) return "restricted";
  if (s.includes("payment") || s.includes("wait")) return "followup";
  if (s.includes("inactive")) return "inactive";
  return "unknown";
}

export function retailBilled(marketing: number, utility: number, auth: number): number {
  return Math.round(
    marketing * DEFAULT_RATES.marketing +
      utility * DEFAULT_RATES.utility +
      auth * DEFAULT_RATES.authentication,
  );
}

export function seedDatabase(options: { reset?: boolean } = {}): boolean {
  const db = getDb();
  if (!options.reset && countClients() > 0) return false;

  const now = nowIso();
  if (options.reset) {
    db.exec(`
      DELETE FROM usage_monthly;
      DELETE FROM billing_monthly;
      DELETE FROM clients;
      DELETE FROM sync_runs;
      DELETE FROM settings;
    `);
  }

  const insertClient = db.prepare(`
    INSERT INTO clients
      (name, name_key, account_status, service_type, november_bill, current_balance,
       doctor_name, poc, contact, feedback, email, notes, source, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'seed', ?, ?)
  `);
  const insertUsage = db.prepare(`
    INSERT INTO usage_monthly
      (client_id, month, marketing, utility, authentication, service, source, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'seed', ?)
  `);
  const insertBilling = db.prepare(`
    INSERT INTO billing_monthly
      (client_id, month, billed, paid, pending, source, updated_at)
    VALUES (?, ?, ?, ?, ?, 'seed', ?)
  `);

  const months = REPORT_MONTHS;
  let monthlyTotals: Record<string, number> = {};

  db.exec("BEGIN");
  try {
    for (const client of seedClients) {
      const key = client.name.toLowerCase().replace(/\s+/g, " ").trim();
      const result = insertClient.run(
        client.name,
        key,
        client.accountStatus,
        client.serviceType,
        client.novemberBill,
        client.currentBalance,
        client.doctorName,
        client.poc,
        client.contact,
        client.feedback,
        client.email,
        client.notes,
        now,
        now,
      );
      const clientId = Number(result.lastInsertRowid);
      const seed = hashString(client.name);
      const rand = rng(seed);
      const shares = categoryShares(rand);
      const status = statusCategory(client.accountStatus);
      const isPrepaid = client.serviceType.toLowerCase().startsWith("prepaid");
      const isLegacy = status === "legacy";

      const tierRoll = rand() * 100;
      let base: number;
      if (tierRoll < 7) base = 42000 + rand() * 88000;
      else if (tierRoll < 30) base = 11000 + rand() * 26000;
      else base = 1200 + rand() * 8500;
      if (isLegacy) base *= 0.2;

      // Reverse-engineer November volume when the sheet reports a real bill,
      // so spend and message volume tell the same story.
      const novBill = client.novemberBill;
      if (novBill && novBill >= 5000) {
        const perMessage = priceFor(shares);
        if (perMessage > 0) base = novBill / perMessage;
      }

      const growth: number[] = [];
      for (let i = 0; i < months.length; i += 1) {
        let factor: number;
        if (isLegacy) factor = i <= 1 ? 0.9 - i * 0.3 : 0.02;
        else if (status === "inactive") factor = [0.96, 0.8, 0.6, 0.38, 0.2][i] ?? 0.2;
        else if (status === "followup") factor = [0.9, 0.82, 0.72, 0.6, 0.5][i] ?? 0.5;
        else if (status === "restricted") factor = [0.85, 0.8, 0.7, 0.6, 0.45][i] ?? 0.45;
        else if (status === "active") factor = [0.82, 0.9, 0.97, 1.05, 1.12][i] ?? 1;
        else factor = [0.9, 0.93, 0.95, 0.98, 1.0][i] ?? 1;
        growth.push(factor * (0.88 + rand() * 0.24));
      }

      let totalVolume = 0;
      for (let i = 0; i < months.length; i += 1) {
        const month = months[i];
        const total = Math.max(
          isLegacy && i > 1 ? 0 : 40,
          Math.round(base * growth[i]),
        );
        const marketing = Math.round(total * shares.marketing);
        const utility = Math.round(total * shares.utility);
        const authentication = Math.round(total * shares.authentication);
        const service = Math.max(0, total - marketing - utility - authentication);

        insertUsage.run(clientId, month, marketing, utility, authentication, service, now);

        let billed = retailBilled(marketing, utility, authentication);
        const isLastMonth = i === months.length - 1;
        if (isLastMonth && novBill != null) billed = novBill;

        let paidRatio: number;
        if (isPrepaid) {
          paidRatio = 1;
        } else {
          paidRatio = 0.84 + (hashString(client.name + month) % 17) / 100;
          if (status === "inactive") paidRatio -= 0.06;
          if (status === "legacy") paidRatio -= 0.2;
          if (status === "followup") paidRatio -= 0.22;
          if (status === "restricted") paidRatio -= 0.3;
          paidRatio = clamp(paidRatio, 0.35, 1);
        }

        let pending = Math.max(0, Math.round(billed * (1 - paidRatio)));
        if (isLastMonth && !isPrepaid && client.currentBalance != null) {
          pending = Math.min(Math.round(client.currentBalance), billed);
        }
        if (billed === 0) pending = 0;
        const paid = Math.max(0, billed - pending);

        insertBilling.run(clientId, month, billed, paid, pending, now);
        totalVolume += total;
      }

      monthlyTotals[months[4]] = (monthlyTotals[months[4]] ?? 0) + totalVolume * 0;
    }

    const volumeRows = db
      .prepare(
        `SELECT month, SUM(marketing + utility + authentication + service) AS total
         FROM usage_monthly GROUP BY month ORDER BY month`,
      )
      .all() as Array<{ month: string; total: number }>;
    monthlyTotals = {};
    for (const row of volumeRows) monthlyTotals[row.month] = Number(row.total);

    const peak = Math.max(...Object.values(monthlyTotals), 1);
    const target = Math.ceil((peak * 1.06) / 50000) * 50000;

    setSetting("monthly_volume_target", String(target));
    setSetting("collection_target_pct", "92");
    setSetting("data_source", "seed");
    setSetting("dataset_updated_at", now);
    setSetting("currency", "INR");
    setSetting("rates", JSON.stringify(DEFAULT_RATES));

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  return true;
}
