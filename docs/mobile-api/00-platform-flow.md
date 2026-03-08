# 🎭 Glanz Platform — Module & Flow Overview

> A simple guide to understand what each app does and how they connect.

---

## What is Glanz?

**Glanz** is an online marketplace where **costume & dress shop owners** can sell their products to **customers** across India. Think of it like Amazon, but only for costumes and event dresses.

There are **3 apps** in the platform:

| App | Who Uses It | Purpose |
|-----|-------------|---------|
| 🛍️ **Customer App** | Buyers / Shoppers | Browse, search, and buy costumes |
| 🏪 **Vendor App** | Shop Owners / Sellers | Manage products, fulfill orders |
| 🔐 **Admin App** | Platform Team (Glanz) | Oversee everything, manage vendors |

---

## How They Connect

```
  🛍️ Customer                  🏪 Vendor                   🔐 Admin
  ──────────                  ──────────                   ──────────
        │                          │                            │
        │  1. Browse & Order       │                            │
        │─────────────────────────►│  2. Receive & Process      │
        │                          │  3. Ship Order              │
        │  4. Track & Receive      │                            │
        │◄─────────────────────────│                            │
        │                          │                            │
        │                          │  5. Get Paid               │
        │                          │◄───────────────────────────│
        │                          │                            │
        └──────────────────────────┴────────────────────────────┘
                                   │
                            ┌──────▼──────┐
                            │  Supabase   │
                            │  Database   │
                            │  + Storage  │
                            └─────────────┘
```

---

## 🛍️ Customer App — Modules

> **Who uses it:** People who want to buy costumes (parents, event organizers, individuals)

### 1. 🔐 Login / Sign Up
- Sign in with Google
- Sign in with Email (magic link / password)
- Sign in with Phone OTP
- Forgot password & reset

### 2. 🏠 Home Page
- **Banners** — Promotional slides (sales, new arrivals)
- **Featured Products** — Hand-picked by admin
- **Categories** — Browse by event type (Wedding, School, Dance, etc.)

### 3. 🔍 Search & Browse
- Search products by name
- Filter by category, price range, size, color
- Sort by newest, price (low/high), popularity, rating

### 4. 📦 Product Details
- Product images (gallery with zoom)
- Description, price, discount (compare-at price)
- Select size & color (variants)
- Check stock availability
- See seller info & ratings
- Read customer reviews

### 5. ❤️ Wishlist
- Save products for later
- View saved products list
- Remove from wishlist

### 6. 🛒 Cart & Checkout
- Add products to cart (with size/color selection)
- Update quantity or remove items
- Select delivery address
- Choose payment method
- Place order

### 7. 💳 Payment
- **Online Payment** — Razorpay (UPI, Credit/Debit Card, NetBanking)
- **Cash on Delivery** — Pay when you receive
- Payment confirmation screen

### 8. 📋 My Orders
- View all past & current orders
- Track order status (Placed → Confirmed → Shipped → Delivered)
- View tracking number & courier link
- Request return

### 9. 👤 My Account
- View & edit profile (name, phone, photo)
- Manage saved addresses (add, edit, delete, set default)
- Change password
- Notification settings

---

## 🏪 Vendor App — Modules

> **Who uses it:** Costume shop owners who want to sell on Glanz

### 1. 🔐 Login / Sign Up
- Sign in with Google
- Sign in with Email
- Phone OTP verification
- Forgot password & reset

### 2. 📊 Dashboard
- Today's orders summary
- Revenue overview
- Pending orders count
- Quick action buttons

### 3. 📦 Product Management
- **Add Product** — Name, description, price, images, category
- **Variants** — Add sizes (S/M/L/XL), colors, materials with individual pricing & stock
- **Edit Product** — Update details, pricing, images
- **Stock Management** — Update stock quantities per variant
- **Activate / Deactivate** — Show or hide products from customers
- **Delete Product** — Remove products (soft delete)
- **Image Upload** — Upload product photos via camera or gallery

### 4. 🧾 Order Management
- **View Orders** — List all orders with status filters
- **Accept Order** — Confirm new orders
- **Process Order** — Mark as being prepared
- **Ship Order** — Add tracking number, courier name, tracking link
- **Cancel Order** — Cancel with reason
- **Order Details** — View customer info, items, address, payment status
- **Order History** — View past completed/cancelled orders

### 5. 📈 Analytics
- **Sales Summary** — Total orders, revenue, average order value
- **Growth Metrics** — Compare with previous period (% change)
- **Revenue Trends** — Daily/weekly/monthly revenue chart
- **Top Products** — Best selling products by revenue & quantity
- **Order Status Breakdown** — How many delivered, pending, cancelled, etc.
- **Period Selection** — Today, this week, this month, this year, custom range

### 6. 👥 Team Members
- Add team members (staff who help manage the store)
- Set roles: Owner, Admin, Member
- Remove team members

### 7. 📊 Order Statistics
- Quick stats: pending, processing, shipped, delivered, cancelled counts

