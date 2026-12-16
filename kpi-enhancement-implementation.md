# KPI Enhancement Implementation Guide

## Phase 1: Make KPI Cards Filter-Responsive

### **Step 1: Add Filter Trigger State to live-dashboard.tsx**

**File:** `components/live-dashboard.tsx`

**Location:** Around line 48 (after type definitions)

```typescript
// Add state to trigger KPI re-render when filters change
const [filterTrigger, setFilterTrigger] = useState(0);

// After the filter change effects, add:
useEffect(() => {
  setFilterTrigger((t) => t + 1);
}, [status, service, month, payment]);
```

**Full implementation in live-dashboard.tsx:**

```typescript
// After line 56 (PAYMENT_VALUES definition):
const [filterTrigger, setFilterTrigger] = useState(0);

// Add this useEffect after the existing filter useEffects:
useEffect(() => {
  setFilterTrigger((t) => t + 1);
}, [status, service, month, payment]);
```

---

### **Step 2: Compute Filtered KPI Totals**

**In live-dashboard.tsx, inside the Key metrics section:**

```typescript
// Compute filtered KPI values based on active filters
const filteredKpi = useMemo(() => {
  const { status, service, month, payment } = filters;
  
  // Filter clients based on current criteria
  const filteredClients = dataset.clients.filter((client) => {
    const matchesStatus = !status || statusKey(client.accountStatus) === status;
    const matchesService = !service || serviceKey(client.serviceType) === service;
    return matchesStatus && matchesService;
  });
  
  // Compute totals for filtered clients
  const filteredTotals = filteredClients.reduce((acc, client) => {
    return {
      total: acc.total + client.totals.total,
      marketing: acc.marketing + client.totals.marketing,
      utility: acc.utility + client.totals.utility,
      billed: acc.billed + client.totals.billed,
      paid: acc.paid + client.totals.paid,
      pending: acc.pending + client.totals.pending,
      clients: acc.clients + 1,
    };
  }, { total: 0, marketing: 0, utility: 0, billed: 0, paid: 0, pending: 0, clients: 0 });
  
  return {
    total: filteredTotals.total,
    marketing: filteredTotals.marketing,
    utility: filteredTotals.utility,
    paid: filteredTotals.paid,
    pending: filteredTotals.pending,
    clients: filteredTotals.clients,
    // Keep overall totals for comparison
    overallTotals: {
      total: totals.total,
      marketing: totals.marketing,
      utility: totals.utility,
      paid: totals.paid,
      pending: totals.pending,
      clients: totals.clients,
    },
  };
}, [filters, dataset, filterTrigger]);
```

---

### **Step 3: Update KPI Cards to Use Filtered Values**

**In the KPI section of live-dashboard.tsx, replace the static KPI values with filtered values:**

```typescript
// Replace the existing KPI section (lines 539-583) with:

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
            />
            <KpiCard
              label="Marketing messages"
              value={num(filteredKpi.marketing)}
              hint={`${pct(filteredKpi.marketing / filteredKpi.total * 100, 1)} of volume`}
              icon={Megaphone}
              tone="violet"
            />
            <KpiCard
              label="Utility messages"
              value={num(filteredKpi.utility)}
              hint={`${pct(filteredKpi.utility / filteredKpi.total * 100, 1)} of volume`}
              icon={Zap}
              tone="sky"
            />
            <KpiCard
              label="Collected"
              value={money(filteredKpi.paid)}
              hint={`${pct(filteredKpi.paid / filteredKpi.billed * 100, 1)} of ${money(filteredKpi.billed)} billed`}
              icon={Wallet}
              tone="emerald"
            />
            <KpiCard
              label="Pending"
              value={money(filteredKpi.pending)}
              hint={`${pct(filteredKpi.billed ? (filteredKpi.pending / filteredKpi.billed) * 100 : 0)} of billed outstanding`}
              icon={AlertCircle}
              tone="rose"
            />
            <KpiCard
              label="Client accounts"
              value={num(filteredKpi.clients)}
              hint={`${filteredKpi.overallTotals.activeClients} active · ${filteredKpi.overallTotals.prepaidClients} prepaid · ${filteredKpi.overallTotals.postpaidClients} postpaid`}
              icon={Users}
              tone="slate"
            />
          </motion.div>
        </section>
```

---

### **Step 3: Add "Filtered View" Badge**

**Enhancement:** Add a small badge on KPI cards when filters are active.

**In live-dashboard.tsx, add badge to KPI cards:**

```typescript
// Add this inside the KpiCard components, after the hint prop:
badge={
  filterTrigger > 0 && (
    <span className="text-xs text-muted-foreground ms-1">
      · filtered
    </span>
  )
}
```

**Full KpiCard example with badge:**

