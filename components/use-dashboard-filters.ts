"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  EMPTY_FILTERS,
  buildActiveChips,
  filtersToParams,
  readFiltersFromUrl,
} from "@/lib/dashboard-view";
import type { ClientFilters } from "@/lib/types";

export function useDashboardFilters() {
  const [filters, setFilters] = useState<ClientFilters>(EMPTY_FILTERS);
  const restoredRef = useRef(false);
  const activeChips = useMemo(() => buildActiveChips(filters), [filters]);

  // Restore a shared filtered view from the URL once, then keep the address
  // bar in sync so stakeholders can copy the current view.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!restoredRef.current) {
      restoredRef.current = true;
      const next = readFiltersFromUrl();
      if (next) {
        setFilters(next);
        return;
      }
    }
    const qs = filtersToParams(filters).toString();
    const url = `${window.location.pathname}${qs ? `?${qs}` : ""}${window.location.hash}`;
    if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== url) {
      window.history.replaceState(null, "", url);
    }
  }, [filters]);

  function clearFilter(key: keyof ClientFilters) {
    setFilters((prev) => ({ ...prev, [key]: key === "search" ? "" : "all" }));
  }

  return { filters, setFilters, activeChips, clearFilter };
}
