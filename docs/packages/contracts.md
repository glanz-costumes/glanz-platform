# @glanz/contracts

Shared TypeScript types, enums, and interfaces for the Glanz Platform.

## 📦 What's Included

This package provides type-safe contracts for:

- **Enums**: User roles, order statuses, payment statuses, etc.
- **Database Types**: TypeScript interfaces matching the database schema
- **API Types**: Request/response types for API endpoints

## 🚀 Usage

### Installation

This package is automatically available in all apps via npm workspaces:

```typescript
import { User, Product, OrderStatus, CreateProductRequest } from "@glanz/contracts";
```

### Examples

#### Using Enums

```typescript
import { OrderStatus, UserRole, PaymentGateway } from "@glanz/contracts";

const order: Order = {
  // ... other fields
  status: OrderStatus.PENDING,
};

if (user.role === UserRole.ADMIN) {
  // Admin logic
}
```

#### Using Database Types

```typescript
import { Product, Vendor, Order } from "@glanz/contracts";

function getProduct(productId: string): Promise<Product> {
  // Type-safe product retrieval
}

function createVendor(data: Vendor): Promise<Vendor> {
  // Type-safe vendor creation
}
```

#### Using API Types

```typescript
import { CreateProductRequest, ProductListQuery, ApiResponse } from "@glanz/contracts";

async function createProduct(data: CreateProductRequest): Promise<ApiResponse<Product>> {
  // Type-safe API call
}

const query: ProductListQuery = {
  category_id: "cat-123",
  min_price: 100,
  max_price: 1000,
  page: 1,
  limit: 20,
};
```

## 📁 Structure

```
packages/contracts/
├── src/
│   ├── enums.ts        # All enum definitions
│   ├── database.ts     # Database table types
│   ├── api.ts          # API request/response types
│   └── index.ts        # Main export file
├── package.json
├── tsconfig.json
└── README.md
```

## 🔄 Keeping Types in Sync

When the database schema changes:

1. Update the migration files in `supabase/migrations/`
2. Update the corresponding types in `src/database.ts`
3. Update API types in `src/api.ts` if needed
4. Run type checks: `npm run type-check`

## 📝 Type Generation (Future)

In the future, we can automate type generation from Supabase:

```bash
# Generate types from Supabase schema
supabase gen types typescript --local > src/database-generated.ts
```

## ✅ Type Checking

```bash
# Check types
npm run type-check
```

## 📚 Available Types

### Enums

- `UserRole` - Customer, Vendor, Admin
- `VendorStatus` - Pending, Active, Suspended, etc.
- `SubscriptionPlan` - Basic, Pro, Enterprise
- `OrderStatus` - Pending, Confirmed, Shipped, etc.
- `PaymentStatus` - Pending, Completed, Failed, etc.
- `PaymentGateway` - Razorpay, Stripe, COD
- `AddressType` - Home, Work, Other
- `EventType` - School, Wedding, Dance, etc.

### Database Types

- `User` - User profile
- `Vendor` - Vendor store
- `Product` - Product catalog
- `ProductVariant` - Product variations
- `Order` - Customer orders
- `OrderItem` - Order line items
- `Payment` - Payment records
- `Review` - Product reviews
- `Address` - User addresses
- `Category` - Product categories
- `VendorMember` - Vendor team members
- `AuditLog` - System audit logs

### API Types

- Request types: `CreateProductRequest`, `CreateOrderRequest`, etc.
- Response types: `ApiResponse<T>`, `PaginatedResponse<T>`
- Query types: `ProductListQuery`, `OrderListQuery`, etc.

