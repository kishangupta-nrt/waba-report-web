"use client";

import { AlertCircle, CheckCircle2, Clock3, Database } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { num, timeAgo } from "@/lib/format";
import type { Dataset } from "@/lib/types";
import { cn } from "@/lib/utils";

function sourceLabel(source: Dataset["source"]): string {
  if (source === "google-sheet") return "Google Sheets sync";
  if (source === "csv") return "CSV import";
  return "Sample dataset";
}

export function DataFreshness({ dataset, generatedAt }: { dataset: Dataset; generatedAt: string }) {
  const sync = dataset.lastSync;
  const ok = sync?.status === "success" && dataset.source !== "seed";
  const hasMessage = Boolean(sync?.message);

  return (
    <div
      className={cn(
        "mb-6 flex flex-col gap-2 rounded-xl border px-4 py-3 text-[11px] sm:flex-row sm:items-center sm:justify-between",
        ok
          ? "border-border bg-muted/25 text-muted-foreground"
          : "border-amber-200 bg-amber-50/70 text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <span className="flex items-center gap-1.5 font-medium text-foreground">
          <Database className="size-3.5" /> {sourceLabel(dataset.source)}
        </span>
        <span className="flex items-center gap-1.5">
          <Clock3 className="size-3.5" /> Generated{" "}
          <span suppressHydrationWarning>{timeAgo(generatedAt)}</span>
        </span>
        {sync ? (
          <span className="flex items-center gap-1.5">
            {ok ? <CheckCircle2 className="size-3.5" /> : <AlertCircle className="size-3.5" />}
            Sync {sync.status} · {num(sync.rowsApplied)} rows applied
          </span>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {hasMessage ? (
          <span className="max-w-xl leading-relaxed">{sync?.message}</span>
        ) : null}
        <Badge variant={ok ? "success" : "warning"} className="shrink-0">
          {ok ? "Verified snapshot" : "Check source"}
        </Badge>
      </div>
    </div>
  );
}
