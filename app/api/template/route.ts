import { NextResponse } from "next/server";
import { recentMonths } from "@/lib/months";
import { toCsv } from "@/lib/sheets/csv";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const months = recentMonths(5);
  const month = months.at(-1) ?? "2026-11";
  const rows = [
    [
      "Clinic Name",
      "Month",
      "Marketing",
      "Utility",
      "Authentication",
      "Service",
      "Billed",
      "Paid",
      "Pending",
      "Account Status",
      "Service Type",
      "Doctor Name",
      "POC",
      "Contact",
      "Email",
      "Feedback",
      "Notes",
    ],
    [
      "Example Clinic",
      month,
      "1200",
      "450",
      "0",
      "0",
      "1520",
      "1520",
      "0",
      "Active",
      "Postpaid",
      "Dr Example",
      "Front desk",
      "98765 43210",
      "clinic@example.com",
      "Happy with delivery",
      "Sample row — replace with real data",
    ],
    [
      "Example Prepaid Clinic",
      month,
      "300",
      "80",
      "0",
      "0",
      "320",
      "320",
      "0",
      "Active",
      "Prepaid",
      "",
      "",
      "",
      "",
      "",
      "Prepaid wallet consumption",
    ],
  ];

  return new NextResponse(toCsv(rows), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="waba-usage-template.csv"',
      "cache-control": "no-store",
    },
  });
}
