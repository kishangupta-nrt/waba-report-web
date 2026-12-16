# KPI Phase 2: Filter-Responsive KPI Totals

## Implementation Guide

### **Objective**
Make KPI cards show filtered totals when filters are applied, instead of always showing overall totals.

### **Current State (Phase 1)**
- KPI cards always show overall totals from `totals` object
- `filterTrigger` state tracks when filters change
- Notice "Current view is filtered" appears below KPI grid
- Reset link clears filters

### **Target State (Phase 2)**
- When NO filters are active: KPI cards show overall totals (unchanged)
- When filters ARE active: KPI cards show filtered totals for the current filter context
- The `filterTrigger` state continues to track filter changes
- The "Current view is filtered" notice still appears

---

### **Step 1: Add Filtered KPI Computation**

**In `live-dashboard.tsx`, add the `filteredKpi` useMemo after the existing `filterTrigger` effect:**

Add this code block after the `filterTrigger` useEffect (around line 215):

```typescript
// Compute filtered KPI totals based on active filters
const filteredKpi = useMemo(() => {
  const { status, service, month, payment } = filters;
  
  // Start with all clients from dataset
  let filteredClients = dataset.clients;
  
  // Apply status filter
  if (status && status !== "all") {
    filteredClients = filteredClients.filter((c) => statusKey(c.accountStatus) === status);
  }
  
  // Apply service filter
  if (service && service !== "all") {
    filteredClients = filteredClients.filter((c) => serviceKey(c.serviceType) === service);
  }
  
  // Apply month filter
  if (month && month !== "all") {
    filteredClients = filteredClients.filter((c) =>
      c.months.some((m) => m.month === month)
    );
  }
  
  // Apply payment filter
  if (payment && payment !== "all") {
    filteredClients = filteredClients.filter((c) => {
      const clientLastMonth = c.months.at(-1);
      return payment === "paid"
        ? clientLastMonth?.paid > 0
        : payment === "pending"
        ? clientLastMonth?.pending > 0
        : payment === "partial"
        ? clientLastMonth?.pending > 0 && clientLastMonth?.paid > 0
        : true;
    });
  }
  
  // Compute totals for filtered clients
  const totals = filteredClients.reduce((acc, client) => ({
    total: acc.total + client.totals.total,
    marketing: acc.marketing + client.totals.marketing,
    utility: acc.utility + client.totals.utility,
    billed: acc.billed + client.totals.billed,
    paid: acc.paid + client.totals.paid,
    pending: acc.pending + client.totals.pending,
    clients: acc.clients + 1,
  }), { total: 0, marketing: 0, utility: 0, billed: 0, paid: 0, pending: 0, clients: 0 });
  
  // Compute overall totals from dataset for comparison
  const overallTotals = {
    total: dataset.clients.reduce((sum, c) => sum + c.totals.total, 0),
    marketing: dataset.clients.reduce((sum, c) => sum + c.totals.marketing, 0),
    utility: dataset.clients.reduce((sum, c) => sum + c.totals.utility, 0),
    paid: dataset.clients.reduce((sum, c) => sum + c.totals.paid, 0),
    pending: dataset.clients.reduce((sum, c) => sum + c.totals.pending, 0),
    clients: dataset.clients.length,
    averageMonthlyVolume:
      dataset.clients.length > 0
        ? dataset.clients.reduce(
            (sum, c) => sum + c.totals.total, 0
          ) / dataset.clients.length
        : 0,
    lastMonthDeltaPct: 0, // Would need last month comparison data
    billed: dataset.clients.reduce((sum, c) => sum + c.totals.billed, 0),
    collectionPct:
      dataset.clients.reduce((sum, c) => sum + c.totals.paid, 0) /
        dataset.clients.reduce((sum, c) => sum + c.totals.billed, 0) * 100,
    activeClients: dataset.clients.filter(
      (c) => statusKey(c.accountStatus) === "Active",
    ).length,
    prepaidClients: dataset.clients.filter(
      (c) => serviceKey(c.serviceType) === "Prepaid",
    ).length,
    postpaidClients: dataset.clients.filter(
      (c) => serviceKey(c.serviceType) === "Postpaid",
    ).length,
  };
  
  return {
    total: totals.total,
    marketing: totals.marketing,
    utility: totals.utility,
    paid: totals.paid,
    pending: totals.pending,
    clients: totals.clients,
    overallTotals: overallTotals,
  };
}, [filters, dataset, filterTrigger]);
```

### **Step 2: Update KPI Section to Use Filtered Values**

**Replace the existing KPI section (around lines 539-597) with code that uses `filteredKpi`:**

