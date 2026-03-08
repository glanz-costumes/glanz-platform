# 📱 Glanz Platform — Mobile API Documentation

> **Last Updated:** 2026-02-10
> **Platform:** Glanz Costumes — Multivendor E-commerce for Costume & Dress Businesses

---

## Quick Links

| Document | Description |
|----------|-------------|
| [Admin API](./01-admin-api.md) | Full Admin panel endpoints (31 routes) |
| [Vendor API](./02-vendor-api.md) | Vendor dashboard endpoints (17 routes) |
| [Customer API](./03-customer-api.md) | Customer shopping endpoints (22 routes) |
| [Database Schema](./04-database-schema.md) | Tables, enums, and relationships |

---

## Architecture Overview

```
┌──────────────────────────────────────────────────────────────┐
│                     Mobile Apps (Flutter)                      │
│          ┌────────────────┐    ┌────────────────┐             │
│          │ Mobile Customer │    │ Mobile Vendor  │             │
│          └───────┬────────┘    └───────┬────────┘             │
└──────────────────┼─────────────────────┼─────────────────────┘
                   │                     │
          ┌────────▼─────────────────────▼────────┐
          │          Next.js API Routes            │
          │  (customer.glanzcostumes.com/api/*)    │
          │  (vendor.glanzcostumes.com/api/*)      │
          └────────────────┬──────────────────────┘
                           │
          ┌────────────────▼──────────────────────┐
          │          Supabase Backend              │
          │  ┌──────────┬───────────┬──────────┐  │
          │  │PostgreSQL│  Auth     │ Storage   │  │
          │  │ + RLS    │ (GoTrue) │ (Images)  │  │
          │  └──────────┴───────────┴──────────┘  │
          └────────────────┬──────────────────────┘
                           │
          ┌────────────────▼──────────────────────┐
          │          External Services             │
          │  ┌──────────┬───────────────────────┐ │
          │  │ Razorpay │ Email (Resend/SMTP)   │ │
          │  └──────────┴───────────────────────┘ │
          └───────────────────────────────────────┘
```

---

## Authentication Setup

### Supabase Configuration

```
SUPABASE_URL = https://xxxx.supabase.co
SUPABASE_ANON_KEY = eyJhbGciOiJ...
```

### Auth Flow for Mobile

```
1. User opens app
2. User chooses sign-in method (Google / Email / Phone)
3. Supabase Auth SDK handles auth flow
4. On success → receive access_token + refresh_token
5. Store tokens securely in device
6. Use access_token in API calls: Authorization: Bearer <token>
7. Supabase SDK auto-refreshes expired tokens
```

### Token Usage

```http
GET /api/orders
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json
```

---

## API Response Patterns

### Success Response
```json
{
  "data": { ... },
  "message": "Optional success message"
}
```

### Paginated Response
```json
{
  "items": [ ... ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "total_pages": 5
  }
}
```

### Error Response
```json
{
  "error": "Human-readable error description",
  "code": "OPTIONAL_ERROR_CODE"
}
```

### HTTP Status Codes
| Code | Meaning |
|------|---------|
| `200` | Success |
| `201` | Created successfully |
| `400` | Bad request / validation failed |
| `401` | Not authenticated |
| `403` | Not authorized (wrong role) |
| `404` | Resource not found |
| `500` | Server error |

---

## Common Enums

### Order Status
```
placed → pending → confirmed → processing → shipped → delivered
                                    ↓
                                cancelled → returned → refunded
```

### Payment Gateway
`razorpay` | `stripe` | `cash_on_delivery`

### Payment Status
`pending` | `processing` | `completed` | `failed` | `refunded`

### Address Types
`home` | `work` | `other`

### Event Types (Categories)
`school` | `wedding` | `dance` | `theatre` | `festival` | `film` | `other`

---

## Image Storage

All images are stored in **Supabase Storage**. Use the Supabase SDK for uploads.

| Bucket | Path Pattern | Description |
|--------|-------------|-------------|
| `products` | `{vendor_id}/{product_id}/{filename}` | Product images |
| `categories` | `{category_id}/{filename}` | Category images |
| `vendors` | `{vendor_id}/logo.jpg` | Vendor logo |
| `vendors` | `{vendor_id}/banner.jpg` | Vendor banner |
| `avatars` | `{user_id}/{filename}` | User profile photos |

---

## Rate Limiting

- Standard API calls: **100 requests / minute**
- Auth endpoints: **10 requests / minute**
- Search: **30 requests / minute**

---

## Versioning

Currently **v1** (no version prefix in URL). Future versions will use `/api/v2/...` pattern.
