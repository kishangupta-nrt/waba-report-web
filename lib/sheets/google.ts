import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { sheetInfo } from "@/lib/data";
import { monthLabel, recentMonths } from "@/lib/months";
import { parseDelimited } from "./csv";
import { monthFromTabName, type SheetTab } from "./parse";

const SHEETS_API = "https://sheets.googleapis.com/v4/spreadsheets";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const PREPAID_SHEET_ID =
  process.env.GOOGLE_PREPAID_SHEET_ID ?? "1IkmaCq0AKNGXIjl7Vikp0jEnLo5J1zJLoo3ijGe82Yo";
const PREPAID_TAB_NAME =
  process.env.GOOGLE_PREPAID_TAB_NAME ?? "WABA Prepaid Customer Sheet";

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

export interface GoogleWorkbook {
  mode: "service-account" | "api-key" | "published-csv";
  title: string;
  tabs: SheetTab[];
  warnings: string[];
}

function readServiceAccount(): ServiceAccount | null {
  const candidates = [
    process.env.GOOGLE_SERVICE_ACCOUNT_FILE,
    path.join(process.cwd(), "secrets", "service-account.json"),
    path.join(process.cwd(), "secrets", "service_account.json"),
  ].filter(Boolean) as string[];

  for (const candidate of candidates) {
    const file = path.isAbsolute(candidate) ? candidate : path.join(process.cwd(), candidate);
    try {
      if (!fs.existsSync(file)) continue;
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      if (parsed.client_email && parsed.private_key) return parsed as ServiceAccount;
    } catch {
      /* try the next source */
    }
  }

  if (process.env.GOOGLE_SERVICE_ACCOUNT_JSON) {
    try {
      const parsed = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON);
      if (parsed.client_email && parsed.private_key) return parsed as ServiceAccount;
    } catch {
      /* ignore */
    }
  }

  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY;
  if (email && key) {
    return { client_email: email, private_key: key.replace(/\\n/g, "\n") };
  }

  return null;
}

export function googleSyncConfigured(): boolean {
  if (process.env.GOOGLE_SHEETS_CSV_URL) return true;
  if (process.env.GOOGLE_SHEETS_API_KEY) return true;
  return readServiceAccount() != null;
}

async function serviceAccountToken(account: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const claims = Buffer.from(
    JSON.stringify({
      iss: account.client_email,
      scope: "https://www.googleapis.com/auth/spreadsheets.readonly",
      aud: TOKEN_URL,
      iat: now,
      exp: now + 3600,
    }),
  ).toString("base64url");

  const signature = crypto
    .sign("RSA-SHA256", Buffer.from(`${header}.${claims}`), account.private_key)
    .toString("base64url");

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claims}.${signature}`,
    }),
  });

  const json = (await response.json()) as { access_token?: string; error_description?: string; error?: string };
  if (!response.ok || !json.access_token) {
    throw new Error(
      `Google authentication failed: ${json.error_description ?? json.error ?? response.statusText}`,
    );
  }
  return json.access_token;
}

async function listSheets(
  apiKey: string | null,
  token: string | null,
  sheetId = sheetInfo().id,
): Promise<{ title: string; sheetId: number; hidden?: boolean }[]> {
  const url = new URL(`${SHEETS_API}/${sheetId}`);
  url.searchParams.set("fields", "properties.title,sheets.properties(title,sheetId,hidden)");
  if (apiKey) url.searchParams.set("key", apiKey);

  const response = await fetch(url, {
    headers: token ? { authorization: `Bearer ${token}` } : undefined,
    cache: "no-store",
  });
  const json = (await response.json()) as any;
  if (!response.ok) {
    const reason = json?.error?.message ?? response.statusText;
    throw new Error(
      `Could not open the spreadsheet (${response.status}): ${reason}. ` +
        `Share the sheet with the service account as a Viewer, or check the sheet id.`,
    );
  }
  return (json.sheets ?? []).map((sheet: any) => ({
    title: sheet.properties?.title ?? "",
    sheetId: Number(sheet.properties?.sheetId ?? 0),
    hidden: Boolean(sheet.properties?.hidden),
  }));
}

async function fetchValues(
  title: string,
  apiKey: string | null,
  token: string | null,
  sheetId = sheetInfo().id,
): Promise<string[][]> {
  const quoted = `'${title.replace(/'/g, "''")}'!A1:ZZ5000`;
  const url = new URL(`${SHEETS_API}/${sheetId}/values/${encodeURIComponent(quoted)}`);
  url.searchParams.set("majorDimension", "ROWS");
  url.searchParams.set("valueRenderOption", "FORMATTED_VALUE");
  if (apiKey) url.searchParams.set("key", apiKey);

  const response = await fetch(url, {
    headers: token ? { authorization: `Bearer ${token}` } : undefined,
    cache: "no-store",
  });
  const json = (await response.json()) as any;
  if (!response.ok) {
    throw new Error(
      `Could not read “${title}” (${response.status}): ${json?.error?.message ?? response.statusText}`,
    );
  }
  const values: unknown[][] = json.values ?? [];
  return values.map((row) => row.map((cell) => (cell == null ? "" : String(cell))));
}

