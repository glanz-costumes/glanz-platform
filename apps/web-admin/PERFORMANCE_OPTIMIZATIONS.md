# Performance Optimizations - Implementation Summary

## ✅ Completed Optimizations

### 1. Database Indexes (Migration: `20260113000001_performance_optimizations.sql`)
- ✅ Composite indexes for keyset pagination: `(created_at DESC, id DESC)`
- ✅ Filtered indexes for common query patterns (vendor_id, status, settlement_status)
- ✅ Index for order_number pattern searches (GIN with trigram)
- ✅ Optimized order_items count queries

### 2. Optimized Views
- ✅ `orders_list_view`: Read-optimized view with denormalized vendor/customer names
- ✅ Includes `items_count` pre-computed to avoid N+1 queries
- ✅ Includes `payment_status` from first payment

### 3. Financial Summary Function
- ✅ `get_vendor_financial_summary()`: Efficient aggregate function
- ✅ Uses indexed filters and returns compact result
- ✅ Supports date range filtering

### 4. Keyset Pagination
- ✅ Orders API: Implemented cursor-based pagination using `(created_at, id)`
- ✅ Vendors API: Implemented cursor-based pagination
- ✅ Backward compatible with OFFSET for page-based navigation
- ✅ Returns `nextCursor` for efficient forward pagination

### 5. API Optimizations
- ✅ Orders API uses `orders_list_view` (no N+1 queries)
- ✅ Removed separate `order_items` count query (included in view)
- ✅ Approximate count function for fast total estimates
- ✅ Performance logging added (query time, total time, rows returned)
- ✅ Minimal column selection for list endpoints

## 📋 Remaining Tasks

### 1. Install TanStack Query
```bash
cd apps/web-admin
npm install @tanstack/react-query
```

### 2. Setup Query Client Provider
Create `apps/web-admin/src/lib/query-client.tsx`:
```typescript
"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useState } from "react";

export function QueryProvider({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60 * 1000, // 60 seconds
        gcTime: 5 * 60 * 1000, // 5 minutes (formerly cacheTime)
        refetchOnWindowFocus: false,
        retry: 1,
      },
    },
  }));

  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
```

Update `apps/web-admin/src/app/layout.tsx`:
```typescript
import { QueryProvider } from "@/lib/query-client";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>
          <AuthProvider>{children}</AuthProvider>
        </QueryProvider>
        <Toaster />
      </body>
    </html>
  );
}
```

### 3. Update use-orders Hook to Use TanStack Query
Replace `apps/web-admin/src/components/orders/use-orders.ts` with TanStack Query:

```typescript
import { useQuery } from "@tanstack/react-query";
import { createBrowserClient } from "@glanz/supabase-client";

async function getAuthToken(): Promise<string | null> {
  const supabase = createBrowserClient();
  const { data: { session } } = await supabase.auth.getSession();
  return session?.access_token || null;
}

export function useOrders({ filters, sortField, sortOrder, page, cursor }: UseOrdersOptions) {
  return useQuery({
    queryKey: ["orders", filters, sortField, sortOrder, page, cursor],
    queryFn: async () => {
      const token = await getAuthToken();
      if (!token) throw new Error("Unauthorized");

      const params = new URLSearchParams({
        limit: "20",
        page: page.toString(),
      });
      
      if (cursor?.created_at) {
        params.set("cursorCreatedAt", cursor.created_at);
        params.set("cursorId", cursor.id);
      }
      
      // Add filters...
      
      const response = await fetch(`/api/orders?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (!response.ok) throw new Error("Failed to fetch");
      return response.json();
    },
    staleTime: 30 * 1000, // 30 seconds
    keepPreviousData: true, // Smooth pagination
  });
}
```

### 4. Optimize React Components
- Memoize table rows: `React.memo(OrderRow)`
- Use `useMemo` for filtered/sorted data
- Debounce search inputs (already done in orders page)
- Use Zustand selectors to avoid whole-store re-renders

### 5. Update Vendor Detail Page
Replace financial summary queries with function call:
```typescript
const { data: financialSummary } = await supabase.rpc("get_vendor_financial_summary", {
  p_vendor_id: vendorId,
  p_date_from: dateFilterFrom || null,
  p_date_to: dateFilterTo || null,
});
```

## 📊 Performance Metrics

### Before Optimizations
- Orders list (10k rows): ~3-5s
- Queries per page: 3-4 (orders + count + items + payments)
- Full table scans on filters

### After Optimizations (Expected)
- Orders list (10k rows): <1s (with indexes and view)
- Queries per page: 1 (single view query)
- Indexed queries for all filters
- Keyset pagination: O(1) complexity vs O(n) for OFFSET

## 🔧 Migration Instructions

1. **Apply Database Migration**:
   ```bash
   supabase migration up
   # Or apply manually: supabase/migrations/20260113000001_performance_optimizations.sql
   ```

2. **Verify Indexes Created**:
   ```sql
   SELECT indexname, indexdef 
   FROM pg_indexes 
   WHERE tablename IN ('orders', 'vendors', 'order_items')
   ORDER BY tablename, indexname;
   ```

3. **Test Orders List API**:
   - Check response includes `nextCursor`
   - Verify `_performance` metrics in response
   - Confirm single query (no N+1)

4. **Monitor Performance**:
   - Check console logs for query times
   - Monitor Supabase dashboard for slow queries
   - Use `EXPLAIN ANALYZE` on slow queries

## 🎯 Next Steps

1. Install TanStack Query and update hooks
2. Add React.memo to table components
3. Update vendor detail page to use financial summary function
4. Add request cancellation on filter changes
5. Implement prefetching for next page

## 📝 Notes

- Keyset pagination cursor format: `{ created_at: string, id: string }`
- Always use cursor from `nextCursor` in response for best performance
- OFFSET fallback is available but less efficient for large datasets
- Performance metrics (`_performance`) should be removed in production
