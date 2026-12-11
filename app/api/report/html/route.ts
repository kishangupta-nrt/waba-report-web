import { aggregate } from "@/lib/aggregate";
import { getDataset } from "@/lib/data";
import { renderReportHtml } from "@/lib/report-html";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const dataset = getDataset();
  const aggregates = aggregate(dataset, {});
  const html = renderReportHtml(dataset, aggregates, { includeContacts: true });
  const download = new URL(request.url).searchParams.get("download") === "1";
  const period = `${dataset.months[0] ?? ""}_${dataset.months.at(-1) ?? ""}`;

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
