import { getDb, nowIso } from "@/lib/db";
import { touchDataset } from "@/lib/data";
import { serviceKey } from "@/lib/aggregate";
import type { DataSource } from "@/lib/types";
import type { ParsedWorkbook } from "./parse";

function nameKey(name: string): string {
  return name.toLowerCase().replace(/\s+/g, " ").trim();
}

export function applyParsedWorkbook(parsed: ParsedWorkbook, source: DataSource): number {
  const db = getDb();
  const now = nowIso();
  let applied = 0;

  const selectClient = db.prepare(
    "SELECT id, service_type, november_bill, current_balance FROM clients WHERE name_key = ?",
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

  const clientsById = new Map<string, { id: number; serviceType: string }>();

  db.exec("BEGIN");
  try {
    for (const client of parsed.clients) {
      const key = nameKey(client.name);
      const existing = selectClient.get(key) as
        | { id: number; service_type: string }
        | undefined;

      if (existing) {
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
          existing.id,
        );
        clientsById.set(key, { id: Number(existing.id), serviceType: existing.service_type });
        applied += 1;
      } else {
        const result = insertClient.run(
          client.name,
          key,
          client.accountStatus ?? "Unknown",
          client.serviceType ?? "Postpaid",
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
          now,
        );
        clientsById.set(key, {
          id: Number(result.lastInsertRowid),
          serviceType: client.serviceType ?? "Postpaid",
        });
        applied += 1;
      }
    }

    const resolve = (name: string) => {
      const key = nameKey(name);
      if (clientsById.has(key)) return clientsById.get(key)!;
      const existing = selectClient.get(key) as { id: number; service_type: string } | undefined;
      if (existing) {
        const entry = { id: Number(existing.id), serviceType: existing.service_type };
        clientsById.set(key, entry);
        return entry;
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
      const entry = { id: Number(result.lastInsertRowid), serviceType: "Postpaid" };
      clientsById.set(key, entry);
      applied += 1;
      return entry;
    };

    for (const usage of parsed.usage) {
      const client = resolve(usage.clientName);
      upsertUsage.run(
        client.id,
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
      const client = resolve(bill.clientName);
      const isPrepaid = serviceKey(client.serviceType) === "Prepaid";
      const billed = Math.max(0, bill.billed);
      const pending = isPrepaid ? 0 : Math.min(Math.max(0, bill.pending), billed);
      const paid = isPrepaid ? billed : Math.max(0, Math.min(bill.paid, billed - pending));
      upsertBilling.run(client.id, bill.month, billed, paid, pending, source, now);
      applied += 1;
    }

    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  touchDataset(source);
  return applied;
}
