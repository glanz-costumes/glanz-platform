# Customer Domain Module

## Architecture Overview

This module follows **Domain-Driven Design (DDD)** principles with clear separation of concerns:

```
domain/customers/
├── types.ts              # Type definitions
├── utils.ts              # Utility functions (formatting, helpers)
├── hooks/
│   └── use-customer-detail.ts  # Business logic hook
└── README.md             # This file
```

## Structure

### 1. Types (`types.ts`)
- `Customer` - Customer entity
- `CustomerOrder` - Order entity for customer context
- `Address` - Address entity
- `CustomerDetailData` - Complete customer detail response

### 2. Utils (`utils.ts`)
- `formatCurrency()` - Format INR currency
- `formatDate()` - Format dates to readable strings
- `getCustomerInitials()` - Get initials for avatar

### 3. Hooks (`hooks/use-customer-detail.ts`)
- `useCustomerDetail()` - Main hook for customer detail page
  - Handles data fetching
  - Manages loading/error states
  - Handles pagination
  - Provides refetch capability

## Usage

```typescript
import { useCustomerDetail } from "@/domain/customers/hooks/use-customer-detail";
import { formatCurrency, formatDate } from "@/domain/customers/utils";
import type { Customer, CustomerOrder } from "@/domain/customers/types";

// In component
const { customer, addresses, orders, loading, error } = useCustomerDetail({
  customerId: "123",
  ordersPage: 1,
  ordersLimit: 50,
});
```

## Benefits

1. **Separation of Concerns** - Business logic separated from UI
2. **Reusability** - Types, utils, and hooks can be reused
3. **Testability** - Easy to unit test business logic
4. **Maintainability** - Clear structure, easy to find code
5. **Type Safety** - Centralized type definitions

## UI Components

UI components are in `components/customers/`:
- `CustomerHeader` - Customer info and stats
- `CustomerAddresses` - Address list
- `CustomerOrders` - Order history with pagination
