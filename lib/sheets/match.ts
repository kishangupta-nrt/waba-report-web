export interface MatchableClient {
  id: number;
  name: string;
}

const GENERIC = new Set([
  "the",
  "and",
  "of",
  "dr",
  "clinic",
  "clinics",
  "hospital",
  "hospitals",
  "health",
  "healthcare",
  "care",
  "centre",
  "center",
  "pvt",
  "private",
  "ltd",
  "limited",
  "llp",
  "unit",
]);

function base(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function withoutParentheticals(name: string): string {
  return name.replace(/\([^)]*\)/g, " ");
}

export function compact(name: string): string {
  return base(withoutParentheticals(name))
    .split(" ")
    .filter((token) => token && !GENERIC.has(token))
    .join("");
}

export function variants(name: string): string[] {
  const list = new Set<string>();
  const add = (value: string) => {
    if (value.length >= 4) list.add(value);
  };

  const full = base(name);
  add(full);
  add(full.replace(/ /g, ""));
  if (full.replace(/ /g, "").startsWith("dr")) add(full.replace(/ /g, "").slice(2));

  const stripped = base(withoutParentheticals(name));
  add(stripped);
  add(stripped.replace(/ /g, ""));
  if (stripped.replace(/ /g, "").startsWith("dr")) add(stripped.replace(/ /g, "").slice(2));

  const key = compact(name);
  add(key);
  if (key.startsWith("dr")) add(key.slice(2));
  // Handles like "sushruth93" should still find "Sushruth".
  if (/\d$/.test(key)) add(key.replace(/\d+$/, ""));

  return Array.from(list);
}

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  let current = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i += 1) {
    current[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      current[j] = Math.min(current[j - 1] + 1, previous[j] + 1, previous[j - 1] + cost);
    }
    [previous, current] = [current, previous];
  }
  return previous[b.length];
}

function similarity(a: string, b: string): number {
  const max = Math.max(a.length, b.length);
  if (!max) return 1;
  return 1 - editDistance(a, b) / max;
}

/**
 * Resolves sheet names to existing clients. Names in the billing sheet drift
 * ("Heartmate Intitute", "Ayurphysio" vs "Ayurphysio Clinic", handles in
 * parentheses), so we try normalized variants first and fall back to a tight
 * edit-distance match for longer names.
 */
/**
 * Keys used for fuzzy matching. `compact` drops generic words, which is great
 * for "Ayurphysio Clinic" vs "Ayurphysio" but destroys names made mostly of
 * generic words ("Sukhayu Hospital" -> "sukhayu"). The full name without
 * spaces covers those cases, so keep both.
 */
function fuzzyKeys(name: string): string[] {
  const keys = new Set<string>();
  const compactKey = compact(name);
  const fullKey = base(withoutParentheticals(name)).replace(/ /g, "");
  if (compactKey.length >= 8) keys.add(compactKey);
  if (fullKey.length >= 8) keys.add(fullKey);
  return Array.from(keys);
}

export function createClientMatcher(clients: MatchableClient[]) {
  const exact = new Map<string, number>();
  const fuzzy: Array<{ id: number; keys: string[] }> = [];

  for (const client of clients) {
    for (const variant of variants(client.name)) {
      if (!exact.has(variant)) exact.set(variant, client.id);
    }
    const keys = fuzzyKeys(client.name);
    if (keys.length) fuzzy.push({ id: client.id, keys });
  }

  return function match(name: string): number | null {
    for (const variant of variants(name)) {
      const hit = exact.get(variant);
      if (hit != null) return hit;
    }

    const keys = fuzzyKeys(name);
    if (!keys.length) return null;
    let best: { id: number; score: number } | null = null;
    for (const candidate of fuzzy) {
      let score = 0;
      for (const key of keys) {
        for (const other of candidate.keys) {
          score = Math.max(score, similarity(key, other));
        }
      }
      if (score >= 0.86 && (!best || score > best.score)) {
        best = { id: candidate.id, score };
      }
    }
    return best?.id ?? null;
  };
}
