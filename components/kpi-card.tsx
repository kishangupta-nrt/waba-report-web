import type { CSSProperties } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Sparkline } from "@/components/sparkline";
import { cn } from "@/lib/utils";

const tones = {
  emerald: {
    tile: "bg-emerald-500/12 text-emerald-600 dark:bg-emerald-400/12 dark:text-emerald-300",
    spark: "#10b981",
  },
  sky: {
    tile: "bg-sky-500/12 text-sky-600 dark:bg-sky-400/12 dark:text-sky-300",
    spark: "#0ea5e9",
  },
  violet: {
    tile: "bg-violet-500/12 text-violet-600 dark:bg-violet-400/12 dark:text-violet-300",
    spark: "#8b5cf6",
  },
  amber: {
    tile: "bg-amber-500/14 text-amber-600 dark:bg-amber-400/12 dark:text-amber-300",
    spark: "#f59e0b",
  },
  rose: {
    tile: "bg-rose-500/12 text-rose-600 dark:bg-rose-400/12 dark:text-rose-300",
    spark: "#f43f5e",
  },
  slate: {
    tile: "bg-slate-500/12 text-slate-600 dark:bg-slate-400/12 dark:text-slate-200",
    spark: "#64748b",
  },
} as const;

export interface KpiCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: LucideIcon;
  tone?: keyof typeof tones;
  delta?: number;
  /** `inverse` treats a decrease as positive (useful for pending/overdue). */
  deltaTone?: "auto" | "inverse";
  sparkline?: number[];
  footer?: React.ReactNode;
  className?: string;
  delay?: number;
}

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "emerald",
  delta,
  deltaTone = "auto",
  sparkline,
  footer,
  className,
  delay = 0,
}: KpiCardProps) {
  const deltaIsGood = deltaTone === "inverse" ? (delta ?? 0) <= 0 : (delta ?? 0) >= 0;
  const palette = tones[tone];

  return (
    <Card
      className={cn(
        "card-lift kpi-card group enter flex h-full min-h-[146px] flex-col justify-between border-border/70 p-4 sm:p-5",
        `kpi-${tone}`,
        className,
      )}
      style={delay ? ({ "--enter-delay": `${delay}ms` } as CSSProperties) : undefined}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            {label}
          </p>
          <p className="mt-2.5 truncate font-display text-[26px] font-semibold leading-none tracking-[-0.03em] tabular sm:text-[28px]">
            {value}
          </p>
        </div>
        <span
          className={cn(
            "icon-tile size-10 shrink-0 transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-105",
            palette.tile,
          )}
        >
          <Icon className="size-[18px]" strokeWidth={2} />
        </span>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          {typeof delta === "number" ? (
            <span
              className={cn(
                "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular",
                deltaIsGood
                  ? "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/12 dark:text-emerald-300"
                  : "bg-rose-500/12 text-rose-700 dark:bg-rose-400/12 dark:text-rose-300",
              )}
            >
              {delta >= 0 ? (
                <ArrowUpRight className="size-3" />
              ) : (
                <ArrowDownRight className="size-3" />
              )}
              {`${Math.abs(delta).toFixed(1)}%`}
            </span>
          ) : null}
          {hint ? (
            <p className="min-w-0 truncate text-[11.5px] leading-relaxed text-muted-foreground">
              {hint}
            </p>
          ) : null}
        </div>
        {sparkline && sparkline.length > 1 ? (
          <Sparkline
            values={sparkline}
            color={palette.spark}
            className="hidden h-8 w-[72px] shrink-0 opacity-80 transition-opacity duration-300 group-hover:opacity-100 sm:block"
          />
        ) : null}
      </div>

      {footer ? <div className="mt-3">{footer}</div> : null}
      {tone === "emerald" && delta === undefined && label.toLowerCase().includes("total") ? (
        <Sparkles
          className="pointer-events-none absolute bottom-3 right-4 size-4 text-emerald-500/30"
          aria-hidden="true"
        />
      ) : null}
    </Card>
  );
}
