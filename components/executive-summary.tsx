"use client";

import { AlertTriangle, ArrowDownRight, ArrowUpRight, CheckCircle2, Info } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { Insight, InsightTone } from "@/lib/insights";
import { cn } from "@/lib/utils";

const toneStyles: Record<InsightTone, { icon: typeof Info; iconClass: string; border: string }> = {
  good: {
    icon: CheckCircle2,
    iconClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    border: "border-l-emerald-500",
  },
  warn: {
    icon: AlertTriangle,
    iconClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    border: "border-l-amber-500",
  },
  bad: {
    icon: ArrowDownRight,
    iconClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
    border: "border-l-rose-500",
  },
  info: {
    icon: Info,
    iconClass: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
    border: "border-l-sky-500",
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
    <section aria-labelledby="executive-summary-title" className="mb-6">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="executive-summary-title" className="text-lg font-semibold tracking-tight">
            Executive snapshot
          </h2>
          <p className="text-xs text-muted-foreground">
            Auto-generated from the current view · {periodLabel}
          </p>
        </div>
        <span className="text-[11px] text-muted-foreground">
          {insights.length} points for management review
        </span>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {insights.map((insight) => {
          const style = toneStyles[insight.tone];
          const Icon = style.icon;
          return (
            <Card
              key={insight.id}
              className={cn("border-l-[3px] p-4", style.border)}
            >
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-lg",
                    style.iconClass,
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold leading-snug">{insight.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                    {insight.detail}
                  </p>
                </div>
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
