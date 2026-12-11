import { getDb, nowIso } from "@/lib/db";
import { touchDataset } from "@/lib/data";
import { seedDatabase } from "@/lib/seed";
import type { DataSource } from "@/lib/types";
import { createClientMatcher } from "./match";
import type { ParsedWorkbook } from "./parse";

function nameKey(name: string): string {
  return name.toLowerCase().replace(/\s+/g, " ").trim();
}

type ClientRow = {
  id: number;
  name: string;
  service_type: string;
};

export function applyParsedWorkbook(
  parsed: ParsedWorkbook,
  source: DataSource,
  options: { latestMonth?: string } = {},
): number {
  // The client master roster carries account status, plan, balances and POC
  // details. Seed it first (a no-op when rows exist) so sheet spellings can be
  // matched onto it instead of creating duplicate clinics.
  seedDatabase();
  const db = getDb();
  const now = nowIso();
  let applied = 0;

  const months = [...parsed.billing.map((row) => row.month), ...parsed.usage.map((row) => row.month)].sort();
  const latestMonth = options.latestMonth ?? months.at(-1) ?? "";
  const hasData = parsed.usage.length > 0 || parsed.billing.length > 0;

  const existing = db
    .prepare("SELECT id, name, service_type FROM clients")
    .all() as ClientRow[];
  const match = createClientMatcher(existing);
  const knownByName = new Map<string, number>();
  for (const client of existing) knownByName.set(nameKey(client.name), Number(client.id));

  const selectClient = db.prepare(
    "SELECT id, service_type FROM clients WHERE id = ?",
  );
  const insertClient = db.prepare(`
    INSERT INTO clients
      (name, name_key, account_status, service_type, november_bill, current_balance,
       doctor_name, poc, contact, feedback, email, notes, source, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const updateClient = db.prepare(`
    UPDATE clients SET
      account_status = COALESCE(?, account_status),
      service_type = COALESCE(?, service_type),
      november_bill = COALESCE(?, november_bill),
      current_balance = COALESCE(?, current_balance),
      doctor_name = COALESCE(?, doctor_name),
      poc = COALESCE(?, poc),
      contact = COALESCE(?, contact),
      feedback = COALESCE(?, feedback),
      email = COALESCE(?, email),
      notes = COALESCE(?, notes),
      source = ?,
      updated_at = ?
    WHERE id = ?
  `);
  const upsertUsage = db.prepare(`
    INSERT INTO usage_monthly
      (client_id, month, marketing, utility, authentication, service, source, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(client_id, month) DO UPDATE SET
      marketing = excluded.marketing,
      utility = excluded.utility,
      authentication = excluded.authentication,
      service = excluded.service,
      source = excluded.source,
      updated_at = excluded.updated_at
  `);
  const upsertBilling = db.prepare(`
    INSERT INTO billing_monthly
      (client_id, month, billed, paid, pending, source, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(client_id, month) DO UPDATE SET
      billed = excluded.billed,
      paid = excluded.paid,
      pending = excluded.pending,
      source = excluded.source,
      updated_at = excluded.updated_at
  `);

  const serviceTypes = new Map<number, string>();
  for (const client of existing) serviceTypes.set(Number(client.id), client.service_type);

  function clientFor(name: string): { id: number; serviceType: string } {
    const key = nameKey(name);
    let id = knownByName.get(key);
    if (id == null) {
      const matched = match(name);
      if (matched != null) {
        id = matched;
        knownByName.set(key, id);
      }
    }
    if (id != null) {
      let serviceType = serviceTypes.get(id);
      if (!serviceType) {
        const row = selectClient.get(id) as { service_type: string } | undefined;
        serviceType = row?.service_type ?? "Postpaid";
      }
      return { id, serviceType };
    }

    const result = insertClient.run(
      name,
      key,
      "Unknown",
      "Postpaid",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      source,
      now,
      now,
    );
    const newId = Number(result.lastInsertRowid);
    knownByName.set(key, newId);
    serviceTypes.set(newId, "Postpaid");
    applied += 1;
    return { id: newId, serviceType: "Postpaid" };
  }

  db.exec("BEGIN");
  try {
    // Demo usage and billing never mix with a real dataset. Client records are
    // kept because they carry the account roster (status, plan, POC).
    if (hasData) {
      db.exec(`
        DELETE FROM usage_monthly WHERE source = 'seed';
        DELETE FROM billing_monthly WHERE source = 'seed';
      `);
    }

    for (const client of parsed.clients) {
      const target = clientFor(client.name);
      updateClient.run(
        client.accountStatus ?? null,
        client.serviceType ?? null,
        client.novemberBill ?? null,
        client.currentBalance ?? null,
        client.doctorName ?? null,
        client.poc ?? null,
        client.contact ?? null,
        client.feedback ?? null,
        client.email ?? null,
        client.notes ?? null,
        source,
        now,
        target.id,
      );
      applied += 1;
    }

    for (const usage of parsed.usage) {
      const target = clientFor(usage.clientName);
      upsertUsage.run(
        target.id,
        usage.month,
        usage.marketing,
        usage.utility,
        usage.authentication,
        usage.service,
        source,
        now,
      );
      applied += 1;
    }

    for (const bill of parsed.billing) {
      const target = clientFor(bill.clientName);
      const isPrepaid = target.serviceType.toLowerCase().startsWith("prepaid");
      const billed = Math.max(0, bill.billed);
      const pending = isPrepaid ? 0 : Math.min(Math.max(0, bill.pending), billed);
      const paid = isPrepaid ? billed : Math.max(0, Math.min(bill.paid, billed - pending));
      upsertBilling.run(target.id, bill.month, billed, paid, pending, source, now);
      applied += 1;
    }

    if (latestMonth) {
      // Sheet-discovered accounts become active when they messaged in the
      // latest month; existing roster statuses are left alone.
      db.prepare(
        `UPDATE clients SET account_status = 'Active'
         WHERE account_status = 'Unknown' AND id IN (
           SELECT client_id FROM usage_monthly
           WHERE month = ?
             AND marketing + utility + authentication + service > 0
         )`,
      ).run(latestMonth);

      // Fill gaps in the client-master snapshot for accounts that only exist in
      // the sheet. Values supplied in the client roster (November bill, current
      // balance) are preserved rather than overwritten.
      db.prepare(
        `UPDATE clients SET
           november_bill = COALESCE(
             november_bill,
             (SELECT billed FROM billing_monthly b
              WHERE b.client_id = clients.id AND b.month = ?)
           ),
           current_balance = CASE
             WHEN lower(service_type) LIKE 'prepaid%' THEN current_balance
             ELSE COALESCE(
               current_balance,
               (SELECT ROUND(COALESCE(SUM(pending), 0)) FROM billing_monthly b
                WHERE b.client_id = clients.id)
             )
           END,
           updated_at = ?
         WHERE id IN (SELECT client_id FROM billing_monthly WHERE month = ?)`,
      ).run(latestMonth, now, latestMonth);
    }

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  touchDataset(source);
  return applied;
}
