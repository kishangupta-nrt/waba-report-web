export const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Last `count` complete months (the current month is still in progress). */
export function recentMonths(count = 5, now = new Date()): string[] {
  const months: string[] = [];
  const cursor = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
  for (let i = count; i >= 1; i -= 1) {
    const d = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() - i, 1));
    months.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return months;
}

export function monthLabel(month: string): string {
  const [year, m] = month.split("-").map(Number);
  if (!year || !m) return month;
  return `${MONTH_LABELS[m - 1]} ${String(year).slice(2)}`;
}

export function monthLongLabel(month: string): string {
  const [year, m] = month.split("-").map(Number);
  if (!year || !m) return month;
  return `${MONTH_LABELS[m - 1]} ${year}`;
}

export function rangeLabel(months: string[]): string {
  if (!months.length) return "";
  const first = monthLongLabel(months[0]);
  const last = monthLongLabel(months[months.length - 1]);
  return first === last ? first : `${first} – ${last}`;
}

/**
 * Accepts a lot of shapes that show up in billing sheets:
 * "Jul 2026", "July-26", "2026-07", "07/2026", "1 Jul 2026", "Jul'26", ...
 */
export function parseMonth(input: unknown): string | null {
  if (input == null) return null;
  if (input instanceof Date && !Number.isNaN(input.getTime())) {
    return `${input.getUTCFullYear()}-${String(input.getUTCMonth() + 1).padStart(2, "0")}`;
  }
  const raw = String(input).trim();
  if (!raw) return null;

  let match = raw.match(/^(\d{4})[-/.](\d{1,2})/);
  if (match) {
    const m = Number(match[2]);
    if (m >= 1 && m <= 12) return `${match[1]}-${String(m).padStart(2, "0")}`;
  }

  match = raw.match(/^(\d{1,2})[-/.](\d{4})$/);
  if (match) {
    const m = Number(match[1]);
    if (m >= 1 && m <= 12) return `${match[2]}-${String(m).padStart(2, "0")}`;
  }

  const normalized = raw.toLowerCase().replace(/['’.]/g, " ").replace(/\s+/g, " ").trim();
  const names = [
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
  ];
  for (let i = 0; i < names.length; i += 1) {
    const full = names[i];
    const short = full.slice(0, 3);
    if (normalized.startsWith(full) || normalized.startsWith(short)) {
      const yearToken = normalized.match(/(\d{4})|\b(\d{2})\b/);
      let year = yearToken ? Number(yearToken[1] ?? yearToken[2]) : new Date().getFullYear();
      if (year < 100) year += 2000;
      return `${year}-${String(i + 1).padStart(2, "0")}`;
    }
  }

  const parsed = Date.parse(raw);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  }
  return null;
}

const LOOSE_MONTH =
  /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b[\s'’._/-]*((?:19|20)\d{2}|\d{2})?/i;

/**
 * Like `parseMonth`, but also finds a month name anywhere in the string.
 * Handles sheet labels such as "Billing Till 30 November 2026" and
 * "Till 18 July 2026".
 */
export function parseMonthLoose(input: unknown): string | null {
  const direct = parseMonth(input);
  if (direct) return direct;
  const raw = String(input ?? "");
  if (!raw.trim()) return null;
  const match = raw.match(LOOSE_MONTH);
  if (!match) return null;
  const short = match[1].toLowerCase().slice(0, 3);
  const index = MONTH_LABELS.map((label) => label.toLowerCase()).indexOf(short);
  if (index < 0) return null;
  let year = new Date().getFullYear();
  if (match[2]) {
    year = Number(match[2]);
    if (year < 100) year += 2000;
  }
  return `${year}-${String(index + 1).padStart(2, "0")}`;
}
