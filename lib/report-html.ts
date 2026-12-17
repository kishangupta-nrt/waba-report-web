import { categoryColors } from "./colors";
import { compactNum, dateTime, money, num, pct } from "./format";
import { monthLabel, rangeLabel } from "./months";
import type { ClientAggregate, DashboardAggregates, Dataset, MonthAggregate } from "./types";

export interface ReportOptions {
  /** Include emails, phone numbers and POC names. Defaults to true for internal exports. */
  includeContacts?: boolean;
  /** Shown in the footer. */
  generatedAt?: string;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function truncate(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

function niceMax(value: number): number {
  if (value <= 0) return 1;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const scaled = value / magnitude;
  const step = scaled <= 1 ? 1 : scaled <= 2 ? 2 : scaled <= 5 ? 5 : 10;
  return step * magnitude;
}

function chartGrid(
  width: number,
  pad: { left: number; right: number },
  max: number,
  y: (value: number) => number,
): string {
  return [0, 0.25, 0.5, 0.75, 1]
    .map((ratio) => {
      const value = max * ratio;
      const cy = y(value);
      return `<line x1="${pad.left}" x2="${width - pad.right}" y1="${cy}" y2="${cy}" class="grid"/>
        <text x="${pad.left - 8}" y="${cy + 4}" text-anchor="end" class="axis">${compactNum(value)}</text>`;
    })
    .join("");
}

function chartGeometry(
  width: number,
  height: number,
  pad: { top: number; right: number; bottom: number; left: number },
  max: number,
  monthCount: number,
  barRatio: number,
) {
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const slot = innerW / Math.max(monthCount, 1);
  const barW = Math.min(58, slot * barRatio);
  const y = (value: number) => pad.top + innerH - (value / max) * innerH;
  const grid = chartGrid(width, pad, max, y);
  return { innerH, slot, barW, y, grid };
}

function stackedVolumeChart(months: MonthAggregate[]): string {
  const width = 760;
  const height = 280;
  const pad = { top: 16, right: 12, bottom: 34, left: 52 };
  const max = niceMax(Math.max(...months.map((m) => m.total), 1));
  const { innerH, slot, barW, y, grid } = chartGeometry(
    width,
    height,
    pad,
    max,
    months.length,
    0.52,
  );

  const bars = months
    .map((month, index) => {
      const x = pad.left + slot * index + (slot - barW) / 2;
      let cursor = pad.top + innerH;
      const segments: Array<[number, string]> = [
        [month.marketing, categoryColors.marketing],
        [month.utility, categoryColors.utility],
        [month.authentication, categoryColors.authentication],
        [month.service, categoryColors.service],
      ];
      const rects = segments
        .filter(([value]) => value > 0)
        .map(([value, color]) => {
          const h = (value / max) * innerH;
          cursor -= h;
          return `<rect x="${x}" y="${cursor}" width="${barW}" height="${Math.max(h, 0.5)}" fill="${color}" rx="2"/>`;
        })
        .join("");
      return `${rects}
        <text x="${x + barW / 2}" y="${pad.top + innerH + 18}" text-anchor="middle" class="axis strong">${escapeHtml(month.label)}</text>
        <text x="${x + barW / 2}" y="${y(month.total) - 7}" text-anchor="middle" class="value">${compactNum(month.total)}</text>`;
    })
    .join("");

  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Monthly message volume by category" class="chart">
    ${grid}${bars}
  </svg>`;
}

function revenueChart(months: MonthAggregate[]): string {
  const width = 760;
  const height = 280;
  const pad = { top: 22, right: 44, bottom: 34, left: 58 };
  const max = niceMax(Math.max(...months.map((m) => m.billed), 1));
  const { innerH, slot, barW, y, grid } = chartGeometry(
    width,
    height,
    pad,
    max,
    months.length,
    0.5,
  );
  const yPct = (value: number) => pad.top + innerH - (Math.min(100, Math.max(0, value)) / 100) * innerH;

  const bars = months
    .map((month, index) => {
      const x = pad.left + slot * index + (slot - barW) / 2;
      const paidH = (month.paid / max) * innerH;
      const pendingH = (month.pending / max) * innerH;
      const paidY = pad.top + innerH - paidH;
      const pendingY = paidY - pendingH;
      return `<rect x="${x}" y="${paidY}" width="${barW}" height="${Math.max(paidH, 0.5)}" fill="#10b981" rx="2"/>
        <rect x="${x}" y="${Math.max(pendingY, pad.top)}" width="${barW}" height="${Math.max(pendingH, 0.5)}" fill="#f43f5e" rx="2"/>
        <text x="${x + barW / 2}" y="${pad.top + innerH + 18}" text-anchor="middle" class="axis strong">${escapeHtml(month.label)}</text>
        <text x="${x + barW / 2}" y="${y(month.billed) - 8}" text-anchor="middle" class="value">${money(month.billed)}</text>`;
    })
    .join("");

  const points = months
    .map((month, index) => {
      const cx = pad.left + slot * index + slot / 2;
      return `${cx},${yPct(month.collectionPct)}`;
    })
    .join(" ");

  const dots = months
    .map((month, index) => {
      const cx = pad.left + slot * index + slot / 2;
      return `<circle cx="${cx}" cy="${yPct(month.collectionPct)}" r="3.5" fill="#8b5cf6"/>`;
    })
    .join("");

  const pctTicks = [0, 50, 100]
    .map((value) => {
      const cy = yPct(value);
      return `<text x="${width - pad.right + 8}" y="${cy + 4}" text-anchor="start" class="axis">${value}%</text>`;
    })
    .join("");

  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Billed, collected and pending amounts" class="chart">
    ${grid}${pctTicks}
    ${bars}
    <polyline points="${points}" fill="none" stroke="#8b5cf6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    ${dots}
  </svg>`;
}

function donut(entries: Array<{ label: string; count: number; color: string }>, total: number): string {
  const size = 190;
  const radius = 62;
  const stroke = 22;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const arcs = entries
    .map((entry) => {
      const share = total > 0 ? entry.count / total : 0;
      const length = share * circumference;
      const arc = `<circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none"
        stroke="${entry.color}" stroke-width="${stroke}"
        stroke-dasharray="${Math.max(length - 2, 0)} ${circumference}"
        stroke-dashoffset="${-offset}" transform="rotate(-90 ${size / 2} ${size / 2})"/>`;
      offset += length;
      return arc;
    })
    .join("");

  return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Account status distribution" class="donut">
    <circle cx="${size / 2}" cy="${size / 2}" r="${radius}" fill="none" stroke="#e2e8f0" stroke-width="${stroke}"/>
    ${arcs}
    <text x="${size / 2}" y="${size / 2 - 2}" text-anchor="middle" class="donut-number">${num(total)}</text>
    <text x="${size / 2}" y="${size / 2 + 16}" text-anchor="middle" class="donut-label">accounts</text>
  </svg>`;
}

function clientBar(client: ClientAggregate, max: number): string {
  const share = max > 0 ? (client.totals.total / max) * 100 : 0;
  const marketingShare = client.totals.total > 0 ? (client.totals.marketing / client.totals.total) * 100 : 0;
  const utilityShare = client.totals.total > 0 ? (client.totals.utility / client.totals.total) * 100 : 0;
  return `<div class="rank-row">
    <span class="rank-name" title="${escapeHtml(client.name)}">${escapeHtml(truncate(client.name, 30))}</span>
    <span class="rank-track" style="--share:${share.toFixed(2)}%">
      <span class="rank-fill">
        <span style="width:${marketingShare.toFixed(2)}%;background:${categoryColors.marketing}"></span>
        <span style="width:${utilityShare.toFixed(2)}%;background:${categoryColors.utility}"></span>
        <span style="flex:1;background:${categoryColors.authentication}"></span>
      </span>
    </span>
    <span class="rank-value">${num(client.totals.total)}</span>
  </div>`;
}

function progress(value: number, tone = ""): string {
  const clamped = Math.max(0, Math.min(100, value));
  return `<span class="progress ${tone}"><span style="width:${clamped.toFixed(2)}%"></span></span>`;
}

function statusClass(status: string): string {
  const key = status.toLowerCase();
  if (key.startsWith("active")) return "badge badge-active";
  if (key.startsWith("inactive") || key.startsWith("in active")) return "badge badge-inactive";
  if (/karix|legacy|migrat|no records/.test(key)) return "badge badge-karixlegacy";
  if (/restrict/.test(key)) return "badge badge-restricted";
  if (/payment/.test(key)) return "badge badge-paymentfollowup";
  return "badge badge-unknown";
}

function monthlyTable(months: MonthAggregate[]): string {
  return `<table class="data">
    <thead>
      <tr>
        <th>Month</th>
        <th class="num">Marketing</th>
        <th class="num">Utility</th>
        <th class="num">Auth / service</th>
        <th class="num">Total messages</th>
        <th class="num">Billed</th>
        <th class="num">Collected</th>
        <th class="num">Pending</th>
        <th class="progress-col">Collection</th>
      </tr>
    </thead>
    <tbody>
      ${months
        .map(
          (month) => `<tr>
            <td class="strong">${escapeHtml(month.label)}</td>
            <td class="num">${num(month.marketing)}</td>
            <td class="num">${num(month.utility)}</td>
            <td class="num">${num(month.authentication + month.service)}</td>
            <td class="num strong">${num(month.total)}</td>
            <td class="num">${money(month.billed)}</td>
            <td class="num pos">${money(month.paid)}</td>
            <td class="num ${month.pending > 0 ? "neg" : ""}">${money(month.pending)}</td>
            <td>${progress(month.collectionPct, month.collectionPct >= 92 ? "good" : month.collectionPct >= 80 ? "warn" : "bad")}
              <span class="tiny">${pct(month.collectionPct, 0)}</span></td>
          </tr>`,
        )
        .join("")}
    </tbody>
  </table>`;
}

function clientTable(clients: ClientAggregate[], months: MonthAggregate[]): string {
  return `<table class="data clients">
    <thead>
      <tr>
        <th class="num">#</th>
        <th>Clinic / hospital</th>
        <th>Status</th>
        <th>Plan</th>
        <th class="num">Total msgs</th>
        <th class="num">Marketing</th>
        <th class="num">Utility</th>
        <th class="num">Billed</th>
        <th class="num">Collected</th>
        <th class="num">Pending</th>
      </tr>
    </thead>
    <tbody>
      ${clients
        .map((client, index) => {
          const monthRows = client.months
            .map(
              (month) => `<tr>
                <td>${escapeHtml(monthLabel(month.month))}</td>
                <td class="num">${num(month.marketing)}</td>
                <td class="num">${num(month.utility)}</td>
                <td class="num">${num(month.total)}</td>
                <td class="num">${money(month.billed)}</td>
                <td class="num pos">${money(month.paid)}</td>
                <td class="num ${month.pending > 0 ? "neg" : ""}">${money(month.pending)}</td>
              </tr>`,
            )
            .join("");
          return `<tr class="client-row">
            <td class="num muted">${index + 1}</td>
            <td>
              <details>
                <summary><span class="strong">${escapeHtml(client.name)}</span>
                  <span class="tiny muted">${escapeHtml(monthLabel(months[0]?.month ?? ""))} – ${escapeHtml(monthLabel(months[months.length - 1]?.month ?? ""))}</span>
                </summary>
                <table class="sub data">
                  <thead><tr><th>Month</th><th class="num">Marketing</th><th class="num">Utility</th>
                    <th class="num">Total</th><th class="num">Billed</th><th class="num">Paid</th><th class="num">Pending</th></tr></thead>
                  <tbody>${monthRows}</tbody>
                </table>
              </details>
            </td>
            <td><span class="${statusClass(client.accountStatus)}">${escapeHtml(client.accountStatus)}</span></td>
            <td>${escapeHtml(client.serviceType)}</td>
            <td class="num strong">${num(client.totals.total)}</td>
            <td class="num">${num(client.totals.marketing)}</td>
            <td class="num">${num(client.totals.utility)}</td>
            <td class="num">${money(client.totals.billed)}</td>
            <td class="num pos">${money(client.totals.paid)}</td>
            <td class="num ${client.totals.pending > 0 ? "neg" : ""}">${money(client.totals.pending)}</td>
          </tr>`;
        })
        .join("")}
    </tbody>
  </table>`;
}

function masterTable(clients: ClientAggregate[], includeContacts: boolean, lastMonthLabel: string): string {
  const contactHead = includeContacts
    ? `<th>Doctor</th><th>POC</th><th>Contact</th><th>Email</th>`
    : "";
  const contactCells = (client: ClientAggregate) =>
    includeContacts
      ? `<td>${escapeHtml(client.doctorName ?? "—")}</td>
         <td>${escapeHtml(client.poc ?? "—")}</td>
         <td class="nowrap">${escapeHtml(client.contact ?? "—")}</td>
         <td class="wrap">${escapeHtml(client.email ?? "—")}</td>`
      : "";
  return `<table class="data master">
    <thead>
      <tr>
        <th class="num">#</th>
        <th>Clinic / hospital</th>
        <th>Account status</th>
        <th>Service type</th>
        <th class="num">${escapeHtml(lastMonthLabel)} bill</th>
        <th class="num">Current balance</th>
        ${contactHead}
        <th>Notes / feedback</th>
      </tr>
    </thead>
    <tbody>
      ${clients
        .map(
          (client, index) => `<tr>
            <td class="num muted">${index + 1}</td>
            <td class="strong">${escapeHtml(client.name)}</td>
            <td><span class="${statusClass(client.accountStatus)}">${escapeHtml(client.accountStatus)}</span></td>
            <td>${escapeHtml(client.serviceType)}</td>
            <td class="num">${client.novemberBill == null ? "—" : money(client.novemberBill)}</td>
            <td class="num ${client.currentBalance != null && client.currentBalance > 0 ? "neg" : ""}">${client.currentBalance == null ? "—" : money(client.currentBalance)}</td>
            ${contactCells(client)}
            <td class="wrap muted">${escapeHtml(client.notes || client.feedback || "—")}</td>
          </tr>`,
        )
        .join("")}
    </tbody>
  </table>`;
}

const STYLES = `
  :root {
    --ink: #0f172a;
    --muted: #64748b;
    --line: #e2e8f0;
    --soft: #f8fafc;
    --card: #ffffff;
    --emerald: #059669;
    --emerald-soft: #ecfdf5;
    --rose: #e11d48;
    --rose-soft: #fff1f2;
    --sky: #0284c7;
    --violet: #7c3aed;
  }
  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body {
    margin: 0;
    font-family: ui-sans-serif, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    color: var(--ink);
    background: #f1f5f9;
    line-height: 1.45;
    font-size: 14px;
  }
  .page { max-width: 1180px; margin: 0 auto; padding: 28px 20px 56px; }
  .hero {
    background: linear-gradient(135deg, #064e3b 0%, #065f46 55%, #0f766e 100%);
    color: #ecfdf5; border-radius: 18px; padding: 30px 32px; margin-bottom: 20px;
    box-shadow: 0 18px 40px -24px rgba(6, 78, 59, 0.65);
  }
  .hero-top { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 12px; }
  .brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 700; letter-spacing: 0.02em; }
  .brand-mark {
    display: inline-flex; align-items: center; justify-content: center; width: 34px; height: 34px;
    border-radius: 10px; background: rgba(255,255,255,0.14); font-size: 15px; font-weight: 800;
  }
  .pill {
    display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px;
    font-size: 11px; font-weight: 600; letter-spacing: 0.02em; background: rgba(255,255,255,0.13);
    border: 1px solid rgba(255,255,255,0.18); color: #d1fae5;
  }
  .pill.warn { background: #78350f; border-color: #92400e; color: #fde68a; }
  h1 { font-size: 27px; line-height: 1.2; margin: 6px 0 8px; letter-spacing: -0.02em; max-width: 720px; }
  .hero p { margin: 0; color: #a7f3d0; max-width: 720px; font-size: 13px; }
  .hero-meta { display: flex; flex-wrap: wrap; gap: 22px; margin-top: 18px; padding-top: 16px; border-top: 1px solid rgba(255,255,255,0.16); font-size: 12px; color: #a7f3d0; }
  .hero-meta strong { display: block; color: #fff; font-size: 14px; margin-top: 2px; }
  .kpis { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; margin-bottom: 20px; }
  .kpi { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 14px 16px; box-shadow: 0 1px 2px rgba(15,23,42,0.04); }
  .kpi .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--muted); font-weight: 600; }
  .kpi .value { font-size: 21px; font-weight: 700; letter-spacing: -0.02em; margin-top: 5px; font-variant-numeric: tabular-nums; }
  .kpi .hint { font-size: 11px; color: var(--muted); margin-top: 3px; }
  .kpi.emerald .value { color: var(--emerald); }
  .kpi.rose .value { color: var(--rose); }
  .kpi.sky .value { color: var(--sky); }
  .kpi.violet .value { color: var(--violet); }
  .grid { display: grid; grid-template-columns: 1.7fr 1fr; gap: 16px; margin-bottom: 16px; }
  .card { background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 18px 20px; box-shadow: 0 1px 2px rgba(15,23,42,0.04); min-width: 0; }
  .card h2 { font-size: 14px; margin: 0; letter-spacing: -0.01em; }
  .card .desc { margin: 3px 0 14px; font-size: 11px; color: var(--muted); }
  .legend { display: flex; flex-wrap: wrap; gap: 14px; font-size: 11px; color: var(--muted); margin-bottom: 6px; }
  .legend span { display: inline-flex; align-items: center; gap: 6px; }
  .dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
  .chart { width: 100%; height: auto; display: block; }
  .chart .grid { stroke: #e2e8f0; stroke-dasharray: 3 4; stroke-width: 1; }
  .chart .axis { font-size: 10px; fill: #94a3b8; font-family: inherit; }
  .chart .axis.strong { fill: #334155; font-weight: 600; font-size: 11px; }
  .chart .value { font-size: 9.5px; fill: #475569; font-weight: 600; font-family: inherit; }
  .donut-wrap { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
  .donut { width: 170px; height: 170px; flex: 0 0 auto; }
  .donut-number { font-size: 24px; font-weight: 700; fill: #0f172a; font-family: inherit; }
  .donut-label { font-size: 10px; fill: #64748b; font-family: inherit; }
  .mix { flex: 1; min-width: 150px; display: grid; gap: 7px; }
  .mix-row { display: flex; align-items: center; justify-content: space-between; font-size: 11.5px; color: var(--muted); gap: 8px; }
  .mix-row b { color: var(--ink); font-variant-numeric: tabular-nums; }
  .rank-row { display: grid; grid-template-columns: minmax(120px, 1fr) 1.35fr auto; align-items: center; gap: 10px; font-size: 11.5px; padding: 4px 0; }
  .rank-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: #334155; }
  .rank-track { background: #f1f5f9; border-radius: 5px; height: 8px; overflow: hidden; }
  .rank-fill { display: flex; height: 100%; width: var(--share); overflow: hidden; border-radius: 5px; }
  .rank-value { font-variant-numeric: tabular-nums; font-weight: 600; }
  table.data { width: 100%; border-collapse: collapse; font-size: 12px; }
  table.data th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: var(--muted); padding: 7px 9px; border-bottom: 1px solid var(--line); white-space: nowrap; }
  table.data td { padding: 7px 9px; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
  table.data tbody tr:hover { background: var(--soft); }
  table.data .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
  table.data .strong { font-weight: 600; }
  .pos { color: var(--emerald); }
  .neg { color: var(--rose); }
  .muted { color: var(--muted); }
  .tiny { font-size: 10px; color: var(--muted); margin-left: 6px; }
  .nowrap { white-space: nowrap; }
  .wrap { max-width: 220px; overflow-wrap: anywhere; }
  .progress { display: inline-block; vertical-align: middle; width: 78px; height: 6px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
  .progress > span { display: block; height: 100%; border-radius: 999px; background: var(--violet); }
  .progress.good > span { background: var(--emerald); }
  .progress.warn > span { background: #d97706; }
  .progress.bad > span { background: var(--rose); }
  .progress + .tiny { margin-left: 5px; }
  .badge { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 10px; font-weight: 600; white-space: nowrap; background: #f1f5f9; color: #475569; }
  .badge-active { background: #d1fae5; color: #047857; }
  .badge-inactive { background: #f1f5f9; color: #64748b; }
  .badge-karixlegacy { background: #fef3c7; color: #b45309; }
  .badge-restricted { background: #ffe4e6; color: #be123c; }
  .badge-paymentfollowup { background: #ede9fe; color: #6d28d9; }
  .badge-unknown { background: #f1f5f9; color: #64748b; }
  details summary { cursor: pointer; list-style: none; }
  details summary::-webkit-details-marker { display: none; }
  details summary::before { content: "▸"; color: #94a3b8; margin-right: 6px; font-size: 10px; }
  details[open] summary::before { content: "▾"; }
  table.sub { margin: 8px 0 6px 18px; width: calc(100% - 18px); background: var(--soft); border-radius: 8px; overflow: hidden; }
  table.sub th, table.sub td { padding: 5px 8px; font-size: 11px; }
  .section { margin-top: 22px; }
  .section-title { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
  .section-title h2 { font-size: 15px; margin: 0; }
  .section-title p { margin: 0; font-size: 11px; color: var(--muted); }
  .table-card { padding: 0; overflow: hidden; }
  .table-scroll { overflow-x: auto; padding: 4px 8px 8px; }
  .foot { margin-top: 26px; padding-top: 14px; border-top: 1px solid var(--line); color: var(--muted); font-size: 10.5px; display: flex; flex-wrap: wrap; gap: 8px 20px; justify-content: space-between; }
  @media (max-width: 1000px) {
    .kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .grid { grid-template-columns: 1fr; }
  }
  @media (max-width: 620px) {
    .page { padding: 14px 10px 40px; }
    .hero { padding: 22px 18px; border-radius: 14px; }
    h1 { font-size: 21px; }
    .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .card { padding: 14px 12px; }
    table.data { min-width: 720px; }
    .table-scroll { padding-left: 0; padding-right: 0; }
  }
  @media print {
    body { background: #fff; font-size: 11px; }
    .page { max-width: none; padding: 0; }
    .hero { box-shadow: none; border-radius: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .card, .kpi { box-shadow: none; break-inside: avoid; }
    .grid { grid-template-columns: 1fr 1fr; }
    .kpis { grid-template-columns: repeat(6, 1fr); }
    table.data { min-width: 0; }
    details { open: true; }
    .section { break-before: auto; }
    .table-scroll { overflow: visible; }
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
`;

export function renderReportHtml(
  dataset: Dataset,
  aggregates: DashboardAggregates,
  options: ReportOptions = {},
): string {
  const { totals, months, clients } = aggregates;
  const includeContacts = options.includeContacts ?? true;
  const lastMonth = months[months.length - 1];
  const generated = options.generatedAt ?? dataset.generatedAt;
  const sourceLabel =
    dataset.source === "google-sheet"
      ? "Google Sheets sync"
      : dataset.source === "csv"
        ? "CSV import"
        : "Sample dataset";
  const period = rangeLabel(dataset.months);
  const maxClient = Math.max(...clients.map((client) => client.totals.total), 1);
  const top = [...clients].sort((a, b) => b.totals.total - a.totals.total).slice(0, 10);

  const collectionTone =
    totals.collectionPct >= dataset.settings.collectionTargetPct
      ? "good"
      : totals.collectionPct >= 80
        ? "warn"
        : "bad";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>NRT Doctors · WABA billing report · ${escapeHtml(period)}</title>
<meta name="description" content="WhatsApp Business message volume, marketing vs utility split, and monthly billed, collected and pending amounts for NRT Doctors."/>
<style>${STYLES}</style>
</head>
<body>
<div class="page">

  <header class="hero">
    <div class="hero-top">
      <span class="brand"><span class="brand-mark">N</span> NRT Doctors</span>
      <span class="pill">WABA billing report</span>
      <span class="pill">${escapeHtml(period)}</span>
      <span class="pill${dataset.source === "seed" ? " warn" : ""}">${escapeHtml(sourceLabel)}</span>
    </div>
    <h1>WhatsApp Business messaging &amp; collections performance</h1>
    <p>Per-clinic message volume, marketing vs utility split, and month-wise paid vs pending amounts across ${num(totals.clients)} accounts.</p>
    <div class="hero-meta">
      <span>Reporting period<strong>${escapeHtml(period)}</strong></span>
      <span>Accounts<strong>${num(totals.clients)}</strong></span>
      <span>Total messages<strong>${num(totals.total)}</strong></span>
      <span>Collection<strong>${pct(totals.collectionPct)}</strong></span>
      <span>Generated<strong>${escapeHtml(dateTime(generated))}</strong></span>
    </div>
  </header>

  <section class="kpis" aria-label="Key metrics">
    <div class="kpi emerald"><div class="label">Total message volume</div><div class="value">${num(totals.total)}</div><div class="hint">${num(Math.round(totals.averageMonthlyVolume))} avg / month</div></div>
    <div class="kpi violet"><div class="label">Marketing messages</div><div class="value">${num(totals.marketing)}</div><div class="hint">${pct(totals.total ? (totals.marketing / totals.total) * 100 : 0)} of volume</div></div>
    <div class="kpi sky"><div class="label">Utility messages</div><div class="value">${num(totals.utility)}</div><div class="hint">${pct(totals.total ? (totals.utility / totals.total) * 100 : 0)} of volume</div></div>
    <div class="kpi emerald"><div class="label">Collected</div><div class="value">${money(totals.paid)}</div><div class="hint">${pct(totals.collectionPct)} of ${money(totals.billed)} billed</div></div>
    <div class="kpi rose"><div class="label">Pending</div><div class="value">${money(totals.pending)}</div><div class="hint">${pct(totals.billed ? (totals.pending / totals.billed) * 100 : 0)} of billed outstanding</div></div>
    <div class="kpi"><div class="label">Client accounts</div><div class="value">${num(totals.clients)}</div><div class="hint">${totals.prepaidClients} prepaid · ${totals.postpaidClients} postpaid</div></div>
  </section>

  <section class="grid" aria-label="Message volume and account mix">
    <div class="card">
      <h2>Monthly message volume</h2>
      <p class="desc">Marketing, utility, authentication and service messages</p>
      <div class="legend">
        <span><i class="dot" style="background:${categoryColors.marketing}"></i>Marketing</span>
        <span><i class="dot" style="background:${categoryColors.utility}"></i>Utility</span>
        <span><i class="dot" style="background:${categoryColors.authentication}"></i>Auth</span>
        <span><i class="dot" style="background:${categoryColors.service}"></i>Service</span>
      </div>
      ${stackedVolumeChart(months)}
    </div>
    <div class="card">
      <h2>Account mix</h2>
      <p class="desc">Distribution across the book</p>
      <div class="donut-wrap">
        ${donut(aggregates.statusMix, totals.clients)}
        <div class="mix">
          ${aggregates.statusMix
            .map(
              (entry) => `<div class="mix-row"><span><i class="dot" style="background:${entry.color}"></i> ${escapeHtml(entry.label)}</span><b>${num(entry.count)}</b></div>`,
            )
            .join("")}
          <div class="mix-row" style="border-top:1px solid var(--line);padding-top:7px"><span>Prepaid clients</span><b>${num(totals.prepaidClients)}</b></div>
          <div class="mix-row"><span>Postpaid clients</span><b>${num(totals.postpaidClients)}</b></div>
        </div>
      </div>
    </div>
  </section>

  <section class="grid" aria-label="Revenue and collection">
    <div class="card">
      <h2>Billed vs collected vs pending</h2>
      <p class="desc">Monthly revenue and collection efficiency</p>
      <div class="legend">
        <span><i class="dot" style="background:#10b981"></i>Collected</span>
        <span><i class="dot" style="background:#f43f5e"></i>Pending</span>
        <span><i class="dot" style="background:#8b5cf6"></i>Collection %</span>
      </div>
      ${revenueChart(months)}
    </div>
    <div class="card">
      <h2>Collection progress</h2>
      <p class="desc">Target ${pct(dataset.settings.collectionTargetPct, 0)} collected each month</p>
      ${months
        .map(
          (month) => `<div style="margin-bottom:11px">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px">
              <span class="strong">${escapeHtml(month.label)}</span>
              <span class="muted">${pct(month.collectionPct, 0)} · ${money(month.paid)}</span>
            </div>
            ${progress(month.collectionPct, month.collectionPct >= dataset.settings.collectionTargetPct ? "good" : month.collectionPct >= 80 ? "warn" : "bad")}
          </div>`,
        )
        .join("")}
      ${lastMonth
        ? `<div style="margin-top:14px;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--soft)">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:5px">
              <span class="strong">${escapeHtml(lastMonth.label)} volume vs target</span>
              <span class="muted">${pct(lastMonth.volumeProgressPct, 0)}</span>
            </div>
            ${progress(lastMonth.volumeProgressPct)}
            <div class="hint" style="font-size:10.5px;color:var(--muted);margin-top:4px">${num(lastMonth.total)} of ${num(dataset.settings.monthlyVolumeTarget)} messages</div>
          </div>`
        : ""}
      <div style="margin-top:14px;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--soft)">
        <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:5px">
          <span class="strong">Overall collection</span>
          <span class="muted">${money(totals.paid)} / ${money(totals.billed)}</span>
        </div>
        ${progress(totals.collectionPct, collectionTone)}
      </div>
    </div>
  </section>

  <section class="grid" aria-label="Top clients and monthly breakdown">
    <div class="card">
      <h2>Top clients by volume</h2>
      <p class="desc">Five-month message volume, split by category</p>
      ${top.map((client) => clientBar(client, maxClient)).join("")}
    </div>
    <div class="card">
      <h2>Monthly breakdown</h2>
      <p class="desc">Usage, billing and collection by month</p>
      <div class="table-scroll">${monthlyTable(months)}</div>
    </div>
  </section>

  <section class="section">
    <div class="section-title">
      <h2>Per-client usage</h2>
      <p>Total messages, marketing vs utility split and billing for ${escapeHtml(period)}. Expand a clinic for the monthly breakdown.</p>
    </div>
    <div class="card table-card">
      <div class="table-scroll">${clientTable(clients, months)}</div>
    </div>
  </section>

  <section class="section">
    <div class="section-title">
      <h2>Client master &amp; prepaid / postpaid book</h2>
      <p>Account status, billing model, ${escapeHtml(lastMonth ? monthLabel(lastMonth.month) : "latest")} bill${includeContacts ? ", balance and POC details" : " and balance"}.</p>
    </div>
    <div class="card table-card">
      <div class="table-scroll">${masterTable(clients, includeContacts, lastMonth ? monthLabel(lastMonth.month) : "Latest month")}</div>
    </div>
  </section>

  <footer class="foot">
    <span>NRT Doctors WABA billing report · ${escapeHtml(sourceLabel)} · ${escapeHtml(period)}</span>
    <span>${num(totals.total)} messages · ${money(totals.billed)} billed · ${money(totals.paid)} collected · ${money(totals.pending)} pending</span>
    <span>Rates: marketing ₹0.7846 · utility ₹0.1152 · authentication ₹0.1152 · service ₹0</span>
  </footer>
</div>
</body>
</html>`;
}
