"use client";

import { useCallback, useEffect, useState } from "react";
import { importCsvFile, resetSampleDataset, syncFromSheet } from "@/lib/dashboard-actions";
import type { Notice } from "@/lib/dashboard-view";
import type { Dataset } from "@/lib/types";

export function useDashboardData(initialDataset: Dataset, isStatic: boolean) {
  const [dataset, setDataset] = useState(initialDataset);
  const [refreshing, setRefreshing] = useState(false);
  const [lastFetched, setLastFetched] = useState(initialDataset.generatedAt);
  const [autoRefresh, setAutoRefresh] = useState(!isStatic);

  const load = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
      const next = (await response.json()) as Dataset;
      setDataset(next);
      setLastFetched(new Date().toISOString());
    } catch (error) {
      if (!silent) throw error;
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!autoRefresh || isStatic) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load(true).catch(() => undefined);
    }, 30000);
    return () => clearInterval(timer);
  }, [autoRefresh, isStatic, load]);

  return { dataset, refreshing, lastFetched, autoRefresh, setAutoRefresh, load };
}

export function useDashboardActions(load: (silent?: boolean) => Promise<void>) {
  const [syncing, setSyncing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 7000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function run(task: () => Promise<string>, fallback: string) {
    try {
      const text = await task();
      setNotice({ tone: "success", text });
      await load(true);
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : fallback,
      });
    }
  }

  async function handleSync() {
    setSyncing(true);
    try {
      await run(syncFromSheet, "Google Sheet sync failed.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleImport(file: File) {
    setImporting(true);
    try {
      await run(() => importCsvFile(file), "CSV import failed.");
    } finally {
      setImporting(false);
    }
  }

  async function handleReset() {
    const confirmed = window.confirm(
      "Replace every local record with the bundled sample dataset? Synced sheet data will be cleared.",
    );
    if (!confirmed) return;
    setSyncing(true);
    try {
      await run(resetSampleDataset, "Reset failed.");
    } finally {
      setSyncing(false);
    }
  }

  async function handleRefresh() {
    try {
      await load();
    } catch (error) {
      setNotice({
        tone: "error",
        text: error instanceof Error ? error.message : "Could not refresh the dashboard.",
      });
    }
  }

  return {
    syncing,
    importing,
    notice,
    setNotice,
    handleSync,
    handleImport,
    handleReset,
    handleRefresh,
  };
}