```typescript
<KpiCard
  label="Total message volume"
  value={num(filteredKpi.total)}
  hint={`${num(Math.round(filteredKpi.overallTotals.averageMonthlyVolume))} avg / month`}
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
```

---

### **Step 4: Add Collection Target Badge to Collected KPI**

**Enhancement:** Show target compliance on the Collected KPI.

**In live-dashboard.tsx, modify the Collected KpiCard:**

```typescript
<KpiCard
  label="Collected"
  value={money(filteredKpi.paid)}
  hint={
    <>
      {pct(filteredKpi.paid / filteredKpi.billed * 100, 1)} of ${money(filteredKpi.billed)} billed
      {filteredKpi.paid / filteredKpi.billed >= dataset.settings.collectionTargetPct / 100 ? ' ✓ target met' : ' ⚠ below target'}
      {` · ${pct(dataset.settings.collectionTargetPct, 0)} target`}
    </>
  }
  tone="emerald"
/>
```

**Or more cleanly, add a badge:**

```typescript
<KpiCard
  label="Collected"
  value={money(filteredKpi.paid)}
  hint={`${pct(filteredKpi.paid / filteredKpi.billed * 100, 1)} of ${money(filteredKpi.billed)} billed`}
  badge={
    filteredKpi.paid / filteredKpi.billed >= dataset.settings.collectionTargetPct / 100 ? (
      <span className="text-xs text-emerald-600">✓ target</span>
    ) : (
      <span className="text-xs text-rose-600">⚠ below</span>
    )
  }
/>
```

---

### **Step 5: Add onClick Handler to Collected KPI (Drill-Through)**

**Enhancement:** Clicking "Collected" shows top contributing clients.

**In live-dashboard.tsx, add state and handler:**

```typescript
// Add state at the top of the component:
const [showTopClients, setShowTopClients] = useState(false);

// Add handler function:
const handleViewTopClients = () => {
  setShowTopClients(true);
};
```

**Add onClick to Collected KpiCard:**

```typescript
<KpiCard
  label="Collected"
  value={money(filteredKpi.paid)}
  onClick={handleViewTopClients}
  tone="emerald"
/>
```

**Add the client list display (below the KPI section):**

```typescript
{showTopClients && (
  <div className="mt-4 p-4 bg-card rounded-lg">
    <h3 className="font-semibold mb-2">Top Clients by Collected</h3>
    <Table className="min-w-[600px]">
      <TableHeader>
        <TableRow>
          <TableHead>Client</TableHead>
          <TableHead className="text-right">Collected</TableHead>
          <TableHead className="text-right">Pending</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {aggregates.clients
          .sort((a, b) => b.totals.paid - a.totals.paid)
          .slice(0, 5)
          .map((client) => (
            <TableRow key={client.id}>
              <TableCell>{client.name}</TableCell>
              <TableCell className="text-right">{money(client.totals.paid)}</TableCell>
              <TableCell className="text-right">{money(client.totals.pending)}</TableCell>
            </TableRow>
          ))}
      </TableBody>
    </Table>
  </div>
)}
```

---

## **Phase 2: Add Hover Trends to KPI Cards**

### **Step 1: Add Mini Sparklines to KPI Cards**

**In live-dashboard.tsx, add sparkline to each KPI:**

```typescript
// Add import at top if not present:
import { Sparkline } from "@/components/charts";

// Add to KPI cards:
// Inside the KPI section, add after the hint prop:

// For Total message volume KPI:
<Sparkline
  values={months.map((m) => m.total)}
  color="#10b981"
  className="h-3 w-12"
/>

// For Collected KPI:
<Sparkline
  values={months.map((m) => m.paid)}
  color="#10b981"
  className="h-3 w-12"
/>
```

**Or add a trends container below the KPI grid:**

```typescript
// Below the KPI section (after line 583):
<div className="mt-4 grid grid-cols-3 gap-4 text-xs text-muted-foreground">
  <div>
    <div className="font-medium">Total Volume Trend</div>
    <Sparkline values={months.map((m) => m.total)} color="#10b981" className="h-4 w-16" />
  </div>
  <div>
    <div className="font-medium">Collection Trend</div>
    <Sparkline values={months.map((m) => m.paid)} color="#10b981" className="h-4 w-16" />
  </div>
  <div>
    <div className="font-medium">Client Count Trend</div>
    <Sparkline values={months.map((m) => clientAggregates.length)} color="#10b981" className="h-4 w-16" />
  </div>
</div>
```

---

### **Step 2: Add Hover Effects to KPI Cards**

**In kpi-card.tsx, add hover lift effect:**

