import { parseMonth, parseMonthLoose, recentMonths } from "@/lib/months";

export type SheetTab = { name: string; values: string[][] };

export type ParsedField =
  | "client"
  | "doctor"
  | "poc"
  | "contact"
  | "email"
  | "feedback"
  | "notes"
  | "status"
  | "serviceType"
  | "month"
  | "marketing"
  | "utility"
  | "authentication"
  | "service"
  | "total"
  | "billed"
  | "paymentStatus"
  | "paid"
  | "pending";

export interface ParsedClient {
  name: string;
  accountStatus?: string;
  serviceType?: string;
  novemberBill?: number | null;
  currentBalance?: number | null;
  doctorName?: string | null;
  poc?: string | null;
  contact?: string | null;
  feedback?: string | null;
  email?: string | null;
  notes?: string | null;
}

export interface ParsedUsage {
  clientName: string;
  month: string;
  marketing: number;
  utility: number;
  authentication: number;
  service: number;
}

export interface ParsedBilling {
  clientName: string;
  month: string;
  billed: number;
  paid: number;
  pending: number;
}

export interface ParsedWorkbook {
  clients: ParsedClient[];
  usage: ParsedUsage[];
  billing: ParsedBilling[];
  rowsRead: number;
  warnings: string[];
  tabs: string[];
}

// Ordered: earlier fields win when two aliases collide.
const FIELD_ALIASES: Array<[ParsedField, string[]]> = [
  [
    "client",
    [
      "clinicname",
      "nameofclinichospital",
      "nameofclinic",
      "nameofhospital",
      "clinicnamehospital",
      "clientname",
      "customername",
      "accountname",
      "businessname",
      "hospitalname",
      "clinic",
      "client",
      "customer",
      "account",
      "hospital",
      "organisation",
      "organization",
      "name",
    ],
  ],
  [
    "month",
    [
      "month",
      "period",
      "billingmonth",
      "usagemonth",
      "monthyear",
      "billingperiod",
      "billduration",
      "cycle",
    ],
  ],
  ["status", ["accountstatus", "status", "accountstate"]],
  ["serviceType", ["servicetype", "billingtype", "billingmodel", "serviceplan", "plan", "model", "accounttype"]],
  [
    "marketing",
    [
      "marketingmessages",
      "marketingmessage",
      "marketingmsg",
      "marketingvolume",
      "marketingcount",
      "marketingmessagescount",
      "marketing",
    ],
  ],
  [
    "utility",
    [
      "utilitymessages",
      "utilitymessage",
      "utilitymsg",
      "utilityvolume",
      "utilitycount",
      "utilitymessagescount",
      "utility",
    ],
  ],
  [
    "authentication",
    [
      "authenticationmessages",
      "authenticationmessage",
      "authenticationmsg",
      "authenticationcount",
      "authentication",
      "authmessages",
      "authmessage",
      "auth",
      "otpmessages",
    ],
  ],
  [
    "service",
    ["servicemessages", "servicemessage", "servicemsg", "servicecount", "freeservice", "service"],
  ],
  [
    "total",
    [
      "totalmessages",
      "totalmessage",
      "totalvolume",
      "totalmsg",
      "totalusage",
      "totalcount",
      "messagevolume",
      "messages",
      "msgs",
      "volume",
      "total",
    ],
  ],
  [
    "billed",
    [
      "billedamount",
      "billamount",
      "invoiceamount",
      "totalbilled",
      "monthlybill",
      "novemberbill",
      "totalamtgstinr",
      "totalamtgst",
      "totalamountgst",
      "totalamountwithgst",
      "grandtotal",
      "billed",
      "invoice",
      "charges",
      "bill",
      "amount",
    ],
  ],
  [
    "paymentStatus",
    [
      "paymentstatus",
      "paymentremarks",
      "paymentcomment",
      "statusofpayment",
      "billpaymentstatus",
    ],
  ],
  [
    "paid",
    [
      "paidamount",
      "amountpaid",
      "receivedamount",
      "paymentreceived",
      "collectedamount",
      "collection",
      "collected",
      "received",
      "paid",
      "payment",
    ],
  ],
  [
    "pending",
    [
      "pendingamount",
      "outstandingamount",
      "currentbalance",
      "currentwalletbalance",
      "walletbalance",
      "walletamount",
      "amountdue",
      "outstanding",
      "balance",
      "pending",
      "unpaid",
      "dues",
      "due",
      "arrears",
    ],
  ],
  [
    "doctor",
    ["doctorname", "clientdoctorname", "doctor", "drname", "clientdoctor", "consultant"],
  ],
  ["poc", ["pointofcontact", "poc", "spoc", "contactperson", "coordinator"]],
  [
    "contact",
    ["contactnumber", "contactno", "phonenumber", "mobilenumber", "whatsapp", "contact", "phone", "mobile", "number"],
  ],
  ["email", ["emailaddress", "emailid", "email", "mail"]],
  ["feedback", ["servicefeedback", "feedback", "customersentiment"]],
  ["notes", ["notes", "note", "remarks", "remark", "comment", "comments", "action"]],
];