---

## 🔐 Admin App — Modules

> **Who uses it:** The Glanz platform team to manage the entire marketplace

### 1. 🔐 Login
- Admin email & password login
- Account lockout protection

### 2. 🏪 Vendor Management
- **View All Vendors** — List with search & status filter
- **Approve / Reject** — Review new vendor applications
- **Suspend / Reactivate** — Control vendor access
- **Vendor Details** — Business info, KYC documents, bank details
- **Vendor's Orders** — See all orders for a vendor
- **Financial Summary** — Revenue, commission earned, pending payouts

### 3. 📂 Category Management
- **Create Categories** — Name, description, image, event type
- **Edit / Delete Categories** — Update or remove
- **Category Hierarchy** — Parent-child category structure
- **Event Types** — School, Wedding, Dance, Theatre, Festival, Film

### 4. 📦 Product Oversight
- View all products across all vendors
- Toggle featured status (homepage highlights)
- Activate / deactivate products
- View product details & variants

### 5. 🧾 Order Management
- **View All Orders** — Global order list with filters
- **Order Details** — Full info with customer, vendor, items, payment
- **Update Status** — Admin can override order status
- **Create Order** — Manual order creation
- **Generate Invoice** — Download invoice PDF

### 6. 💳 Payment Management
- **Mark as Paid** — Manual payment confirmation (for COD/bank transfer)
- **Verify Razorpay** — Verify online payments
- View payment history

### 7. 💰 Settlement Management
- **Create Settlement** — Record payments made to vendors
- **View Settlements** — List all vendor settlements
- **Settlement Details** — Orders included, amounts, payment method
- **Collection History** — Track all collections from vendors
- **Payment Methods** — Bank transfer, UPI, NEFT, RTGS, IMPS, Cash, Cheque

### 8. 👥 Customer Management
- View all registered customers
- Search by name, email, phone
- View customer details & order history

### 9. 🎁 Reward System
- **Reward Rules** — Create/edit rules for earning points
- **Reward Wallets** — View customer point balances
- **Manual Adjustment** — Add/remove points (compensation, corrections)

### 10. ⚙️ Platform Settings
- **Commission Rate** — Set platform commission percentage
- **Tax Configuration** — GST settings and rates
- **Other Settings** — Platform-wide configurations

### 11. 📝 Audit Logs
- Track all admin actions (who did what, when)
- Filter by user, action type, resource

---

## 📱 Order Flow — Step by Step

This is the complete journey of an order from start to finish:

```
  Customer                    Vendor                      Admin
  ────────                    ──────                      ─────

  1. Browse products
  2. Add to cart
  3. Select address
  4. Choose payment
  5. Place order
        │
        ▼
  ┌─────────────┐
  │ Order Placed │────────►  6. New order notification
  └─────────────┘                    │
                                     ▼
                             7. Accept order
                             (status: CONFIRMED)
                                     │
                                     ▼
                             8. Prepare order
                             (status: PROCESSING)
                                     │
                                     ▼
                             9. Pack & ship
                             Add tracking number
                             (status: SHIPPED)
        │                            │
        ▼                            │
  10. Track shipment  ◄──────────────┘
        │
        ▼
  ┌──────────────┐
  │  Delivered!  │────────►  11. Order completed
  └──────────────┘          (status: DELIVERED)
                                     │
                                     │          12. Admin creates
                                     └─────────► settlement
                                                (vendor gets paid)
```

---

## 💰 Money Flow

```
  Customer pays ₹1,000
        │
        ▼
  ┌─────────────────────────────────┐
  │  Razorpay / COD                 │
  │  Payment collected              │
  └────────────┬────────────────────┘
               │
    ┌──────────┴──────────┐
    │                     │
    ▼                     ▼
  Platform              Vendor
  Commission            Payout
  (5-10%)               (90-95%)
  ₹50-100               ₹900-950
    │                     │
    ▼                     ▼
  Glanz Revenue     Settlement to vendor
                    (via Bank/UPI/NEFT)
```

---

## 📊 Status Reference

### Order Status Flow
| Status | Meaning | Set By |
|--------|---------|--------|
| `Placed` | Order created, waiting for store | System |
| `Pending` | Awaiting payment | System |
| `Confirmed` | Store accepted the order | Vendor |
| `Processing` | Order being prepared | Vendor |
| `Shipped` | Dispatched with courier | Vendor |
| `Delivered` | Customer received it | Vendor/System |
| `Cancelled` | Order cancelled | Vendor/Admin |
| `Returned` | Customer returned the item | Admin |
| `Refunded` | Money returned to customer | Admin |

### Vendor Status
| Status | Meaning |
|--------|---------|
| `Pending` | Applied, waiting for admin approval |
| `Active` | Approved, can sell products |
| `Suspended` | Temporarily blocked by admin |
| `Rejected` | Application rejected |
| `Inactive` | Vendor deactivated their account |
