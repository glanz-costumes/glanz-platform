# Orders Domain Module

## Architecture Overview

This module follows **Domain-Driven Design (DDD)** principles with clear separation of concerns:

```
domain/orders/
├── types.ts              # Type definitions
├── utils.ts              # Utility functions (formatting, helpers)
├── hooks/
│   ├── use-orders.ts     # Orders list business logic hook
│   └── use-order-detail.ts  # Order detail business logic hook
└── README.md             # This file
```

## Structure

### 1. Types (`types.ts`)
- `Order` - Full order detail entity (for detail page)
- `OrderListItem` - Simplified order entity (for list view)
- `OrderItem` - Order item entity
- `Payment` - Payment entity
- `Vendor` - Vendor entity (for filters)
- `OrdersFilters` - Filter options
- `SortField`, `SortOrder` - Sorting types

### 2. Utils (`utils.ts`)
- `formatCurrency()` - Format INR currency
- `formatCurrencyWithDecimals()` - Format currency with decimals
- `formatDate()` - Format dates to readable strings
- `formatInvoiceDate()` - Format dates for invoices (long format)
- `formatCurrencyPDF()` - Format currency for PDF (with "Rs" prefix)
- `debounce()` - Debounce function for performance

### 3. Hooks

#### `hooks/use-orders.ts`
- `useOrders()` - Main hook for orders list page
  - Handles data fetching with filters, sorting, pagination
  - Fetches vendors for filter dropdown
  - Client-side payment status filtering
  - Client-side sorting
  - Provides refetch capability

#### `hooks/use-order-detail.ts`
- `useOrderDetail()` - Main hook for order detail page
  - Handles order data fetching
  - Manages loading/error states
  - Provides `updateStatus()` - Update order status
  - Provides `updateSettlement()` - Update settlement information
  - Provides `verifyPayment()` - Verify payment with Razorpay
  - Provides refetch capability

## Usage

### Orders List
```typescript
import { useOrders } from "@/domain/orders/hooks/use-orders";
import type { OrdersFilters, SortField, SortOrder } from "@/domain/orders/types";

const { orders, vendors, loading, error, total, totalPages, refetch } = useOrders({
  filters: { vendorId: "", status: "all", ... },
  sortField: "created_at",
  sortOrder: "desc",
  page: 1,
});
```

### Order Detail
```typescript
import { useOrderDetail } from "@/domain/orders/hooks/use-order-detail";

const { order, loading, error, updating, verifyPayment, updateStatus, updateSettlement } = useOrderDetail({
  orderId: "123",
});

// Update order status
await updateStatus({
  status: "shipped",
  adminNotes: "Shipped via FedEx",
  courierPartnerName: "FedEx",
  awbId: "123456789",
});

// Update settlement
await updateSettlement({
  settlementStatus: "settled",
  settlementAmount: "1000.00",
  settlementReference: "TXN123",
});
```

## Benefits

1. **Separation of Concerns** - Business logic separated from UI
2. **Reusability** - Types, utils, and hooks can be reused
3. **Testability** - Easy to unit test business logic
4. **Maintainability** - Clear structure, easy to find code
5. **Type Safety** - Centralized type definitions
6. **Performance** - Optimized data fetching and client-side operations

## UI Components

UI components are in `components/orders/`:
- `OrdersTable` - Orders table display
- `OrdersFilters` - Filter controls
- `OrdersPagination` - Pagination controls
- `OrderStatusBadge` - Status badge component
- `PaymentStatusBadge` - Payment status badge component