```typescript
// In the KpiCard component, wrap the root div in motion.div:
import { motion } from "framer-motion";

// Replace:
<Card className="relative overflow-hidden p-5">
// With:
<motion.div
  whileHover={{ y: -2 }}
  whileTap={{ scale: 0.98 }}
  className="relative overflow-hidden p-5">
```

**Or add a border-on-focus effect:**

```css
/* In globals.css or tailwind config */
.kpi-card:hover {
  border-color: #10b981;
  transition: border-color 0.2s ease;
}
```

---

### **Step 3: Add Badge Count on Client Accounts KPI**

**Enhancement:** Show how many clients are in the current view vs total.

```typescript
// In live-dashboard.tsx, add to Client Accounts KpiCard:
<KpiCard
  label="Client accounts"
  value={num(filteredKpi.clients)}
  hint={`${filteredKpi.overallTotals.activeClients} active · ${filteredKpi.overallTotals.prepaidClients} prepaid · ${filteredKpi.overallTotals.postpaidClients} postpaid · ${filteredKpi.overallTotals.clients - filteredKpi.clients} outside current filter`}
  tone="slate"
/>
```

---

## **Phase 3: Add KPI Filter Badge Component**

### **Step 1: Create a FilterBadge Component**

**Create new file:** `components/filter-badge.tsx`

```typescript
import { motion } from "framer-motion";
import { X } from "lucide-react";

export function FilterBadge({ hasFilters }: { hasFilters: boolean }) {
  return (
    <motion.span
      whileHover={{ y: -2 }}
      whilePress={{ scale: 0.95 }}
      className="text-xs text-muted-foreground ms-1 capitalize"
      onClick={() => setFilters(EMPTY_FILTERS)}
    >
      {hasFilters ? (
        <>
          Filtered
          <X className="text-[1px] ml-1 opacity-60 hover:opacity-100" />
        </>
      ) : (
        "All"
      )}
    </motion.span>
  );
}
```

**Use in live-dashboard.tsx:**

```typescript
import { FilterBadge } from "@/components/filter-badge";

// In the KPI section:
<FilterBadge hasFilters={filterTrigger > 0} />
```

---

## **7. Complete Phase 1 Code Changes Summary**

### **live-dashboard.tsx Changes:**

1. **Add state:**
   ```typescript
   const [filterTrigger, setFilterTrigger] = useState(0);
   const [showTopClients, setShowTopClients] = useState(false);
   ```

2. **Add filter trigger effect:**
   ```typescript
   useEffect(() => {
     setFilterTrigger((t) => t + 1);
   }, [status, service, month, payment]);
   ```

3. **Compute filtered KPIs:**
   ```typescript
   const filteredKpi = useMemo(() => { ... }, [filters, dataset, filterTrigger]);
   ```

4. **Update KPI section with filtered values and badges:**
   - Replace static values with `filteredKpi.*`
   - Add badge to KPI cards when `filterTrigger > 0`
   - Add onClick to Collected KPI
   - Add collection target badge

5. **Add sparklines or trend displays** (optional, Phase 2)

### **kpi-card.tsx Changes:**

1. **Accept new props:**
   ```typescript
   interface KpiCardProps {
     // existing props...
     badge?: React.ReactNode;
     onClick?: () => void;
     trendValues?: number[];
   }
   ```

2. **Render badge:**
   ```typescript
   {props.badge && (
     <span className="text-xs opacity-80 ms-1">{props.badge}</span>
   )}
   ```

3. **Add onClick handler:**
   ```typescript
   <Card
     className="relative overflow-hidden p-5 cursor-pointer"
     onClick={props.onClick}
   >
   ```

### **kpi-card.tsx Render Update:**

```typescript
return (
  <motion.div
    whileHover={{ y: -2 }}
    whileTap={{ scale: 0.98 }}
    className="relative overflow-hidden p-5"
  >
    {/* existing KPI content */}
    {props.badge && (
      <span className="absolute top-2 left-2 text-xs opacity-80">{props.badge}</span>
    )}
  </motion.div>
);
```

---

## **8. Testing Checklist**

### **Phase 1 Testing Checklist:**

- [ ] KPI cards show overall totals when no filters are active
- [ ] KPI cards show filtered totals when status/service/month/payment filters are applied
- [ ] "filtered" badge appears when filterTrigger > 0
- [ ] KPI numbers update instantly when filters change (no page refresh needed)
- [ ] Collected KPI shows collection target compliance badge
- [ ] Clicking Collected KPI opens top clients list
- [ ] No TypeScript errors (`tsc --noEmit`)
- [ ] Mobile view still works correctly
- [ ] Performance is acceptable (no significant lag on filter change)

### **Phase 2 Testing Checklist:**

- [ ] Sparkline trends render correctly
- [ ] Hover effects on KPI cards work smoothly
- [ ] Click handlers navigate to correct views
- [ ] Mobile touch events work for onClick
- [ ] Accessibility (a11y) - keyboard focus, aria labels

