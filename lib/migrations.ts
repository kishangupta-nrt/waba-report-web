/**
 * A few accounts have left WABA for another provider. Their source rows do not
 * carry a usable status, so the report keeps this short curated watchlist and
 * overlays it on every dataset build (local dashboard, public snapshot and HTML
 * export all stay consistent).
 */
export interface MigrationEntry {
  /** Full name as it appears in the billing sheet. */
  name: string;
  /** Extra aliases used for fuzzy matching if the sheet spelling drifts. */
  aliases?: string[];
  status: string;
}

export const MIGRATED_STATUS = "Migrated to another provider";

export const MIGRATED_CLIENTS: MigrationEntry[] = [
  { name: "AASHWI ENT", aliases: ["aashwi ent"], status: MIGRATED_STATUS },
  {
    name: "Disha Medical Services Pvt Ltd/Idrishti eye hospital",
    aliases: ["disha medical"],
    status: MIGRATED_STATUS,
  },
  {
    name: "Health Land And Clinic (Atapa Wellness Pvt Ltd)",
    aliases: ["health land and clinic", "health and land clinic"],
    status: MIGRATED_STATUS,
  },
];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const MIGRATION_INDEX = new Map<string, string>();
for (const entry of MIGRATED_CLIENTS) {
  MIGRATION_INDEX.set(normalize(entry.name), entry.status);
  for (const alias of entry.aliases ?? []) MIGRATION_INDEX.set(normalize(alias), entry.status);
}

/** Returns the curated migration status for a clinic name, if any. */
export function migrationStatusFor(name: string): string | null {
  const key = normalize(name);
  const exact = MIGRATION_INDEX.get(key);
  if (exact) return exact;
  for (const [indexedName, status] of MIGRATION_INDEX.entries()) {
    if (indexedName.length >= 10 && (key.includes(indexedName) || indexedName.includes(key))) {
      return status;
    }
  }
  return null;
}

export function isMigrated(name: string): boolean {
  return migrationStatusFor(name) !== null;
}

/** Applies the curated status without changing any financial fields. */
export function applyMigrationStatuses<T extends { name: string; accountStatus: string }>(
  clients: T[],
): T[] {
  return clients.map((client) => {
    const status = migrationStatusFor(client.name);
    return status ? { ...client, accountStatus: status } : client;
  });
}
