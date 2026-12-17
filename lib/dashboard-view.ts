import { monthLabel } from "@/lib/months";
import type { ClientFilters, Dataset, PaymentFilter } from "@/lib/types";

export type Notice = { tone: "success" | "error"; text: string };

export const EMPTY_FILTERS: ClientFilters = {
  status: "all",
  service: "all",
  search: "",
  month: "all",
  payment: "all",
};

const PAYMENT_VALUES: PaymentFilter[] = ["all", "pending", "paid", "partial"];

const PAYMENT_LABELS: Record<Exclude<PaymentFilter, "all">, string> = {
  pending: "Payment: pending",
  paid: "Payment: fully paid",
  partial: "Payment: partly paid",
};

export function hasActiveFilters(filters: ClientFilters): boolean {
  return Boolean(
    (filters.status && filters.status !== "all") ||
      (filters.service && filters.service !== "all") ||
      (filters.payment && filters.payment !== "all") ||
      (filters.month && filters.month !== "all") ||
      (filters.search ?? "").trim(),
  );
}

export function filtersToParams(filters: ClientFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.status && filters.status !== "all") params.set("status", filters.status);
  if (filters.service && filters.service !== "all") params.set("service", filters.service);
  if (filters.month && filters.month !== "all") params.set("month", filters.month);
  if (filters.payment && filters.payment !== "all") params.set("payment", filters.payment);
  if ((filters.search ?? "").trim()) params.set("q", (filters.search ?? "").trim());
  return params;
}

export function readFiltersFromUrl(): ClientFilters | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.search);
  const payment = params.get("payment") as PaymentFilter | null;
  const next: ClientFilters = {
    status: params.get("status") || "all",
    service: params.get("service") || "all",
    search: params.get("q") || "",
    month: params.get("month") || "all",
    payment: payment && PAYMENT_VALUES.includes(payment) ? payment : "all",
  };
  return hasActiveFilters(next) ? next : null;
}

export function dataSourceLabel(source: Dataset["source"]): string {
  if (source === "seed") return "Sample data";
  if (source === "google-sheet") return "Google Sheet sync";
  return "CSV import";
}

export function buildActiveChips(
  filters: ClientFilters,
): Array<{ key: keyof ClientFilters; label: string }> {
  const chips: Array<{ key: keyof ClientFilters; label: string }> = [];
  if (filters.status && filters.status !== "all") {
    chips.push({ key: "status", label: `Status: ${filters.status}` });
  }
  if (filters.service && filters.service !== "all") {
    chips.push({ key: "service", label: `Plan: ${filters.service}` });
  }
  if (filters.month && filters.month !== "all") {
    chips.push({ key: "month", label: monthLabel(filters.month) });
  }
  if (filters.payment && filters.payment !== "all") {
    chips.push({ key: "payment", label: PAYMENT_LABELS[filters.payment] });
  }
  if ((filters.search ?? "").trim()) {
    chips.push({ key: "search", label: `Search: ${filters.search}` });
  }
  return chips;
}
