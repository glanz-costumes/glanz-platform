# Web Customer Website - API Documentation

API endpoints available in the customer web application.

## Authentication APIs

### POST `/api/auth/forgot-password`
Send password reset OTP to user's email.

**Request:**
```json
{
  "email": "user@example.com"
}
```

**Response:**
```json
{
  "success": true,
  "message": "OTP sent to email"
}
```

### POST `/api/auth/reset-password`
Reset password using OTP.

**Request:**
```json
{
  "email": "user@example.com",
  "otp": "123456",
  "newPassword": "newpassword123"
}
```

### POST `/api/auth/verify-otp`
Verify OTP for password reset.

## Product APIs

### GET `/api/products`
Get products with filters, search, and pagination.

**Query Parameters:**
- `search` - Search term
- `category` - Category slug(s)
- `gender` - Gender filter
- `sort` - Sort order (newest, price_asc, price_desc, popularity)
- `min_price` - Minimum price
- `max_price` - Maximum price
- `include_out_of_stock` - Include out of stock items (true/false)
- `limit` - Results per page (default: 20)
- `offset` - Pagination offset (default: 0)

**Response:**
```json
{
  "products": [...],
  "totalCount": 100
}
```

### GET `/api/products/[slug]`
Get single product by slug with full details.

### GET `/api/search`
Search products and categories with suggestions.

## Category APIs

### GET `/api/categories`
Get all active categories.

## Banner APIs

### GET `/api/banners`
Get active platform banners for homepage.