---

## **9. Performance Considerations**

### **Optimization Tips:**

1. **Memoize filtered calculations:**
   ```typescript
   const filteredKpi = useMemo(() => computeFilteredKPI(filters, dataset), [filters, dataset]);
   ```

2. **Debounce filter changes** (if needed):
   ```typescript
   const debouncedFilters = useDebounce(filters, 300);
   ```

3. **Only recompute relevant KPIs:**
   ```typescript
   // Only recompute when relevant filters change
   useEffect(() => {
     if (statusChanged || monthChanged) {
       setFilterTrigger((t) => t + 1);
     }
   }, [status, month]);
   ```

4. **Use virtualization for client lists:**
   ```typescript
   // If showing top 50+ clients, use react-virtual
   ```

---

## **9. Accessibility Considerations**

### **a11y Checks:**

1. **Keyboard focus** on KPI cards:
   ```typescript
   <motion.div
     whileHover={{ y: -2 }}
     whileTap={{ scale: 0.98 }}
     className="relative overflow-hidden p-5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
     onClick={handleClick}
   >
   ```

2. **Screen reader labels:**
   ```typescript
   <KpiCard
     label="Total message volume"
     aria-label="Total message volume, {num(totals.total)} messages"
   />
   ```

3. **Badge announcement:**
   ```typescript
   <span className="text-xs text-muted-foreground ms-1 aria-live="polite">
     · filtered
   </span>
   ```

---

## **10. Rollout Plan**

### **Week 1: Phase 1 Base**
- [ ] Add filterTrigger state
- [ ] Compute filtered KPI totals
- [ ] Update KPI values to use filtered data
- [ ] Add "filtered" badge
- [ ] Add collection target badge to Collected KPI
- [ ] Test all TypeScript compiles

### **Week 2: Phase 2 Enhancements**
- [ ] Add onClick to Collected KPI
- [ ] Add top clients modal/list
- [ ] Add sparkline trends
- [ ] Add hover effects
- [ ] User testing with internal stakeholders

### **Week 3: Phase 3 Polish**
- [ ] Add sparklines to all KPI cards
- [ ] Add customizable KPI selector
- [ ] Add compare across filter states
- [ ] Final user acceptance testing
- [ ] Deploy to production

---

## **11. Risk Mitigation**

| Risk | Mitigation |
|------|------------|
| KPI numbers look "wrong" after filter change | Show both filtered and overall totals initially, then transition to filtered only |
| Performance lag on filter change | Use `useMemo` and only recompute when relevant filters change |
| Mobile view breaks | Test on mobile devices, use responsive badge sizes |
| Users confused by filtered vs overall | Clear labeling: "· filtered view" text |
| Too many badges make KPIs busy | Start with just one badge (filtered/compliance), add others gradually |

---

## **11. Success Metrics**

| Metric | Target |
|--------|--------|
| Time to understand if KPIs are filtered | < 3 seconds |
| User confusion rate about filtered vs overall | < 10% |
| Filter change → KPI update time | < 100ms |
| Click-through rate on KPI drill-through | > 25% |
| Mobile usability score | > 90/100 |

---

## **12. Files Modified Summary**

| File | Changes |
|------|---------|
| `components/live-dashboard.tsx` | Main changes: filterTrigger, filteredKpi computation, badge, onClick, trends |
| `components/kpi-card.tsx` | Accept new props: badge, onClick, trendValues; render them |
| `components/filter-badge.tsx` *(new)* | Small component showing filter status |
| `lib/aggregate.ts` *(optional)* | Add filtered aggregate computation functions |
| `components/executive-summary.tsx` *(optional)* | Update if KPI changes affect insights |

---

## **13. Quick Start Commands**

```bash
# 1. Make code changes
# 2. Test TypeScript
npx tsc --noEmit

# 3. Run development server
npm run dev

# 4. Test filter interactions
# 5. Verify KPI numbers change with filters
# 6. Verify badges appear/disappear correctly
# 7. Test onClick handlers
# 8. Deploy: npm run report:static
```

---

## **13. Next Steps**

**Start implementing Phase 1 now:**

1. Add `filterTrigger` state to `live-dashboard.tsx`
2. Compute `filteredKpi` memoized value
3. Update KPI section to use `filteredKpi.*` values
4. Add "filtered" badge when filters are active
5. Add collection target badge to Collected KPI
6. Add onClick to Collected KPI (drill-through)
7. Test all changes
8. Deploy to GitHub Pages

**Then proceed to Phase 2** (sparklines, hover effects, customization).

---
*Implementation guide saved to `D:\waba-report\kpi-enhancement-implementation.md`*