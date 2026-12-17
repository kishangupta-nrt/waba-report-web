"use client";

import { useEffect, useRef, useState } from "react";
import { categoryColors } from "@/lib/colors";
import { compactNum, money, num, pct } from "@/lib/format";
import type { ClientAggregate, MonthAggregate, StatusMixEntry } from "@/lib/types";

type RechartsModule = typeof import("recharts");

let rechartsPromise: Promise<RechartsModule> | null = null;
function loadRecharts(): Promise<RechartsModule> {
  rechartsPromise ??= import("recharts");
  return rechartsPromise;
}

function useRecharts(): RechartsModule | null {
  const [lib, setLib] = useState<RechartsModule | null>(null);
  useEffect(() => {
    let active = true;
    void loadRecharts().then((module) => {
      if (active) setLib(module);
    });
    return () => {
      active = false;
    };
  }, []);
  return lib;
}

const MONEY_KEYS = new Set(["billed", "paid", "pending"]);
const PERCENT_KEYS = new Set(["collectionPct"]);

/** Recharts needs the click trigger for tooltips on touch devices. */
function useTouchTooltip() {
  const [touch, setTouch] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(hover: none), (pointer: coarse)");
    const update = () => setTouch(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return touch;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return reduced;
}

function useMeasuredWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = () => setWidth(node.clientWidth);
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function useChartBase() {
  const lib = useRecharts();
  const isTouch = useTouchTooltip();
  const reduced = usePrefersReducedMotion();
  return { lib, isTouch, reduced };
}

function formatValue(dataKey: string | undefined, value: number): string {
  if (dataKey && PERCENT_KEYS.has(dataKey)) return pct(value);
  if (dataKey && MONEY_KEYS.has(dataKey)) return money(value);
  return num(value);
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;

  const rows = payload.filter((entry: any) => entry.value != null);
  const plainRows = rows.filter((entry: any) => !PERCENT_KEYS.has(entry.dataKey));
  const showTotal = plainRows.length > 1;
  const totalIsMoney = plainRows.some((entry: any) => MONEY_KEYS.has(entry.dataKey));
  const total = plainRows.reduce((sum: number, entry: any) => sum + (Number(entry.value) || 0), 0);

  return (
    <div className="min-w-[148px] max-w-[240px] rounded-2xl border border-border/80 bg-popover/95 px-3.5 py-2.5 text-xs shadow-2xl backdrop-blur-xl">
      {label ? (
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          {label}
        </div>
      ) : null}
      <div className="space-y-1.5">
        {rows.map((entry: any) => (
          <div key={entry.dataKey ?? entry.name} className="flex items-center justify-between gap-4">
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
              <span
                className="size-2 shrink-0 rounded-full ring-2 ring-background"
                style={{ backgroundColor: entry.color ?? entry.payload?.fill }}
              />
              <span className="truncate">{entry.name}</span>
            </span>
            <span className="tabular shrink-0 font-medium text-foreground">
              {formatValue(entry.dataKey, Number(entry.value))}
            </span>
          </div>
        ))}
        {showTotal ? (
          <div className="mt-1.5 flex items-center justify-between gap-4 border-t border-border/70 pt-1.5">
            <span className="text-muted-foreground">Total</span>
            <span className="tabular font-semibold text-foreground">
              {totalIsMoney ? money(total) : num(total)}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}

const axisTick = { fontSize: 10.5, fill: "var(--muted-foreground)" } as const;
const axisTickStrong = { fontSize: 11, fill: "var(--foreground)", fontWeight: 500 } as const;

function tooltipInteraction(isTouch: boolean) {
  return {
    content: <ChartTooltip />,
    trigger: isTouch ? ("click" as const) : ("hover" as const),
    cursor: { fill: "var(--muted)", opacity: 0.45 },
  };
}

function CategoryXAxis({ lib }: { lib: RechartsModule }) {
  return (
    <lib.XAxis
      dataKey="label"
      tickLine={false}
      axisLine={false}
      tick={axisTick}
      interval="preserveStartEnd"
      dy={8}
    />
  );
}

function ChartLoading({ className }: { className: string }) {
  return <div className={`${className} animate-pulse rounded-2xl bg-muted/60`} />;
}

export function VolumeTrendChart({ months }: { months: MonthAggregate[] }) {
  const { lib, isTouch, reduced } = useChartBase();
  if (!lib) return <ChartLoading className="h-[250px] w-full sm:h-[300px] xl:h-[320px]" />;
  const { ResponsiveContainer, BarChart, CartesianGrid, YAxis, Tooltip, Bar } = lib;

  return (
    <div className="h-[250px] w-full min-w-0 sm:h-[300px] xl:h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={months}
          margin={{ top: 10, right: 4, left: -8, bottom: 0 }}
          barCategoryGap="28%"
        >
          <defs>
            <linearGradient id="volMarketing" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0.72" />
            </linearGradient>
            <linearGradient id="volUtility" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.72" />
            </linearGradient>
            <linearGradient id="volAuth" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8b5cf6" />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.72" />
            </linearGradient>
            <linearGradient id="volService" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#fbbf24" stopOpacity="0.75" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 6" />
          <CategoryXAxis lib={lib} />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            width={44}
            tickFormatter={(value: number) => compactNum(value)}
          />
          <Tooltip {...tooltipInteraction(isTouch)} />
          <Bar
            dataKey="marketing"
            name="Marketing"
            stackId="volume"
            fill="url(#volMarketing)"
            isAnimationActive={!reduced}
            animationDuration={800}
          />
          <Bar
            dataKey="utility"
            name="Utility"
            stackId="volume"
            fill="url(#volUtility)"
            isAnimationActive={!reduced}
            animationDuration={800}
          />
          <Bar
            dataKey="authentication"
            name="Authentication"
            stackId="volume"
            fill="url(#volAuth)"
            isAnimationActive={!reduced}
            animationDuration={800}
          />
          <Bar
            dataKey="service"
            name="Service"
            stackId="volume"
            fill="url(#volService)"
            radius={[6, 6, 0, 0]}
            isAnimationActive={!reduced}
            animationDuration={800}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RevenueChart({ months }: { months: MonthAggregate[] }) {
  const { lib, isTouch, reduced } = useChartBase();
  if (!lib) return <ChartLoading className="h-[250px] w-full sm:h-[300px] xl:h-[320px]" />;
  const { ResponsiveContainer, ComposedChart, CartesianGrid, YAxis, Tooltip, Bar, Line } = lib;
  return (
    <div className="h-[250px] w-full min-w-0 sm:h-[300px] xl:h-[320px]">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={months}
          margin={{ top: 10, right: 0, left: -6, bottom: 0 }}
          barCategoryGap="32%"
        >
          <defs>
            <linearGradient id="revPaid" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="100%" stopColor="#6ee7b7" stopOpacity="0.72" />
            </linearGradient>
            <linearGradient id="revPending" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#fda4af" stopOpacity="0.72" />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 6" />
          <CategoryXAxis lib={lib} />
          <YAxis
            yAxisId="money"
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            width={48}
            tickFormatter={(value: number) => compactNum(value)}
          />
          <YAxis
            yAxisId="pct"
            orientation="right"
            domain={[0, 100]}
            ticks={[0, 50, 100]}
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            width={36}
            tickFormatter={(value: number) => `${value}%`}
          />
          <Tooltip {...tooltipInteraction(isTouch)} />
          <Bar
            yAxisId="money"
            dataKey="paid"
            name="Collected"
            stackId="revenue"
            fill="url(#revPaid)"
            isAnimationActive={!reduced}
            animationDuration={800}
          />
          <Bar
            yAxisId="money"
            dataKey="pending"
            name="Pending"
            stackId="revenue"
            fill="url(#revPending)"
            radius={[6, 6, 0, 0]}
            isAnimationActive={!reduced}
            animationDuration={800}
          />
          <Line
            yAxisId="pct"
            type="monotone"
            dataKey="collectionPct"
            name="Collection %"
            stroke="#8b5cf6"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: "#8b5cf6", stroke: "var(--card)", strokeWidth: 2 }}
            activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }}
            isAnimationActive={!reduced}
            animationDuration={900}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TopClientsChart({
  clients,
  totalCount,
}: {
  clients: ClientAggregate[];
  totalCount?: number;
}) {
  const { lib, isTouch, reduced } = useChartBase();
  const [wrapRef, width] = useMeasuredWidth<HTMLDivElement>();
  if (!lib) return <ChartLoading className="h-[300px] w-full sm:h-[340px]" />;
  const { ResponsiveContainer, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, Bar } = lib;
  const compact = width > 0 && width < 460;
  const labelLimit = compact ? 14 : 24;
  const shown = clients.slice(0, 8);
  const data = shown.map((client) => ({
    name: client.name.length > labelLimit ? `${client.name.slice(0, labelLimit - 1)}…` : client.name,
    marketing: client.totals.marketing,
    utility: client.totals.utility,
    other: client.totals.authentication + client.totals.service,
    total: client.totals.total,
  }));

  return (
    <div ref={wrapRef} className="w-full min-w-0">
      <div className="h-[300px] w-full min-w-0 sm:h-[340px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 4, right: 10, left: compact ? -16 : 0, bottom: 0 }}
            barCategoryGap="30%"
          >
            <defs>
              <linearGradient id="topMarketing" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#059669" />
                <stop offset="100%" stopColor="#34d399" />
              </linearGradient>
              <linearGradient id="topUtility" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0284c7" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
              <linearGradient id="topOther" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#7c3aed" />
                <stop offset="100%" stopColor="#a78bfa" />
              </linearGradient>
            </defs>
            <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="3 6" />
            <XAxis
              type="number"
              tickLine={false}
              axisLine={false}
              tick={axisTick}
              tickFormatter={(value: number) => compactNum(value)}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={compact ? 96 : 148}
              tickLine={false}
              axisLine={false}
              tick={axisTickStrong}
            />
            <Tooltip {...tooltipInteraction(isTouch)} />
            <Bar
              dataKey="marketing"
              name="Marketing"
              stackId="top"
              fill="url(#topMarketing)"
              isAnimationActive={!reduced}
              animationDuration={800}
            />
            <Bar
              dataKey="utility"
              name="Utility"
              stackId="top"
              fill="url(#topUtility)"
              isAnimationActive={!reduced}
              animationDuration={800}
            />
            <Bar
              dataKey="other"
              name="Auth + service"
              stackId="top"
              fill="url(#topOther)"
              radius={[0, 6, 6, 0]}
              isAnimationActive={!reduced}
              animationDuration={800}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">
        Showing top {shown.length} of {totalCount ?? clients.length} clients in this view.
      </p>
    </div>
  );
}

export function StatusDonut({
  entries,
  total,
  centerLabel,
}: {
  entries: StatusMixEntry[];
  total: number;
  centerLabel: string;
}) {
  const { lib, isTouch, reduced } = useChartBase();
  if (!lib) return <ChartLoading className="mx-auto h-[172px] w-[172px] rounded-full" />;
  const { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } = lib;
  return (
    <div className="flex min-w-0 flex-col items-center gap-4 sm:flex-row xl:flex-col">
      <div className="relative h-[172px] w-[172px] shrink-0">
        <div className="pointer-events-none absolute inset-[16px] rounded-full bg-primary/5 ring-1 ring-border/50" />
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={entries}
              dataKey="count"
              nameKey="label"
              innerRadius={56}
              outerRadius={80}
              paddingAngle={3}
              cornerRadius={6}
              strokeWidth={0}
              isAnimationActive={!reduced}
              animationDuration={800}
            >
              {entries.map((entry) => (
                <Cell key={entry.key} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} trigger={isTouch ? "click" : "hover"} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-[28px] font-semibold leading-none tracking-tight tabular">
            {num(total)}
          </span>
          <span className="mt-1 text-[10.5px] uppercase tracking-[0.12em] text-muted-foreground">
            {centerLabel}
          </span>
        </div>
      </div>
      <div className="w-full min-w-0 space-y-1">
        {entries.map((entry) => {
          const share = (entry.count / Math.max(total, 1)) * 100;
          return (
            <div
              key={entry.key}
              className="group flex items-center justify-between gap-3 rounded-lg px-1.5 py-1.5 text-xs transition-colors hover:bg-muted/50"
            >
              <span className="flex min-w-0 items-center gap-2 text-muted-foreground">
                <span
                  className="size-2 shrink-0 rounded-full ring-2 ring-background"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="truncate font-medium text-foreground/85">{entry.label}</span>
              </span>
              <span className="flex shrink-0 flex-col items-end gap-0.5">
                <span className="flex items-center gap-2">
                  <span className="tabular font-semibold">{num(entry.count)}</span>
                  <span className="w-9 text-right tabular text-[11px] text-muted-foreground">
                    {pct(share, 0)}
                  </span>
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {money(entry.pending)} pending
                </span>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
