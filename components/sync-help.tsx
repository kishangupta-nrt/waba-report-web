import { Database } from "lucide-react";

export function SyncHelpDetails() {
  return (
    <details className="group rounded-2xl border border-border/80 bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
      <summary className="cursor-pointer list-none font-medium text-foreground marker:hidden">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block transition-transform duration-300 group-open:rotate-90">›</span>
          How to connect the live Google Sheet
        </span>
      </summary>
      <div className="mt-3 space-y-2 leading-relaxed">
        <p>
          Add one of these blocks to <code className="rounded bg-muted px-1">.env.local</code> and
          restart the dev server:
        </p>
        <pre className="max-w-full whitespace-pre-wrap break-all rounded-xl bg-card p-3 text-[11px] leading-relaxed text-foreground">
{`# Recommended: save the downloaded JSON key as secrets/service-account.json
# (already gitignored), then share the sheet with its client email (Viewer).
# Or set GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_PRIVATE_KEY in .env.local

# Or: public link / published CSV
GOOGLE_SHEETS_API_KEY=...
# GOOGLE_SHEETS_CSV_URL=https://docs.google.com/spreadsheets/d/e/.../pub?output=csv`}
        </pre>
        <p>
          Expected columns (any tab): <strong>Clinic Name</strong>, <strong>Month</strong>,{" "}
          <strong>Marketing</strong>, <strong>Utility</strong>, <strong>Authentication</strong>,{" "}
          <strong>Service</strong>, <strong>Billed</strong>, <strong>Paid</strong>,{" "}
          <strong>Pending</strong>. Tabs without a month column are treated as the client master
          (status, service type, November bill, balance, POC, contact, notes).
        </p>
      </div>
    </details>
  );
}

export function DataLocationCard() {
  return (
    <div className="rounded-2xl border border-dashed border-border p-4 text-xs leading-relaxed text-muted-foreground">
      <p className="mb-2.5 flex items-center gap-2 font-medium text-foreground">
        <span className="icon-tile size-7 bg-violet-500/12 text-violet-600 dark:text-violet-400">
          <Database className="size-3.5" />
        </span>
        Where the data lives
      </p>
      <ul className="space-y-2">
        <li className="flex gap-2">
          <span className="text-primary">•</span>
          <span>
            SQLite file: <code className="rounded bg-muted px-1">data/waba.db</code>
          </span>
        </li>
        <li className="flex gap-2">
          <span className="text-primary">•</span>
          <span>Tables: clients, usage_monthly, billing_monthly, sync_runs</span>
        </li>
        <li className="flex gap-2">
          <span className="text-primary">•</span>
          <span>Sync upserts by clinic name + month, so manual edits survive</span>
        </li>
        <li className="flex gap-2">
          <span className="text-primary">•</span>
          <span>CSV import accepts the same layout as the sheet</span>
        </li>
        <li className="flex gap-2">
          <span className="text-primary">•</span>
          <span>
            Export a standalone stakeholder report from the header — charts and tables are embedded
            in one HTML file
          </span>
        </li>
      </ul>
    </div>
  );
}