export async function fetchGoogleWorkbook(
  options: { months?: string[] } = {},
): Promise<GoogleWorkbook> {
  const publishedCsv = process.env.GOOGLE_SHEETS_CSV_URL;
  if (publishedCsv) {
    const response = await fetch(publishedCsv, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(
        `Could not download the published CSV (${response.status}). Check GOOGLE_SHEETS_CSV_URL.`,
      );
    }
    const text = await response.text();
    return {
      mode: "published-csv",
      title: "Published CSV",
      tabs: [{ name: "Published CSV", values: parseDelimited(text) }],
      warnings: [],
    };
  }

  const apiKey = process.env.GOOGLE_SHEETS_API_KEY ?? null;
  const account = readServiceAccount();
  const token = account ? await serviceAccountToken(account) : null;

  if (!apiKey && !token) {
    throw new Error(
      "Google Sheets is not configured yet. Add a service account file at secrets/service-account.json " +
        "(share the sheet with its client_email) or set GOOGLE_SHEETS_API_KEY / GOOGLE_SHEETS_CSV_URL in .env.local.",
    );
  }

  const sheets = await listSheets(apiKey, token);
  const visible = sheets.filter((sheet) => !sheet.hidden && sheet.title);
  if (!visible.length) throw new Error("The spreadsheet has no readable tabs.");

  const months = options.months ?? recentMonths(5);
  const perMonth = new Map<string, (typeof visible)[number]>();
  const extras: typeof visible = [];
  for (const sheet of visible) {
    const month = monthFromTabName(sheet.title);
    if (month) {
      if (months.includes(month)) {
        // Tabs are in chronological order: the rightmost tab for a month wins.
        perMonth.set(month, sheet);
      }
    } else if (/master|client list|account list|directory/i.test(sheet.title)) {
      extras.push(sheet);
    }
  }

  const selected = months
    .map((month) => perMonth.get(month))
    .filter((sheet): sheet is (typeof visible)[number] => Boolean(sheet));
  for (const extra of extras) {
    if (!selected.some((sheet) => sheet.sheetId === extra.sheetId)) selected.push(extra);
  }

  const warnings = months
    .filter((month) => !perMonth.has(month))
    .map((month) => `No tab found for ${monthLabel(month)} (${month}) — that month is unchanged.`);

  if (!selected.length) {
    throw new Error(
      `No tabs matched the reporting window (${months.map(monthLabel).join(", ")}). ` +
        `Rename the monthly tabs to include the month, e.g. "Billing Till 30 November 2026".`,
    );
  }

  const tabs: SheetTab[] = [];
  const batchSize = 4;
  for (let start = 0; start < selected.length; start += batchSize) {
    const batch = selected.slice(start, start + batchSize);
    const results = await Promise.all(
      batch.map(async (sheet) => ({
        name: sheet.title,
        values: await fetchValues(sheet.title, apiKey, token),
      })),
    );
    tabs.push(...results);
  }

  // The prepaid customer master lives in a separate spreadsheet. It carries
  // account status, plan, wallet balance and contact details for every client.
  try {
    const prepaidSheets = await listSheets(apiKey, token, PREPAID_SHEET_ID);
    const prepaidTab = prepaidSheets.find((sheet) => sheet.title === PREPAID_TAB_NAME);
    if (prepaidTab) {
      tabs.push({
        name: PREPAID_TAB_NAME,
        values: await fetchValues(PREPAID_TAB_NAME, apiKey, token, PREPAID_SHEET_ID),
      });
    } else {
      warnings.push(`Prepaid tab \"${PREPAID_TAB_NAME}\" not found in the prepaid spreadsheet.`);
    }
  } catch (error) {
    warnings.push(
      `Prepaid master not synced: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  return {
    mode: token ? "service-account" : "api-key",
    title: "NRT Doctors WABA Billing",
    tabs,
    warnings,
  };
}
