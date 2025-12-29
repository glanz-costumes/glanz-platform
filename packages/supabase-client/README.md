# @glanz/supabase-client

Type-safe Supabase client package for the Glanz Platform. Provides client initialization, authentication helpers, and database query utilities for all Next.js web apps.

## Installation

This package is part of the monorepo and is automatically available to all apps via npm workspaces.

```bash
# Dependencies are already installed at root level
npm install
```

## Quick Start

### Client-Side Usage (Client Components)

```tsx
'use client'

import { createBrowserClient } from '@glanz/supabase-client'
import { getProducts } from '@glanz/supabase-client'

export default function ProductsPage() {
  const supabase = createBrowserClient()
  
  const fetchProducts = async () => {
    const { data, error } = await getProducts(supabase)
    if (error) {
      console.error(error)
      return
    }
    console.log(data)
  }
  
  return <button onClick={fetchProducts}>Load Products</button>
}
```

### Server-Side Usage (Server Components)

```tsx
import { cookies } from 'next/headers'
import { createServerClient } from '@glanz/supabase-client'
import { getProducts } from '@glanz/supabase-client'

export default async function ProductsPage() {
  const supabase = createServerClient(cookies())
  const { data: products, error } = await getProducts(supabase)
  
  if (error) {
    return <div>Error loading products</div>
  }
  
  return (
    <div>
      {products?.map(product => (
        <div key={product.id}>{product.name}</div>
      ))}
    </div>
  )
}
```

## Client Initialization

### Browser Client

For client components and client-side code:

```ts
import { createBrowserClient } from '@glanz/supabase-client'

const supabase = createBrowserClient()
```

### Server Client

For server components and server actions:

```ts
import { cookies } from 'next/headers'
import { createServerClient } from '@glanz/supabase-client'

const supabase = createServerClient(cookies())
```

### Standard Client

For non-Next.js usage or edge cases:

```ts
import { createClient } from '@glanz/supabase-client'

const supabase = createClient()
```

## Authentication

### Sign Up

```ts
import { createBrowserClient, signUp } from '@glanz/supabase-client'

const supabase = createBrowserClient()

const { data, error } = await signUp(supabase, 'user@example.com', 'password123', {
  full_name: 'John Doe'
})
```

### Sign In

```ts
import { createBrowserClient, signIn } from '@glanz/supabase-client'

const supabase = createBrowserClient()

const { data, error } = await signIn(supabase, 'user@example.com', 'password123')
```

### OAuth Sign In

```ts
import { createBrowserClient, signInWithOAuth } from '@glanz/supabase-client'

const supabase = createBrowserClient()

const { data, error } = await signInWithOAuth(supabase, 'google', '/auth/callback')
```

### Phone OTP

```ts
import { createBrowserClient, signInWithOTP, verifyOTP } from '@glanz/supabase-client'

const supabase = createBrowserClient()

// Send OTP
await signInWithOTP(supabase, '+1234567890')

// Verify OTP
const { data, error } = await verifyOTP(supabase, '+1234567890', '123456')
```

### Sign Out

```ts
import { createBrowserClient, signOut } from '@glanz/supabase-client'

const supabase = createBrowserClient()

const { error } = await signOut(supabase)
```

### Get Current User

```ts
import { createBrowserClient, getUser } from '@glanz/supabase-client'

const supabase = createBrowserClient()

const { data, error } = await getUser(supabase)
if (data?.user) {
  console.log('User:', data.user)
}
```

## Query Helpers

### Products

```ts
import { createBrowserClient, getProducts, getProductById } from '@glanz/supabase-client'

const supabase = createBrowserClient()

// Get all products with filters
const { data: products } = await getProducts(supabase, {
  categoryId: 'cat-123',
  minPrice: 100,
  maxPrice: 1000,
  gender: ['male', 'female'],
  search: 'wedding'
}, 20, 0)

// Get single product
const { data: product } = await getProductById(supabase, 'product-id')

// Search products
const { data: searchResults } = await searchProducts(supabase, 'wedding dress', 20, 0)

// Get featured products
const { data: featured } = await getFeaturedProducts(supabase, 10)
```

### Categories

```ts
import { createBrowserClient, getCategories, getCategoryTree } from '@glanz/supabase-client'
import { EventType } from '@glanz/contracts'

const supabase = createBrowserClient()

// Get all root categories
const { data: categories } = await getCategories(supabase)

// Get subcategories
const { data: subcategories } = await getCategories(supabase, 'parent-id')

// Get category tree
const { data: tree } = await getCategoryTree(supabase)

// Get categories by event type
const { data: weddingCats } = await getCategoriesByEventType(supabase, EventType.WEDDING)
```

### Orders

```ts
import { createBrowserClient, getOrders, createOrder } from '@glanz/supabase-client'
import { OrderStatus } from '@glanz/contracts'

const supabase = createBrowserClient()

// Get user orders
const { data: orders } = await getOrders(supabase, 'user-id', {
  status: OrderStatus.PENDING
})

// Get order by ID
const { data: order } = await getOrderById(supabase, 'order-id')

// Create order
const { data: newOrder } = await createOrder(supabase, {
  user_id: 'user-id',
  vendor_id: 'vendor-id',
  total_amount: 1000,
  // ... other fields
})

// Update order status
const { data: updated } = await updateOrderStatus(supabase, 'order-id', OrderStatus.CONFIRMED)
```

