"use client";

import { AlertTriangle, ArrowDownRight, ArrowUpRight, CheckCircle2, Info, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { Insight, InsightTone } from "@/lib/insights";
import { cn } from "@/lib/utils";

const toneStyles: Record<
  InsightTone,
  { icon: typeof Info; iconClass: string; border: string; glow: string }
> = {
  good: {
    icon: CheckCircle2,
    iconClass: "bg-emerald-500/12 text-emerald-600 dark:bg-emerald-400/12 dark:text-emerald-300",
    border: "before:bg-emerald-500",
    glow: "from-emerald-500/10",
  },
  warn: {
    icon: AlertTriangle,
    iconClass: "bg-amber-500/14 text-amber-600 dark:bg-amber-400/12 dark:text-amber-300",
    border: "before:bg-amber-500",
    glow: "from-amber-500/10",
  },
  bad: {
    icon: ArrowDownRight,
    iconClass: "bg-rose-500/12 text-rose-600 dark:bg-rose-400/12 dark:text-rose-300",
    border: "before:bg-rose-500",
    glow: "from-rose-500/10",
  },
  info: {
    icon: Info,
    iconClass: "bg-sky-500/12 text-sky-600 dark:bg-sky-400/12 dark:text-sky-300",
    border: "before:bg-sky-500",
    glow: "from-sky-500/10",
  },
};

export function ExecutiveSummary({
  insights,
  periodLabel,
}: {
  insights: Insight[];
  periodLabel: string;
}) {
  return (
    <section aria-labelledby="executive-summary-title" className="mb-6 min-w-0 sm:mb-8">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/8 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-primary">
            <Sparkles className="size-3" /> Signals
          </div>
          <h2
            id="executive-summary-title"
            className="font-display text-xl font-semibold tracking-tight sm:text-2xl"
          >
            Executive snapshot
          </h2>
          <p className="mt-1 text-xs text-muted-foreground sm:text-[13px]">
            Auto-generated from the current view · {periodLabel}
          </p>
        </div>
        <span className="rounded-full border border-border/80 bg-card/70 px-3 py-1 text-[11px] font-medium text-muted-foreground">
          {insights.length} points for management review
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {insights.map((insight, index) => {
          const style = toneStyles[insight.tone];
          const Icon = style.icon;
          return (
            <Card
              key={insight.id}
              className={cn(
                "card-lift group relative h-full overflow-hidden p-4 before:absolute before:inset-y-3 before:left-0 before:w-[3px] before:rounded-full",
                style.border,
              )}
            >
              <div
                className={cn(
                  "pointer-events-none absolute inset-0 bg-gradient-to-br to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-100",
                  style.glow,
                )}
                aria-hidden="true"
              />
              <div className="relative flex items-start gap-3">
                <span
                  className={cn(
                    "icon-tile size-9 shrink-0 transition-transform duration-300 group-hover:scale-105",
                    style.iconClass,
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold leading-snug">{insight.title}</p>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                    {insight.detail}
                  </p>
                </div>
                <span className="sr-only">Insight {index + 1}</span>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

export function executiveIconForTone(tone: InsightTone) {
  return tone === "good" ? ArrowUpRight : toneStyles[tone].icon;
}
