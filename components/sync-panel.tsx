"use client";

import { useRef } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  FileUp,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sheet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { dateTime, num, timeAgo } from "@/lib/format";
import type { Dataset } from "@/lib/types";

const sourceLabels: Record<string, string> = {
  seed: "Sample data (local)",
  "google-sheet": "Google Sheet",
  csv: "CSV import",
};

export function SyncPanel({
  dataset,
  syncing,
  importing,
  onSync,
  onImport,
  onReset,
}: {
  dataset: Dataset;
  syncing: boolean;
  importing: boolean;
  onSync: () => void;
  onImport: (file: File) => void;
  onReset: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const sync = dataset.lastSync;
  const warnings = (sync?.message ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <Card className="no-print mb-6 overflow-hidden">
      <CardHeader className="flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <CardTitle className="flex items-center gap-2">
            <span className="icon-tile size-8 bg-primary/12 text-primary">
              <Database className="size-4" />
            </span>
            Data source &amp; sync
          </CardTitle>
          <CardDescription className="mt-1 sm:pl-10">
            Local SQLite database, refreshed from Google Sheets or a CSV export. The dashboard
            polls this data every 30 seconds.
          </CardDescription>
        </div>
        <Badge variant={dataset.source === "seed" ? "warning" : "success"} className="shrink-0">
          {sourceLabels[dataset.source] ?? dataset.source}
        </Badge>
      </CardHeader>
      <CardContent className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <div className="min-w-0 space-y-4">
          <div className="rounded-2xl border border-border/80 bg-muted/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-medium">
                <span className="icon-tile size-7 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                  <Sheet className="size-3.5" />
                </span>
                NRT Doctors WABA Billing
              </span>
              <a
                href={dataset.sheet.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Open sheet <ExternalLink className="size-3" />
              </a>
            </div>
            <p className="mt-2 break-all text-[11px] text-muted-foreground">
              {dataset.sheet.id} · gid {dataset.sheet.gid}
            </p>

            <div className="mt-3 grid gap-2 rounded-xl border border-border/70 bg-card/60 p-3 text-xs sm:grid-cols-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-muted-foreground">Last sync</span>
                <span className="font-medium" suppressHydrationWarning>
                  {sync?.finishedAt ? `${timeAgo(sync.finishedAt)} · ${dateTime(sync.finishedAt)}` : "never"}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-muted-foreground">Rows</span>
                <span className="font-medium tabular">
                  {sync ? `${num(sync.rowsRead)} read / ${num(sync.rowsApplied)} applied` : "—"}
                </span>
              </div>
            </div>

            {sync ? (
              <div className="mt-3">
                <Badge variant={sync.status === "success" ? "success" : sync.status === "error" ? "destructive" : "secondary"}>
                  {sync.status === "success" ? (
                    <CheckCircle2 className="size-3" />
                  ) : (
                    <AlertCircle className="size-3" />
                  )}
                  {sync.status === "success" ? "Sync succeeded" : sync.status === "error" ? "Sync failed" : "Syncing"}
                </Badge>
                {warnings.length ? (
                  <ul className="mt-2 space-y-1 text-[11px] text-muted-foreground">
                    {warnings.slice(0, 6).map((warning) => (
                      <li key={warning} className="flex gap-1.5">
                        <span className="text-amber-500">•</span>
                        <span className="min-w-0 break-words">{warning}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : (
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                The bundled sample dataset is loaded so every chart renders out of the box.
                Connect the sheet (or import a CSV) to replace it with live numbers.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={onSync} disabled={syncing || importing} className="w-full sm:w-auto">
              {syncing ? <Loader2 className="animate-spin" /> : <RefreshCw />}
              {syncing ? "Syncing…" : "Sync from Google Sheet"}
            </Button>
            <Button
              variant="outline"
              onClick={() => fileRef.current?.click()}
              disabled={syncing || importing}
            >
              {importing ? <Loader2 className="animate-spin" /> : <FileUp />}
              {importing ? "Importing…" : "Import CSV"}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) onImport(file);
                event.target.value = "";
              }}
            />
            <Button variant="ghost" asChild>
              <a href="/api/template" download>
                <Download /> CSV template
              </a>
            </Button>
            <Button variant="ghost" onClick={onReset} disabled={syncing || importing}>
              <RotateCcw /> Reset sample data
            </Button>
          </div>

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
                <strong>Pending</strong>. Tabs without a month column are treated as the client
                master (status, service type, November bill, balance, POC, contact, notes).
              </p>
            </div>
          </details>
        </div>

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
                Export a standalone stakeholder report from the header — charts and tables are
                embedded in one HTML file
              </span>
            </li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