### Vendors

```ts
import { createBrowserClient, getVendors, getVendorBySlug } from '@glanz/supabase-client'
import { VendorStatus } from '@glanz/contracts'

const supabase = createBrowserClient()

// Get active vendors
const { data: vendors } = await getVendors(supabase, {
  status: VendorStatus.ACTIVE
})

// Get vendor by slug
const { data: vendor } = await getVendorBySlug(supabase, 'my-store')

// Get vendor products
const { data: products } = await getVendorProducts(supabase, 'vendor-id', 20, 0)
```

### Users

```ts
import { createBrowserClient, getUserProfile, updateUserProfile } from '@glanz/supabase-client'

const supabase = createBrowserClient()

// Get user profile
const { data: user } = await getUserProfile(supabase, 'user-id')

// Update user profile
const { data: updated } = await updateUserProfile(supabase, 'user-id', {
  full_name: 'Jane Doe',
  phone: '+1234567890'
})

// Get user addresses
const { data: addresses } = await getUserAddresses(supabase, 'user-id')
```

## Error Handling

All query helpers return a consistent error format:

```ts
const { data, error } = await getProducts(supabase)

if (error) {
  // error is an object with a message property
  console.error(error.message)
  return
}

// Use data safely
console.log(data)
```

You can also use error handling utilities:

```ts
import { handleSupabaseError, isSupabaseError } from '@glanz/supabase-client'

try {
  await someOperation()
} catch (error) {
  if (isSupabaseError(error)) {
    const message = handleSupabaseError(error)
    console.error(message)
  }
}
```

## Type Safety

All functions are fully typed using types from `@glanz/contracts`:

```ts
import type { Product, Order, User } from '@glanz/supabase-client'

// All query results are properly typed
const { data: product } = await getProductById(supabase, 'id')
// product is typed as Product | null
```

## Environment Variables

Make sure you have these environment variables set:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

See [docs/setup/environment-variables.md](../../docs/setup/environment-variables.md) for complete setup instructions.

## API Reference

### Client Functions

- `createBrowserClient()` - Create client for browser/client components
- `createServerClient(cookies)` - Create client for server components
- `createClient()` - Create standard client

### Authentication Functions

- `signUp(supabase, email, password, metadata?)` - Register new user
- `signIn(supabase, email, password)` - Sign in with email/password
- `signInWithOAuth(supabase, provider, redirectTo?)` - OAuth sign in
- `signInWithOTP(supabase, phone)` - Send OTP to phone
- `verifyOTP(supabase, phone, token)` - Verify OTP code
- `signOut(supabase)` - Sign out current user
- `getSession(supabase)` - Get current session
- `getUser(supabase)` - Get current user
- `updateUser(supabase, updates)` - Update user profile
- `resetPassword(supabase, email, redirectTo?)` - Send password reset email

### Query Functions

See individual query helper files for complete function lists:
- `queries/products.ts` - Product operations
- `queries/categories.ts` - Category operations
- `queries/orders.ts` - Order operations
- `queries/vendors.ts` - Vendor operations
- `queries/users.ts` - User operations

### Error Handling Functions

- `handleSupabaseError(error)` - Format error message
- `formatSupabaseError(error)` - Format error message
- `isSupabaseError(error)` - Type guard for Supabase errors
- `isAuthError(error)` - Check if error is auth-related
- `getErrorDetails(error)` - Get detailed error information

## Examples

### Complete Authentication Flow

```tsx
'use client'

import { useState } from 'react'
import { createBrowserClient, signUp, signIn } from '@glanz/supabase-client'

export default function AuthForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const supabase = createBrowserClient()

  const handleSignUp = async () => {
    const { data, error } = await signUp(supabase, email, password)
    if (error) {
      alert(error.message)
      return
    }
    alert('Check your email for verification!')
  }

  const handleSignIn = async () => {
    const { data, error } = await signIn(supabase, email, password)
    if (error) {
      alert(error.message)
      return
    }
    alert('Signed in successfully!')
  }

  return (
    <div>
      <input value={email} onChange={e => setEmail(e.target.value)} />
      <input type="password" value={password} onChange={e => setPassword(e.target.value)} />
      <button onClick={handleSignUp}>Sign Up</button>
      <button onClick={handleSignIn}>Sign In</button>
    </div>
  )
}
```

### Server Component with Data Fetching

```tsx
import { cookies } from 'next/headers'
import { createServerClient, getProducts } from '@glanz/supabase-client'

export default async function ProductsPage() {
  const supabase = createServerClient(cookies())
  const { data: products, error } = await getProducts(supabase, {}, 20, 0)

  if (error) {
    return <div>Error: {error.message}</div>
  }

  return (
    <div>
      <h1>Products</h1>
      {products?.map(product => (
        <div key={product.id}>
          <h2>{product.name}</h2>
          <p>${product.base_price}</p>
        </div>
      ))}
    </div>
  )
}
```

## Notes

- All queries respect Row Level Security (RLS) policies
- Client-side and server-side clients maintain separate sessions
- All functions return consistent `{ data, error }` format
- Types are automatically inferred from `@glanz/contracts`
- Error messages are user-friendly and formatted

## Related Documentation

- [Contracts Package](../contracts/README.md) - Type definitions
- [Supabase Setup](../../docs/supabase/) - Backend setup
- [Environment Variables](../../docs/setup/environment-variables.md) - Configuration

