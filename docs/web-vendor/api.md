# Web Vendor Website - API Documentation

API endpoints and database operations for the vendor web application.

## Authentication

Vendor authentication is handled through Supabase Auth. Vendors must be members of an active vendor account.

## Product Management

Products are managed through Supabase database operations with RLS policies ensuring vendors can only manage their own products.

### Create Product
```typescript
const { data, error } = await supabase
  .from('products')
  .insert({
    vendor_id: currentVendorId,
    name: 'Product Name',
    // ... other fields
  });
```

### Update Product
```typescript
const { data, error } = await supabase
  .from('products')
  .update({ name: 'Updated Name' })
  .eq('id', productId);
```

### Delete Product (Soft Delete)
```typescript
const { data, error } = await supabase
  .from('products')
  .update({ is_deleted: true })
  .eq('id', productId);
```

## Order Management

Vendors can view and update orders for their products through database queries with RLS policies.

## Banner Management

Vendor banners are managed through the `vendor_banners` table with RLS policies ensuring vendors can only manage their own banners.

## Storage

Product images are uploaded to Supabase Storage bucket: `products`
Banner images are uploaded to Supabase Storage bucket: `banners`

