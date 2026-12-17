import { AlertCircle, CheckCircle2, ExternalLink, Sheet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { dateTime, num, timeAgo } from "@/lib/format";
import type { Dataset } from "@/lib/types";

function SyncStatusBadge({ status }: { status: "running" | "success" | "error" }) {
  const tone = status === "success" ? "success" : status === "error" ? "destructive" : "secondary";
  const label = status === "success" ? "Sync succeeded" : status === "error" ? "Sync failed" : "Syncing";
  return (
    <Badge variant={tone}>
      {status === "success" ? (
        <CheckCircle2 className="size-3" />
      ) : (
        <AlertCircle className="size-3" />
      )}
      {label}
    </Badge>
  );
}

export function SyncSheetCard({ dataset }: { dataset: Dataset }) {
  const sync = dataset.lastSync;
  const warnings = (sync?.message ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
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
          <SyncStatusBadge status={sync.status} />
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
          The bundled sample dataset is loaded so every chart renders out of the box. Connect the
          sheet (or import a CSV) to replace it with live numbers.
        </p>
      )}
    </div>
  );
}
