"use client";

import { useRef } from "react";
import { Database, Download, FileUp, Loader2, RefreshCw, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SyncSheetCard } from "@/components/sync-sheet-card";
import { DataLocationCard, SyncHelpDetails } from "@/components/sync-help";
import type { Dataset } from "@/lib/types";

const sourceLabels: Record<string, string> = {
  seed: "Sample data (local)",
  "google-sheet": "Google Sheet",
  csv: "CSV import",
};

export interface SyncPanelProps {
  dataset: Dataset;
  syncing: boolean;
  importing: boolean;
  onSync: () => void;
  onImport: (file: File) => void;
  onReset: () => void;
}

export function SyncPanel({
  dataset,
  syncing,
  importing,
  onSync,
  onImport,
  onReset,
}: SyncPanelProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const busy = syncing || importing;
  const syncLabel = syncing ? "Syncing…" : "Sync from Google Sheet";
  const importLabel = importing ? "Importing…" : "Import CSV";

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
          <SyncSheetCard dataset={dataset} />

          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={onSync} disabled={busy} className="w-full sm:w-auto">
              {syncing ? <Loader2 className="animate-spin" /> : <RefreshCw />}
              {syncLabel}
            </Button>
            <Button
              variant="outline"
              onClick={() => fileRef.current?.click()}
              disabled={busy}
            >
              {importing ? <Loader2 className="animate-spin" /> : <FileUp />}
              {importLabel}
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
            <Button variant="ghost" onClick={onReset} disabled={busy}>
              <RotateCcw /> Reset sample data
            </Button>
          </div>

          <SyncHelpDetails />
        </div>

        <DataLocationCard />
      </CardContent>
    </Card>
  );
}