const aliasToField = new Map<string, ParsedField>();
for (const [field, aliases] of FIELD_ALIASES) {
  for (const alias of aliases) {
    if (!aliasToField.has(alias)) aliasToField.set(alias, field);
  }
}

function normalizeHeader(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function headerMap(row: string[]): Map<number, ParsedField> {
  const map = new Map<number, ParsedField>();
  const seen = new Set<ParsedField>();
  row.forEach((cell, index) => {
    const field = aliasToField.get(normalizeHeader(cell));
    if (field && !seen.has(field)) {
      map.set(index, field);
      seen.add(field);
    }
  });
  return map;
}

/** Parses "1,234", "₹ 1,234.5", "3617+980", "-" into a number (or null). */
export function parseNumber(value: unknown): number | null {
  if (value == null) return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const raw = String(value).trim();
  if (!raw || /^(-|—|n\/?a|null)$/i.test(raw)) return null;
  const cleaned = raw.replace(/[₹$,\s]/g, "");
  if (/^\d+(\.\d+)?(\+\d+(\.\d+)?)+$/.test(cleaned)) {
    return cleaned
      .split("+")
      .map(Number)
      .reduce((sum, part) => sum + (Number.isFinite(part) ? part : 0), 0);
  }
  const match = cleaned.match(/-?\d+(\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

export function monthFromTabName(name: string): string | null {
  // "Nov Billing", "Billing Till 30 November 2026", "usage jul-26" ...
  return parseMonthLoose(name);
}

function clean(value: string | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

function moneyOrNull(value: number | null): number | null {
  return value == null ? null : Math.max(0, value);
}

interface DetectedTable {
  headerIndex: number;
  map: Map<number, ParsedField>;
  score: number;
}

function detectTable(values: string[][]): DetectedTable | null {
  let best: DetectedTable | null = null;
  const limit = Math.min(values.length, 12);
  for (let index = 0; index < limit; index += 1) {
    const row = values[index];
    if (!row || row.filter((cell) => clean(cell)).length < 2) continue;
    const map = headerMap(row);
    const fields = new Set(map.values());
    if (!fields.has("client")) continue;
    const score = fields.size;
    if (!best || score > best.score) best = { headerIndex: index, map, score };
  }
  return best;
}

export function parseWorkbook(
  tabs: SheetTab[],
  options: { defaultMonth?: string } = {},
): ParsedWorkbook {
  const warnings: string[] = [];
  const clients = new Map<string, ParsedClient>();
  const usage = new Map<string, ParsedUsage>();
  const billing = new Map<string, ParsedBilling>();
  const defaultMonth = options.defaultMonth ?? recentMonths(5).at(-1) ?? "";
  let rowsRead = 0;
  let skipped = 0;
  const skippedTabs: string[] = [];

  // People sometimes overwrite a clinic name with the header text while
  // copy-pasting rows. Keep a lookup from contact/POC to the account name so
  // those rows can be recovered instead of silently dropped.
  const contactToName = new Map<string, string>();
  const pocToName = new Map<string, string>();
  const contactKey = (value: string | null | undefined) => String(value ?? "").replace(/\D/g, "");

  function rememberIdentity(name: string, contact: string | null | undefined, poc: string | null | undefined) {
    const phone = contactKey(contact);
    if (phone.length >= 8 && !contactToName.has(phone)) contactToName.set(phone, name);
    const person = String(poc ?? "").toLowerCase().replace(/\s+/g, " ").trim();
    if (person.length >= 3 && !pocToName.has(person)) pocToName.set(person, name);
  }

  function recoverName(contact: string | null | undefined, poc: string | null | undefined): string | null {
    const phone = contactKey(contact);
    if (phone.length >= 8) {
      const hit = contactToName.get(phone);
      if (hit) return hit;
    }
    const person = String(poc ?? "").toLowerCase().replace(/\s+/g, " ").trim();
    if (person.length >= 3) {
      const hit = pocToName.get(person);
      if (hit) return hit;
    }
    return null;
  }

  function upsertClient(name: string): ParsedClient {
    const key = name.toLowerCase().replace(/\s+/g, " ").trim();
    let entry = clients.get(key);
    if (!entry) {
      entry = { name };
      clients.set(key, entry);
    }
    return entry;
  }

  for (const tab of tabs) {
    if (!tab.values?.length) continue;
    const table = detectTable(tab.values);
    if (!table) {
      skippedTabs.push(tab.name);
      continue;
    }
    if (table.headerIndex > 0) {
      const pre = tab.values
        .slice(0, table.headerIndex)
        .flat()
        .filter((cell) => clean(cell)).length;
      if (pre > 0) warnings.push(`“${tab.name}”: ignored ${pre} header note cell(s).`);
    }

    const tabMonth = monthFromTabName(tab.name);
    const fields = table.map;
    const has = (field: ParsedField) => Array.from(fields.values()).includes(field);
    const valueOf = (row: string[], field: ParsedField): string | undefined => {
      for (const [index, mapped] of fields.entries()) {
        if (mapped === field) return row[index];
      }
      return undefined;
    };
    const numberOf = (row: string[], field: ParsedField): number | null =>
      parseNumber(valueOf(row, field));

    let tabUsageRows = 0;
    let tabBillingRows = 0;
    let tabClientRows = 0;
    let usedDefaultMonth = false;

    for (let index = table.headerIndex + 1; index < tab.values.length; index += 1) {
      const row = tab.values[index];
      if (!row || !row.some((cell) => clean(cell))) continue;
      let rawName = clean(valueOf(row, "client"));
      if (!rawName) {
        skipped += 1;
        continue;
      }
      // Repeated header rows and total rows show up inside the data block.
      const headerLike =
        aliasToField.has(normalizeHeader(rawName)) ||
        /^(name of clinic|clinic\/hospital|s\.?\s*no|sr\.?\s*no|total|grand total)\b/i.test(rawName);
      if (headerLike) {
        const hasValues = (
          ["marketing", "utility", "authentication", "service", "total", "billed", "paid", "pending"] as const
        ).some((field) => (numberOf(row, field) ?? 0) > 0);
        const recovered = hasValues
          ? recoverName(clean(valueOf(row, "contact")), clean(valueOf(row, "poc")))
          : null;
        if (!recovered) {
          skipped += 1;
          continue;
        }
        rawName = recovered;
        warnings.push(
          `“${tab.name}”: recovered “${recovered}” from a row whose clinic name contained the header text.`,
        );
      }
      rowsRead += 1;

      const client = upsertClient(rawName);
      const status = clean(valueOf(row, "status"));
      const serviceType = clean(valueOf(row, "serviceType"));
      const doctor = clean(valueOf(row, "doctor"));
      const poc = clean(valueOf(row, "poc"));
      const contact = clean(valueOf(row, "contact"));
      const email = clean(valueOf(row, "email"));
      const feedback = clean(valueOf(row, "feedback"));
      const notes = clean(valueOf(row, "notes"));
      rememberIdentity(rawName, contact, poc);

      if (status) client.accountStatus = status;
      if (serviceType) client.serviceType = serviceType;
      if (doctor) client.doctorName = doctor;
      if (poc) client.poc = poc;
      if (contact) client.contact = contact;
      if (email) client.email = email;
      if (feedback) client.feedback = feedback;
      if (notes) client.notes = notes;

      const monthValue = clean(valueOf(row, "month"));
      // The tab is the billing run, so it wins: a November tab can contain a
      // catch-up row for "Till 31 August 2026", and that earlier period has
      // already been billed in its own tab. Attach the row to the tab's month
      // to keep each month's total equal to the sheet's own monthly register.
      let month = tabMonth;
      if (!month) {
        month = monthValue ? parseMonthLoose(monthValue) : null;
        if (monthValue && !month) {
          warnings.push(`“${tab.name}”: could not parse month “${monthValue}”.`);
        }
      }

      const marketing = numberOf(row, "marketing") ?? 0;
      const utility = numberOf(row, "utility") ?? 0;
      const authentication = numberOf(row, "authentication") ?? 0;
      const service = numberOf(row, "service") ?? 0;
      const total = numberOf(row, "total");
      const billedRaw = numberOf(row, "billed");
      const paidRaw = numberOf(row, "paid");
      const pendingRaw = numberOf(row, "pending");
      const paymentStatus = clean(valueOf(row, "paymentStatus"));

      const hasUsage =
        has("marketing") || has("utility") || has("authentication") || has("service") || has("total");
      const hasBilling = has("billed") || has("paid") || has("pending");

      const noMonthColumn = !has("month") && !tabMonth;
      // A tab that carries account status + billing but no usage is the client
      // master ("November Bill" / "Current balance"), not a usage tab.
      const looksLikeMaster =
        !hasUsage && hasBilling && (has("status") || has("serviceType"));
      const isClientMaster = noMonthColumn || looksLikeMaster;

      if (isClientMaster) {
        tabClientRows += 1;
        if (!hasUsage && hasBilling) {
          if (billedRaw != null) client.novemberBill = moneyOrNull(billedRaw);
          if (pendingRaw != null) client.currentBalance = moneyOrNull(pendingRaw);
        } else if (hasUsage) {
          warnings.push(
            `“${tab.name}”: usage columns ignored because no month column was present.`,
          );
        }
        continue;
      }

      const resolvedMonth = month ?? defaultMonth;
      if (!month) usedDefaultMonth = true;

      if (hasUsage) {
        let m = marketing;
        let u = utility;
        let a = authentication;
        let s = service;
        if (total != null && m + u + a + s === 0) {
          m = total;
        }
        const usageKey = `${rawName.toLowerCase()}::${resolvedMonth}`;
        usage.set(usageKey, {
          clientName: rawName,
          month: resolvedMonth,
          marketing: Math.max(0, Math.round(m)),
          utility: Math.max(0, Math.round(u)),
          authentication: Math.max(0, Math.round(a)),
          service: Math.max(0, Math.round(s)),
        });
        tabUsageRows += 1;
      }

      if (hasBilling) {
        let billed = billedRaw ?? 0;
        let pending = pendingRaw;
        let paid = paidRaw;
        // Payment Status is text ("Payment Recieved", "Pending From Clients End",
        // "Refused to pay", blank). Treat anything explicitly marked received as
        // collected; blank or refused stays outstanding.
        if (pending == null && paid == null) {
          const received = Boolean(paymentStatus) &&
            /recie|receiv|collected|settled|success/i.test(paymentStatus!) &&
            !/not\s|pending|refus|unpaid|due/i.test(paymentStatus!);
          paid = received ? billed : 0;
          pending = received ? 0 : billed;
        }
        if (pending == null && paid != null) pending = Math.max(0, billed - paid);
        if (paid == null && pending != null) paid = Math.max(0, billed - pending);
        if (billed === 0 && paid != null && pending != null) billed = paid + pending;
        billed = Math.max(0, billed);
        pending = Math.max(0, pending ?? 0);
        paid = Math.max(0, Math.min(paid ?? billed - pending, billed));
        const billingKey = `${rawName.toLowerCase()}::${resolvedMonth}`;
        billing.set(billingKey, { clientName: rawName, month: resolvedMonth, billed, paid, pending });
        tabBillingRows += 1;
      }
    }

    if (usedDefaultMonth) {
      warnings.push(
        `“${tab.name}”: rows without a month were assigned to ${defaultMonth}.`,
      );
    }
    if (!has("marketing") && !has("utility") && (has("total") || tabUsageRows > 0)) {
      warnings.push(`“${tab.name}”: only a total volume column was found — counted as marketing.`);
    }
  }

  if (skippedTabs.length) {
    warnings.push(`Skipped tab(s) without a recognisable header: ${skippedTabs.join(", ")}.`);
  }
  if (skipped > 0) warnings.push(`Ignored ${skipped} blank, header or total row(s).`);
  if (usage.size === 0 && billing.size === 0) {
    warnings.push(
      "No usage or billing rows were recognised. Check the column headers against the CSV template.",
    );
  }

  return {
    clients: Array.from(clients.values()),
    usage: Array.from(usage.values()),
    billing: Array.from(billing.values()),
    rowsRead,
    warnings: Array.from(new Set(warnings)),
    tabs: tabs.map((tab) => tab.name),
  };
}
