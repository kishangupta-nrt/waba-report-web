import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { money, num } from "@/lib/format";
import { rangeLabel } from "@/lib/months";
import { cn } from "@/lib/utils";
import type { Notice } from "@/lib/dashboard-view";
import type { DashboardAggregates, Dataset } from "@/lib/types";

export function DashboardFooter({
  dataset,
  isStatic,
  totals,
}: {
  dataset: Dataset;
  isStatic: boolean;
  totals: Pick<DashboardAggregates["totals"], "total" | "paid">;
}) {
  const sourceText = dataset.source === "seed" ? "sample data" : "synced data";
  const modeText = isStatic ? "static snapshot" : "local SQLite";
  return (
    <footer className="mt-8 flex flex-col gap-3 border-t border-border/70 pt-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-sky-500 text-[10px] font-bold text-white">
          N
        </span>
        <p className="min-w-0 leading-relaxed">
          NRT Doctors WABA billing dashboard · {modeText} · {sourceText} · generated{" "}
          <span suppressHydrationWarning>
            {new Date(dataset.generatedAt).toLocaleString("en-IN")}
          </span>
        </p>
      </div>
      <p className="leading-relaxed tabular">
        {rangeLabel(dataset.months)} · {num(totals.total)} messages · {money(totals.paid)} collected
      </p>
    </footer>
  );
}

export function DashboardToast({
  notice,
  onDismiss,
}: {
  notice: Notice;
  onDismiss: () => void;
}) {
  const success = notice.tone === "success";
  return (
    <div
      role="status"
      className={cn(
        "animate-pop fixed bottom-4 left-4 right-4 z-50 flex max-w-[calc(100vw-2rem)] items-start gap-3 rounded-2xl border p-4 text-sm shadow-2xl backdrop-blur-xl sm:bottom-5 sm:left-auto sm:right-5 sm:w-[min(92vw,380px)]",
        success
          ? "border-emerald-300/70 bg-emerald-50/95 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/90 dark:text-emerald-100"
          : "border-rose-300/70 bg-rose-50/95 text-rose-900 dark:border-rose-900 dark:bg-rose-950/90 dark:text-rose-100",
      )}
    >
      {success ? (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
      ) : (
        <AlertCircle className="mt-0.5 size-4 shrink-0" />
      )}
      <p className="min-w-0 flex-1 leading-relaxed">{notice.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        className="rounded-lg p-1 opacity-60 transition-opacity hover:opacity-100"
        aria-label="Dismiss"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}