```typescript
        // Section: Key metrics
        <section aria-label="Key metrics" className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <motion.div
            variants={cardVariants}
            initial="hidden"
            animate="visible"
            className="flex gap-4"
          >
            <KpiCard
              label="Total message volume"
              value={num(filteredKpi.total)}
              hint={`${num(Math.round(filteredKpi.overallTotals.averageMonthlyVolume))} avg / month`}
              icon={MessageSquare}
              tone="emerald"
              delta={filteredKpi.overallTotals.lastMonthDeltaPct}
              badge={
                filterTrigger > 0 && (
                  <span className="text-xs text-muted-foreground ms-1">
                    · filtered
                  </span>
                )
              }
            />
            <KpiCard
              label="Marketing messages"
              value={num(filteredKpi.marketing)}
              hint={`${pct(filteredKpi.marketing / filteredKpi.total * 100, 1)} of volume`}
              icon={Megaphone}
              tone="violet"
              badge={
                filterTrigger > 0 && (
                  <span className="text-xs text-muted-foreground ms-1">
                    · filtered
                  </span>
                )
              }
            />
            <KpiCard
              label="Utility messages"
              value={num(filteredKpi.utility)}
              hint={`${pct(filteredKpi.utility / filteredKpi.total * 100, 1)} of volume`}
              icon={Zap}
              tone="sky"
              badge={
                filterTrigger > 0 && (
                  <span className="text-xs text-muted-foreground ms-1">
                    · filtered
                  </span>
                )
              }
            />
            <KpiCard
              label="Collected"
              value={money(filteredKpi.paid)}
              hint={`${pct(filteredKpi.paid / filteredKpi.billed * 100, 1)} of ${money(filteredKpi.billed)} billed`}
              icon={Wallet}
              tone="emerald"
              badge={
                filterTrigger > 0 && (
                  <span className="text-xs text-muted-foreground ms-1">
                    · filtered
                  </span>
                )
              }
            />
            <KpiCard
              label="Pending"
              value={money(filteredKpi.pending)}
              hint={`${pct(totals.billed ? (totals.pending / totals.billed) * 100 : 0)} of billed outstanding`}
              icon={AlertCircle}
              tone="rose"
              badge={
                filterTrigger > 0 && (
                  <span className="text-xs text-muted-foreground ms-1">
                    · filtered
                  </span>
                )
              }
            />
            <KpiCard
              label="Client accounts"
              value={num(filteredKpi.clients)}
              hint={`${filteredKpi.overallTotals.activeClients} active · ${filteredKpi.overallTotals.prepaidClients} prepaid · ${filteredKpi.overallTotals.postpaidClients} postpaid`}
              icon={Users}
              tone="slate"
              badge={
                filterTrigger > 0 && (
                  <span className="text-xs text-muted-foreground ms-1">
                    · filtered
                  </span>
                )
              }
            />
          </motion.div>
        </section>
        
        // Filter status notice (already exists from Phase 1)
        {filterTrigger > 0 && (
          <div className="mt-3 p-3 bg-muted/30 rounded-lg text-sm text-muted-foreground">
            <span className="font-medium">Current view is filtered</span>
            <span className="ml-2 cursor-pointer" onClick={() => setFilterTrigger(0)}>
              reset
            </span>
          </div>
        )}
```

### **Step 3: Verify TypeScript Compiles**

Run the type checker to ensure no errors:

```bash
npx tsc --noEmit
```

If errors appear, check the error messages and adjust the `filteredKpi` computation or KPI section accordingly.

### **Step 4: Test the Implementation**

1. **No filters applied**: 
   - KPI cards show overall totals from `totals` object
   - No "filtered" badge appears
   - Notice "Current view is filtered" does not appear

2. **Apply a filter** (e.g., status="Active"):
   - KPI cards should now show totals for only Active clients
   - The "filtered" badge appears on each KPI
   - The notice "Current view is filtered" appears below the KPI grid
   - Clicking "reset" clears filters and hides the notice

3. **Apply multiple filters** (e.g., status + month):
   - KPI cards show totals for the combined filter context
   - All badges and notices work correctly

### **Step 5: Troubleshooting**

**Common issues and fixes:**

| Issue | Fix |
|-------|-----|
| KPI numbers don't change when filters apply | Ensure `filteredKpi` useMemo depends on `[filters, dataset, filterTrigger]` |
| "filtered" badge doesn't appear | Ensure the badge conditional uses `filterTrigger > 0` |
| TypeScript errors | Check that all props types match `KpiCardProps` |
| Performance lag | Ensure `useMemo` is properly memoized and doesn't recompute unnecessarily |

### **Step 5: KpiCard Component Updates (if needed)**

The `KpiCard` component may need minor updates to accept the new props. Check `components/kpi-card.tsx` to ensure it accepts the `badge` prop correctly. The existing KpiCard component should work with the badge prop since it already has a `footer` prop structure.

### **Step 6: Deployment**

After testing:

1. Run `npm run report:static` to build the static site
2. Verify the changes appear on GitHub Pages at `https://kishangupta-nrt.github.io/waba-report-web/`
3. Test on both desktop and mobile views

### **Complete Code Changes Summary**

| File | Changes |
|------|---------|
| `components/live-dashboard.tsx` | Added `filteredKpi` useMemo, updated KPI section to use `filteredKpi.*` values, added badge conditionals |
| `components/kpi-card.tsx` | No changes needed (badge prop already supported) |
| `ui-enhancement-plan.md` | Update roadmap to reflect Phase 2 completion |
| `implementation-progress.md` | Update progress tracking |

### **Rollback Plan**

If issues arise:

1. Revert `live-dashboard.tsx` to the Phase 1 version
2. Run `git checkout components/live-dashboard.tsx`
3. Rebuild: `npm run report:static`
4. Verify the dashboard reverts to Phase 1 behavior

### **Success Criteria**

Phase 2 is complete when:

- [ ] KPI cards show overall totals when NO filters are active
- [ ] KPI cards show filtered totals when filters ARE active
- [ ] The "filtered" badge appears when filters are active
- [ ] The "Current view is filtered" notice appears/disappears correctly
- [ ] The "reset" link clears filters and hides the notice
- [ ] `npx tsc --noEmit` passes with zero errors
- [ ] The dashboard builds successfully via `npm run report:static`

---
*Phase 2 implementation guide saved to `D:\waba-report\kpi-phase2-implementation.md`*