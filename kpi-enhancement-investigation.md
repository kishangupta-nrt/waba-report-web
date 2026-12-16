# KPI Enhancement Investigation: Filters & Data Visibility

## Investigation Scope

This investigation analyzes the current KPI implementation and identifies opportunities for enhancing filter actions and data visibility for internal management stakeholders.

---

## **1. Current KPI Filter Landscape**

### **Existing Filters in Live Dashboard**

The dashboard already provides these filter options (via the filter bar above KPIs):

| Filter | Type | Location |
|--------|------|----------|
| **Status** | Account status filter | Filter dropdown (sm:w-44) |
| **Service** | Plan type filter | Filter dropdown (sm:w-36) |
| **Month** | Time period filter | Filter dropdown (sm:w-36) |
| **Payment** | Payment state filter | Filter dropdown (sm:w-40) |
| **Search** | Text search | Input field (placeholder: "Search clinic, doctor, POC, email…) |
| **View Mode** | Executive vs Detail | Toggle buttons (executive/detail) |

---

### **KPI Cards - Currently Static**

The 6 KPI cards at the top of the dashboard currently show:

| KPI | Value | Hint/Description |
|-----|-------|------------------|
| **Total message volume** | `num(totals.total)` | `avg/month · volumeVsAveragePct vs avg in latest` |
| **Marketing messages** | `num(totals.marketing)` | `pct of volume · lastMonthMarketingShareDeltaPts pts MoM` |
| **Utility messages** | `num(totals.utility)` | `pct of volume · lastMonthUtilityShareDeltaPts pts MoM` |
| **Collected** | `money(totals.paid)` | `pct of billed · billed amount` |
| **Pending** | `money(totals.pending)` | `pct of billed outstanding` |
| **Client accounts** | `num(totals.clients)` | `active · prepaid · postpaid` |

**Current Limitation:** KPI cards are **not filterable** - they always show totals for the current view. When filters are applied (status, service, month, payment), the KPI cards do NOT update to reflect the filtered dataset.

---

## **2. Enhancement Opportunities: KPI Filters**

### **Priority 1: KPI Filter Responsiveness**

**Problem:** When users apply filters (status, service, month, payment), the KPI cards still show overall totals, not the filtered subset.

**Solution:** Make KPI cards responsive to active filters.

**Implementation:**

```typescript
// In live-dashboard.tsx, compute filtered KPI values
const filteredKPIs = useMemo(() => {
  const { status, service, month, payment } = filters;
  const filteredDataset = applyFilters(dataset, filters);
  return {
    total: filteredDataset.totals.total,
    marketing: filteredDataset.totals.marketing,
    utility: filteredDataset.totals.utility,
    paid: filteredDataset.totals.paid,
    pending: filteredDataset.totals.pending,
    clients: filteredDataset.totals.clients,
  };
}, [filters, dataset]);
```

**Impact:** Users see KPIs that match their filtered view, not just overall totals.

---

### **Priority 2: "vs Filtered" Badge on KPI Cards**

**Enhancement:** Add a small badge on each KPI indicating the current filter context.

**Example Display:**

| KPI | Current | Enhanced |
|-----|---------|----------|
| Total volume | 12,345 | 12,345 **· filtered** |
| Marketing % | 45% | 45% **· 2M view** |
| Collected | ₹5.2M | ₹5.2M **· 85% collection** |

**Implementation:**

```typescript
<KpiCard
  label="Total message volume"
  value={num(filteredKpi.total)}
  hint={${num(Math.round(filteredKpi.averageMonthlyVolume))} avg/month}
  badgeText={filtersActive ? "Filtered view" : undefined}
  ...
/>
```

---

### **Priority 3: Drill-Through from KPI Cards**

**Enhancement:** Allow users to click a KPI card to navigate to the filtered view corresponding to that metric.

**Examples:**

| KPI Click Action | Navigates To |
|-----------------|--------------|
| Total message volume | Client usage table filtered by overall volume |
| Marketing messages | Client table filtered by marketing-heavy clients |
| Collected amount | Revenue chart with payment state filter |
| Pending amount | Attention panel showing top pending clients |
| Client accounts | Client directory with status filter |

**Implementation:**

```typescript
<KpiCard
  label="Total message volume"
  onClick={() => setView("detail")}
  // or use router.push('/dashboard/detail?filter=volume')
/>
```

---

## **3. Data Visibility Enhancements**

### **Priority 4: Real-Time KPI Updates on Filter Change**

**Current Behavior:** KPI cards only update when data is reloaded or page re-renders.

**Enhancement:** Add immediate KPI updates when filter chips change.

**Implementation:**

```typescript
// In the filter section, add KPI recalculation
const [triggers, setTriggers] = useState(0);

// When filters change:
useEffect(() => {
  setTriggers((t) => t + 1); // Force KPI re-render
}, [status, service, month, payment]);
```

**Impact:** KPI cards update instantly without requiring manual refresh.

---

### **Priority 5: KPI-to-Client Drill-Down**

**Enhancement:** Clicking a KPI card reveals the top contributing clients.

**Example:** Click "Collected ₹5.2M" → Show top 5 clients by collected amount, sorted descending.

**Implementation:**

```typescript
<KpiCard
  label="Collected"
  value={money(totals.paid)}
  onClick={() => setShowTopClients(true)}
  badge={
    <span className="text-xs text-muted-foreground">
      {num(top5Clients.length)} top clients
    </span>
  }
/>
{showTopClients && <TopClientsByCollected clients={aggregates.clients} />}
```

---

### **Priority 6: KPI Trend Sparks over Time**

**Enhancement:** Show small trend indicators on KPI cards indicating MoM direction.

**Current:** Only shows delta % with arrow icon.

**Enhanced:** Add small sparkline mini-chart inside or below the KPI value.

**Implementation:**

```typescript
<KpiCard
  label="Total message volume"
  value={num(totals.total)}
  hint={`${num(Math.round(totals.averageMonthlyVolume))} avg/month`}
  footer={
    <Sparkline values={months.map((m) => m.total)} color="#10b981" className="h-4 w-12" />
  }
/>
```

---

### **Priority 6: Collection Efficiency Ratio on Collected KPI**

**Enhancement:** On the "Collected" KPI, show both the amount AND the collection percentage vs target.

**Current:** `money(totals.paid)` with hint `pct of billed billed`

**Enhanced:** Show collection target compliance.

**Implementation:**

```typescript
<KpiCard
  label="Collected"
  value={money(totals.paid)}
  hint={`${pct(totals.collectionPct)} of ${money(totals.billed)} billed · ${pct(totals.collectionPct >= dataset.settings.collectionTargetPct ? '✓ target met' : '⚠ below target')} ${pct(dataset.settings.collectionTargetPct, 0)} target`}
/>
```

---

## **4. Priority Implementation Roadmap**

### **Phase 1 - Quick Wins (2-3 days)**

| Feature | Effort | Impact |
|---------|--------|--------|
| Make KPI cards responsive to active filters | 1 day | High - users see relevant metrics |
| Add "filtered view" badge on KPIs | 0.5 day | Medium - context awareness |
| Add KPI recalculation on filter change | 1 day | High - real-time updates |

---

### **Phase 2 - Medium Term (1 week)**

| Feature | Effort | Impact |
|---------|--------|--------|
| KPI click drill-through to client lists | 2-3 days | High - deeper exploration |
| Add sparkline trends on KPI cards | 1 day | Medium - visual trend tracking |
| Collection efficiency badge on Collected KPI | 0.5 day | Medium - target awareness |

---

### **Phase 3 - Long Term (2+ weeks)**

| Feature | Effort | Impact |
|---------|--------|--------|
| KPI-to-router navigation for detailed views | 3-5 days | Medium - better information architecture |
| Custom KPI selector (user chooses which metrics to show) | 3-5 days | Medium - personalization |
| Compare KPIs across different filter states | 3-5 days | High - what-if analysis |

---

## **5. User Stories & Priority Ranking**

| # | User Story | Priority | Effort |
|---|------------|----------|--------|
| 1 | "When I filter by status, the KPI cards should show numbers for only that status" | P1 | 1 day |
| 2 | "I want to know if the KPI numbers include my current filter or are overall totals" | P1 | 0.5 day |
| 3 | "Clicking a KPI should show me the top contributing clients" | P2 | 2 days |
| 3 | "Show collection target compliance on the Collected KPI" | P2 | 0.5 day |
| 4 | "Add mini-trend charts below each KPI value" | P3 | 1 day |
| 5 | "Allow me to customize which KPIs I want to see" | P3 | 3 days |

---

## **6. Code Changes Required**

### **Files to Modify:**

1. **`components/live-dashboard.tsx`** - Main enhancements:
   - Add filtered KPI computation
   - Add badge/trend elements
   - Add click handlers
   - Connect filters to KPI state

2. **`components/kpi-card.tsx`** - Enhanced KPI component:
   - Accept new props: `onClick`, `badge`, `trend`, `filteredValue`
   - Support conditional rendering of badge/trend

3. **`components/executive-summary.tsx`** - May need updates if KPI changes affect insights

4. **`lib/aggregate.ts`** - May need filtered aggregate computations

---

## **6. Expected Benefits**

| Benefit | Description |
|---------|-------------|
| **Relevance** | KPIs always match user's current filter context |
| **Awareness** | Badges indicate when viewing filtered vs overall data |
| **Efficiency** | No need to mentally recalculate filtered metrics |
| **Exploration** | Click-through to drill-down views increases engagement |
| **Target Tracking** | Collection efficiency badges keep targets top-of-mind |

---

## **6. Quick Implementation Start**

### **Step 1: Add Filter State to KPIs (Today)**

```typescript
// In live-dashboard.tsx, inside the KPI section:
const [filterTrigger, setFilterTrigger] = useState(0);

// After filter state changes:
setFilterTrigger((t) => t + 1); // Forces KPI re-render with new filters

// Compute filtered KPI values:
const filteredKpi = useMemo(() => {
  const { status, service, month, payment } = filters;
  // Apply filters to dataset and compute totals
  return computeFilteredTotals(dataset, { status, service, month, payment });
}, [filters, dataset]);
```

### **Step 2: Add Badge to One KPI (Today)**

```typescript
<KpiCard
  label="Total message volume"
  value={num(filteredKpi.total)}
  badge={<span className="text-xs text-muted-foreground">Filtered</span>}
  onClick={() => console.log('View details')}
/>
```

### **Step 3: Expand to All KPIs (This Week)**

Apply the same pattern to all 6 KPI cards.

---

## **6. Risks & Considerations**

| Risk | Mitigation |
|--------|------------|
| **Performance** | KPI recalculation on every filter change could be heavy | Use `useMemo` and only recompute when relevant filter keys change |
| **Clutter** | Too many badges/trends make KPIs busy | Start with just "filtered" badge, add trends gradually |
| **Confusion** | Users might think KPIs are "wrong" if they change | Clear labeling: "· filtered view" or "· current filter" |
| **Mobile** | Small KPI cards have less room for badges/trends | Design badges to be compact or appear on hover |

---

## **6. Success Metrics**

| Metric | Target |
|--------|--------|
| Time to understand KPI context | < 5 seconds |
| User error rate (misinterpreting filtered vs overall) | < 10% |
| KPI-related drill-down clicks | > 30% of users |
| Filter-KPI consistency (no mismatches) | 100% |

---

## **7. Next Steps**

### **Immediate (This Sprint):**

1. ✅ Make KPI cards responsive to active filters
2. ✅ Add "filtered view" badge on KPI cards
3. ✅ Add KPI recalculation when filters change

### **This Sprint:**

3. ✅ Add click handler to at least one KPI (e.g., Collected → show top clients)
4. ✅ Add collection target badge to Collected KPI

### **Next Sprint:**

5. ✅ Add sparkline trends to 2-3 KPI cards
6. ✅ Add onClick handlers to all KPI cards
7. ✅ User testing with internal stakeholders

---

## **Summary**

The KPI section has **significant room for enhancement** in both filter actions and data visibility. The highest-impact, lowest-effort improvements are:

1. **Make KPIs responsive to filters** (1 day, high impact)
2. **Add "filtered view" badge** (0.5 day, medium impact)
3. **Add collection target badge** (0.5 day, medium impact)
4. **Add KPI click drill-through** (2 days, high impact)

These changes would transform the KPI section from static display to an **interactive, context-aware dashboard** that directly supports stakeholder decision-making.

---
*Investigation document saved to `D:\waba-report\kpi-enhancement-investigation.md`*