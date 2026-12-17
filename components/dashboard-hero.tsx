"use client";

import {
  AlertCircle,
  ArrowDown,
  CheckCircle2,
  Download,
  ExternalLink,
  Printer,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HeroIllustration } from "@/components/hero-illustration";
import { num } from "@/lib/format";
import { monthLabel, rangeLabel } from "@/lib/months";
import type { DashboardAggregates, Dataset, MonthAggregate } from "@/lib/types";

function HeroBadges({ dataset, sourceLabel }: { dataset: Dataset; sourceLabel: string }) {
  const isSeed = dataset.source === "seed";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge variant="outline" className="border-border/80 bg-card/70 backdrop-blur">
        <Sparkles className="size-3 text-primary" /> Stakeholder report · {rangeLabel(dataset.months)}
      </Badge>
      <Badge variant={isSeed ? "warning" : "success"} className="backdrop-blur">
        {isSeed ? <AlertCircle className="size-3" /> : <CheckCircle2 className="size-3" />}
        {sourceLabel}
      </Badge>
    </div>
  );
}

function HeroActions({
  isStatic,
  reportHref,
  reportDownloadHref,
}: {
  isStatic: boolean;
  reportHref: string;
  reportDownloadHref: string;
}) {
  return (
    <div className="no-print mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
      {isStatic ? (
        <Button size="lg" onClick={() => window.print()} className="w-full sm:w-auto">
          <Printer /> Print / Save PDF
        </Button>
      ) : (
        <>
          <Button size="lg" asChild className="w-full sm:w-auto">
            <a href={reportDownloadHref}>
              <Download /> Export report
            </a>
          </Button>
          <Button variant="outline" size="lg" asChild className="w-full sm:w-auto">
            <a href={reportHref} target="_blank" rel="noreferrer">
              <ExternalLink /> Preview report
            </a>
          </Button>
        </>
      )}
      <a
        href="#charts"
        className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-card/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        Explore insights <ArrowDown className="size-4" />
      </a>
    </div>
  );
}

function SampleDatasetNotice() {
  return (
    <div className="no-print mb-5 flex items-start gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/85 p-3.5 text-xs text-amber-900 shadow-sm sm:mb-7 sm:items-center dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-100">
      <span className="icon-tile size-8 shrink-0 bg-amber-500/15 text-amber-600 dark:text-amber-300">
        <AlertCircle className="size-4" />
      </span>
      <p className="min-w-0 leading-relaxed">
        <span className="font-semibold">Sample dataset loaded.</span> Connect the Google Sheet or
        import a CSV to see live billing numbers.
      </p>
    </div>
  );
}

export function DashboardHero({
  dataset,
  totals,
  lastMonth,
  singleMonth,
  isStatic,
  reportHref,
  reportDownloadHref,
  sourceLabel,
}: {
  dataset: Dataset;
  totals: DashboardAggregates["totals"];
  lastMonth?: MonthAggregate;
  singleMonth: string | null;
  isStatic: boolean;
  reportHref: string;
  reportDownloadHref: string;
  sourceLabel: string;
}) {
  const periodText = singleMonth ? monthLabel(singleMonth) : rangeLabel(dataset.months);
  return (
    <>
      <section
        id="overview"
        aria-labelledby="hero-title"
        className="section-anchor hero-frame enter mb-5 sm:mb-7"
      >
        <div className="relative grid gap-4 p-5 sm:gap-6 sm:p-7 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:gap-2 lg:p-9 xl:p-11">
          <div className="relative z-10 min-w-0">
            <HeroBadges dataset={dataset} sourceLabel={sourceLabel} />

            <h1
              id="hero-title"
              className="mt-4 max-w-3xl font-display text-[28px] font-semibold leading-[1.06] tracking-[-0.035em] text-balance sm:text-4xl lg:text-[42px] xl:text-[50px]"
            >
              WhatsApp messaging &amp;{" "}
              <span className="gradient-text">collections performance</span>
            </h1>
            <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-muted-foreground sm:text-sm">
              Per-clinic message volume, marketing vs utility split, and month-wise paid vs
              pending amounts across {num(totals.clients)} accounts.
            </p>

            <dl className="mt-5 flex flex-wrap gap-2">
              <div className="rounded-xl border border-border/70 bg-card/65 px-3 py-2 shadow-sm backdrop-blur-sm">
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Period
                </dt>
                <dd className="mt-0.5 text-xs font-semibold sm:text-[13px]">{periodText}</dd>
              </div>
              <div className="rounded-xl border border-border/70 bg-card/65 px-3 py-2 shadow-sm backdrop-blur-sm">
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Accounts
                </dt>
                <dd className="mt-0.5 text-xs font-semibold tabular sm:text-[13px]">
                  {num(totals.clients)}
                </dd>
              </div>
              <div className="rounded-xl border border-border/70 bg-card/65 px-3 py-2 shadow-sm backdrop-blur-sm">
                <dt className="text-[9.5px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
                  Last month
                </dt>
                <dd className="mt-0.5 text-xs font-semibold sm:text-[13px]">
                  {lastMonth ? monthLabel(lastMonth.month) : "—"}
                </dd>
              </div>
            </dl>

            <HeroActions
              isStatic={isStatic}
              reportHref={reportHref}
              reportDownloadHref={reportDownloadHref}
            />
          </div>

          <div className="relative mx-auto w-full max-w-[300px] sm:max-w-[380px] lg:max-w-[480px]">
            <HeroIllustration className="h-auto w-full" />
          </div>
        </div>
      </section>

      {dataset.source === "seed" ? <SampleDatasetNotice /> : null}
    </>
  );
}
