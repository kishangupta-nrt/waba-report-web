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
