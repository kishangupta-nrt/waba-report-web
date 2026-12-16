"use client";

import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { categoryColors } from "@/lib/colors";
import { compactNum, money, num, pct } from "@/lib/format";
import type { ClientAggregate, MonthAggregate, StatusMixEntry } from "@/lib/types";
import { cn } from "@/lib/utils";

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
    <div className="min-w-[150px] rounded-lg border border-border bg-popover/95 px-3 py-2 text-xs shadow-lg backdrop-blur">
      {label ? <div className="mb-1.5 font-semibold text-foreground">{label}</div> : null}
      <div className="space-y-1">
        {rows.map((entry: any) => (
          <div key={entry.dataKey ?? entry.name} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: entry.color ?? entry.payload?.fill }}
              />
              {entry.name}
            </span>
            <span className="tabular font-medium text-foreground">
              {formatValue(entry.dataKey, Number(entry.value))}
            </span>
          </div>
        ))}
        {showTotal ? (
          <div className="mt-1 flex items-center justify-between gap-4 border-t border-border/70 pt-1">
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

export function ChartLegend({
  items,
  className,
}: {
  items: Array<{ label: string; color: string; value?: string }>;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-4 gap-y-1.5", className)}>
      {items.map((item) => (
        <span key={item.label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="size-2 rounded-full" style={{ backgroundColor: item.color }} />
          {item.label}
          {item.value ? <span className="tabular font-medium text-foreground">{item.value}</span> : null}
        </span>
      ))}
    </div>
  );
}

const axisTick = { fontSize: 11, fill: "var(--muted-foreground)" } as const;

export function VolumeTrendChart({ months }: { months: MonthAggregate[] }) {
  const isTouch = useTouchTooltip();
  return (
    <div className="h-[290px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={months} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="26%">
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} dy={6} />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            width={46}
            tickFormatter={(value: number) => compactNum(value)}
          />
          <Tooltip
            content={<ChartTooltip />}
            trigger={isTouch ? "click" : "hover"}
            cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          />
          <Bar dataKey="marketing" name="Marketing" stackId="volume" fill={categoryColors.marketing} />
          <Bar dataKey="utility" name="Utility" stackId="volume" fill={categoryColors.utility} />
          <Bar
            dataKey="authentication"
            name="Authentication"
            stackId="volume"
            fill={categoryColors.authentication}
          />
          <Bar
            dataKey="service"
            name="Service"
            stackId="volume"
            fill={categoryColors.service}
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function RevenueChart({ months }: { months: MonthAggregate[] }) {
  const isTouch = useTouchTooltip();
  return (
    <div className="h-[290px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={months} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="30%">
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 3" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={axisTick} dy={6} />
          <YAxis
            yAxisId="money"
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            width={52}
            tickFormatter={(value: number) => compactNum(value)}
          />
          <YAxis
            yAxisId="pct"
            orientation="right"
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            width={38}
            tickFormatter={(value: number) => `${value}%`}
          />
          <Tooltip
            content={<ChartTooltip />}
            trigger={isTouch ? "click" : "hover"}
            cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          />
          <Bar
            yAxisId="money"
            dataKey="paid"
            name="Collected"
            stackId="revenue"
            fill="#10b981"
            radius={[0, 0, 0, 0]}
          />
          <Bar
            yAxisId="money"
            dataKey="pending"
            name="Pending"
            stackId="revenue"
            fill="#f43f5e"
            radius={[4, 4, 0, 0]}
          />
          <Line
            yAxisId="pct"
            type="monotone"
            dataKey="collectionPct"
            name="Collection %"
            stroke="#8b5cf6"
            strokeWidth={2}
            dot={{ r: 3, fill: "#8b5cf6", strokeWidth: 0 }}
            activeDot={{ r: 4 }}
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
  const isTouch = useTouchTooltip();
  const shown = clients.slice(0, 8);
  const data = shown.map((client) => ({
    name: client.name.length > 26 ? `${client.name.slice(0, 25)}…` : client.name,
    marketing: client.totals.marketing,
    utility: client.totals.utility,
    other: client.totals.authentication + client.totals.service,
    total: client.totals.total,
  }));

  return (
    <div className="h-[320px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 0 }}>
          <CartesianGrid horizontal={false} stroke="var(--border)" strokeDasharray="3 3" />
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
            width={150}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "var(--foreground)" }}
          />
          <Tooltip
            content={<ChartTooltip />}
            trigger={isTouch ? "click" : "hover"}
            cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          />
          <Bar dataKey="marketing" name="Marketing" stackId="top" fill={categoryColors.marketing} />
          <Bar dataKey="utility" name="Utility" stackId="top" fill={categoryColors.utility} />
          <Bar
            dataKey="other"
            name="Auth + service"
            stackId="top"
            fill={categoryColors.authentication}
            radius={[0, 4, 4, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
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
  const isTouch = useTouchTooltip();
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row xl:flex-col">
      <div className="relative h-[168px] w-[168px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={entries}
              dataKey="count"
              nameKey="label"
              innerRadius={54}
              outerRadius={78}
              paddingAngle={2}
              strokeWidth={0}
            >
              {entries.map((entry) => (
                <Cell key={entry.key} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} trigger={isTouch ? "click" : "hover"} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tracking-tight tabular">{num(total)}</span>
          <span className="text-[11px] text-muted-foreground">{centerLabel}</span>
        </div>
      </div>
      <div className="w-full space-y-2">
        {entries.map((entry) => (
          <div key={entry.key} className="flex items-center justify-between gap-3 text-xs">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className="size-2 rounded-full" style={{ backgroundColor: entry.color }} />
              {entry.label}
            </span>
            <span className="flex flex-col items-end gap-0.5">
              <span className="flex items-center gap-2">
                <span className="tabular font-medium">{num(entry.count)}</span>
                <span className="w-10 text-right text-muted-foreground">
                  {pct((entry.count / Math.max(total, 1)) * 100, 0)}
                </span>
              </span>
              <span className="text-[10px] text-muted-foreground">
                {money(entry.pending)} pending
              </span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Sparkline({ values, color = "#10b981" }: { values: number[]; color?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100;
      const y = 28 - ((value - min) / span) * 24 - 2;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg viewBox="0 0 100 28" className="h-7 w-24" preserveAspectRatio="none" aria-hidden="true">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
