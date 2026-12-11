import { aggregate } from "@/lib/aggregate";
import { getDataset } from "@/lib/data";
import { renderReportHtml } from "@/lib/report-html";
import type { ClientFilters } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const dataset = getDataset();
  const params = new URL(request.url).searchParams;
  const payment = params.get("payment");
  const month = params.get("month");
  const filters: ClientFilters = {
    status: params.get("status") ?? "all",
    service: params.get("service") ?? "all",
    month: month && dataset.months.includes(month) ? month : "all",
    payment:
      payment === "pending" || payment === "partial" || payment === "paid" ? payment : "all",
    search: params.get("q") ?? "",
  };
  const aggregates = aggregate(dataset, filters);
  const html = renderReportHtml(dataset, aggregates, { includeContacts: true });
  const download = params.get("download") === "1";
  const period =
    filters.month && filters.month !== "all"
      ? filters.month
      : `${dataset.months[0] ?? ""}_${dataset.months.at(-1) ?? ""}`;

  return new Response(html, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      ...(download
        ? {
            "content-disposition": `attachment; filename="nrt-waba-report-${period}.html"`,
          }
        : {}),
    },
  });
}
