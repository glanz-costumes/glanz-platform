# Web Admin (Super Admin) Website - API Documentation

API endpoints and database operations for the super admin web application.

## Authentication

Admin authentication is handled through Supabase Auth. Users must have `role = 'admin'` in the `users` table.

## Vendor Management

### Approve Vendor
```sql
UPDATE vendors 
SET status = 'active' 
WHERE id = 'vendor-id';
```

### Suspend Vendor
```sql
UPDATE vendors 
SET status = 'suspended' 
WHERE id = 'vendor-id';
```

### Reject Vendor
```sql
UPDATE vendors 
SET status = 'rejected' 
WHERE id = 'vendor-id';
```

## Category Management

Categories are managed through Supabase database operations. Only admins can create, update, or delete categories.

### Create Category
```typescript
const { data, error } = await supabase
  .from('categories')
  .insert({
    name: 'Category Name',
    slug: 'category-slug',
    // ... other fields
  });
```

## Platform Banner Management

Platform banners are managed through the `banners` table. Only admins can create, update, or delete platform banners.

### Create Platform Banner
```typescript
const { data, error } = await supabase
  .from('banners')
  .insert({
    title: 'Banner Title',
    image_url: 'https://...',
    // ... other fields
  });
```

## User Management

Admins can view and manage all users through database queries.

### Change User Role
```sql
UPDATE users 
SET role = 'vendor' 
WHERE id = 'user-id';
```

## Storage

Category images: `categories` bucket
Platform banner images: `banners` bucket

