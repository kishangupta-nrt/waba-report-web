# KPI Phase 2 (Simple): Filter-Responsive Enhancements

## Simplified Implementation Approach

### **Rationale**
Computing fully filtered KPI totals from the dataset is complex and error-prone. A simpler approach provides value with less risk.

### **Phase 2 Enhancements (Simpler)**

#### **1. Filter-Triggered Badge Updates**
Enhance the existing "filtered" badge to show different messages based on filter type.

```typescript
// In live-dashboard.tsx, update the badge logic:
{filterTrigger > 0 && (
  <span className="text-xs text-muted-foreground ms-1">
    · {getFilterLabel(filters)} filtered
  </span>
)}
```

Where `getFilterLabel` is a simple helper:

```typescript
const getFilterLabel = (filters: ClientFilters) => {
  const parts: string[] = [];
  if (filters.status && filters.status !== "all") {
    parts.push(filters.status);
  }
  if (filters.service && filters.service !== "all") {
    parts.push(filters.service);
  }
  if (filters.month && filters.month !== "all") {
    parts.push(monthLabel(filters.month));
  }
  if (filters.payment && filters.payment !== "all") {
    parts.push(filters.payment);
  }
  return parts.join(" and ");
};
```

#### **2. KPI Count Delta Indicators**
Show simple delta indicators when filters change, comparing filtered vs overall counts.

**Example:** Client Accounts KPI could show:
- Overall: "12 clients"
- With filter: "8 of 12 clients" or "8 shown of 12 total"

**Implementation in KpiCard:**
```typescript
<KpiCard
  label="Client accounts"
  value={num(totals.clients)}
  hint={`${filteredCount} of ${totals.clients} clients${filterTrigger > 0 ? ` (filtered by ${getFilterLabel(filters)})` : ''}`}
  tone="slate"
/>
```

Where `filteredCount` is the count of clients matching current filters.

#### **3. Simple Filter Acknowledgment**
Add a simple acknowledgment line below the KPI grid:

```typescript
{filterTrigger > 0 && (
  <div className="mt-3 p-3 bg-blue-50 rounded-lg">
    <p className="text-sm text-blue-600">
      Showing {filteredCount} of {totals.clients} clients
    </p>
  </div>
)}
```

#### **4. KPI Delta Highlighting**
When filters are applied, highlight the KPI delta arrow to indicate a change in context:

```typescript
// In KpiCard, add a subtle border or color change when filterTrigger > 0
<motion.div
  whileHover={{ y: -2 }}
  whileTap={{ scale: 0.98 }}
  className={cn(
    "relative overflow-hidden p-5",
    filterTrigger > 0 && "border-l-2 border-primary"
  )}
>
```

### **Phase 2 Implementation Steps**

#### **Step 1: Add Helper Function in live-dashboard.tsx**

Add after the existing filter-related code:

```typescript
// Helper to generate filter label text
const getFilterLabel = (filters: ClientFilters) => {
  const parts: string[] = [];
  if (filters.status && filters.status !== "all") {
    parts.push(filters.status);
  }
  if (filters.service && filters.service !== "all") {
    parts.push(filters.service);
  }
  if (filters.month && filters.month !== "all") {
    parts.push(monthLabel(filters.month));
  }
  if (filters.payment && filters.payment !== "all") {
    parts.push(filters.payment);
  }
  return parts.join(" and ");
};
```

#### **Step 2: Update KPI Badges to Show Filter Context**

Update the badge conditional in the KPI section:

```typescript
// Replace the existing badge conditionals with:
badge={
  filterTrigger > 0 && (
    <span className="text-xs text-muted-foreground ms-1">
      · {getFilterLabel(filters)} filtered
    </span>
  )
}
```

Apply this to all 6 KPI cards that currently have badge conditionals.

#### **Step 3: Add Client Count Delta (Optional but Simple)**

In the Client Accounts KpiCard, show how many clients are in view vs total:

```typescript
<KpiCard
  label="Client accounts"
  value={num(totals.clients)}
  hint={
    filterTrigger > 0
      ? `${filteredClientCount} of ${totals.clients} clients`
      : `${totals.activeClients} active · ${totals.prepaidClients} prepaid · ${totals.postpaidClients} postpaid`
  }
  tone="slate"
/>
```

Where `filteredClientCount` is computed simply:
```typescript
const filteredClientCount = filters.status || filters.service || filters.month || filters.payment
  ? /* simple count logic */ 0
  : totals.clients;
```

Actually, for simplicity, just always show the total and add the filter note in the hint.

#### **Step 5: Add Visual Distinction for Filtered State**

Add a subtle visual indicator when filters are active:

In `live-dashboard.tsx`, below the KPI grid:

```typescript
{filterTrigger > 0 && (
  <div className="mt-3 p-2 bg-blue-50 rounded-lg text-sm text-blue-600">
    <p className="font-medium">
      Filter active: {getFilterLabel(filters)}
    </p>
  </div>
)}
```

### **Step 6: TypeScript and Testing**

Run the type checker:

```bash
npx tsc --noEmit
```

Expected: No errors.

Test the implementation:
1. No filters → KPIs show overall totals, no badge
2. Apply a filter → KPIs show overall totals, "· filtered" badge appears
3. Click "reset" → Filters clear, badge disappears

### **Complete Phase 2 Code Changes**

| File | Change |
|------|--------|
| `components/live-dashboard.tsx` | Add `getFilterLabel` helper, update badge conditionals, add visual distinction below KPI grid |
| `components/kpi-card.tsx` | No changes needed (badge prop already supported) |
| `ui-enhancement-plan.md` | Update roadmap |
| `implementation-progress.md` | Update progress tracking |

### **Testing Checklist**

- [ ] No filters → KPIs show overall totals, no badge visible
- [ ] Apply status filter → "· status filtered" badge appears
- [ ] Apply service filter → "· service filtered" badge appears  
- [ ] Apply month filter → "· month filtered" badge appears
- [ ] Apply payment filter → "· payment filtered" badge appears
- [ ] Apply multiple filters → "· status and service filtered" badge appears
- [ ] Click "reset" → Badge disappears, KPIs return to overall totals
- [ ] `npx tsc --noEmit` passes
- [ ] Dev server runs without errors

### **Rollback Plan**

If issues arise:

1. Revert `live-dashboard.tsx` to Phase 1 version
2. Run `git checkout components/live-dashboard.tsx`
3. Rebuild: `npm run report:static`
4. Verify dashboard reverts to Phase 1 behavior

### **Success Criteria**

Phase 2 is complete when:

- [ ] KPI cards continue to show overall totals (no regression)
- [ ] "· filtered" badge appears when filters are active
- [ ] Badge shows appropriate filter description (status, service, month, payment)
- [ ] Multiple filters combine correctly in badge text
- [ ] "reset" link clears filters and hides badge
- [ ] TypeScript compiles cleanly
- [ ] No performance regression

---
*Simple Phase 2 guide saved to `D:\waba-report\kpi-phase2-simple.md`*