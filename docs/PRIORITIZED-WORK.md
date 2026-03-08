# Glanz Platform – Prioritised Total Work

Single master list of all work in **priority order** to ship cleanly. Do tiers in sequence; within a tier, order is suggested but can be parallelised where noted.

**Rule:** One order = one vendor. Razorpay only. Freeze non-core features. Clean naming everywhere.

---

## Admin + Vendor ship checklist (web-admin & web-vendor only)

Use this list when working only on admin and vendor apps (customer app owned elsewhere).

| Priority | What | App |
|----------|------|-----|
| **1.1** | Confirm one order = one vendor in schema; no admin/vendor multi-vendor assumptions | Platform |
| **1.2** | Naming: Commission collected, Vendor payable, Settlement pending (vendor detail, financial API, settlements) | Admin |
| **1.3** | Razorpay only: reject COD in order API, remove COD from order/settlement UI and commission | Admin |
| **1.4** | Guards: admin role; vendor role + vendor record | Admin, Vendor |
| **2** | Vendor: login, product CRUD, order list + status, store profile | Vendor |
| **3** | Admin: vendors, categories, banners, orders, settlements, Products list + detail; stub promotions if needed | Admin |
| **4** | Docs: admin Razorpay env (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`); this checklist in PRIORITIZED-WORK | Docs |

Customer-only work (checkout split, customer COD removal, customer products/RLS, etc.) is out of scope for this checklist.

---

## Tier 1 – Critical (do first; unblocks everything)

### 1.1 Order model: one order = one vendor
- [ ] **Confirm** current schema: `orders` has single `vendor_id` per row.
- [ ] **Checkout (web-customer):** If cart has items from multiple vendors, create **N orders** (one per vendor) at checkout. Customer sees grouped orders if needed in “My orders”.
- [ ] **No** single order with multiple `vendor_id`; no mixed-vendor order rows.
- **Why first:** Settlements, vendor dashboard, and admin logic depend on this.

### 1.2 Naming (platform-wide)
- [ ] **Admin app:** Replace everywhere:
  - ❌ “Admin has paid” → ✅ “Commission collected” or “Vendor payable” / “Settlement paid”
  - ❌ “Vendor has given” → ✅ “Commission collected” / “Vendor payable”
  - ❌ “Pending amount” → ✅ “Vendor payable” / “Admin payable” / “Settlement pending”
- [ ] **Settlement vs Payment:** In admin UI, keep three concepts separate:
  - **Order** = what was bought
  - **Payment** = how money moved (Razorpay)
  - **Settlement** = Admin ↔ Vendor accounting (Vendor payable, Commission collected, Settlement pending)
- **Files:** Search `apps/web-admin` for the phrases above; update labels, tooltips, table headers, settlement detail page.

### 1.3 Razorpay only (no COD)
- [ ] **Web-customer:** Remove COD from checkout, payment page, orders API, trust badges (see ashok task P2).
- [ ] **Web-admin:** Remove COD from order create API, order detail/settlement UI, commission matrix; default to Razorpay only.
- [ ] **Shared:** Ensure one Razorpay account: same keys in Supabase Edge (razorpay, razorpay-webhook) and admin `.env`.
- **Why:** Single payment path; no settlement confusion.

### 1.4 Roles vs apps (guards only)
- [ ] **Web-customer:** Guard by “can shop” (e.g. any authenticated or anon for browse; auth for checkout).
- [ ] **Web-vendor:** Guard by “has vendor record” (and optionally `role = vendor`); reject admins/customers without vendor.
- [ ] **Web-admin:** Guard by `users.role = admin` only.
- [ ] Do **not** mix app entry with role logic (e.g. don’t assume “vendor app” = “vendor role” in a way that breaks multi-role users).
- **Why:** Prevents wrong-app access and bugs.

---

## Tier 2 – Web customer (must ship)

Do in this order. Details: `docs/ashok task/WORK-TO-100-PERCENT.md` and `TASK-FILE.md`.

### 2.1 Products visible
- [ ] **P1.1** DB has active products (is_active, is_deleted, stock).
- [ ] **P1.2** RLS: public can read active, non-deleted products.
- [ ] **P1.3** Products API and listing page same filters; test `/products`.

### 2.2 Checkout and payment
- [ ] **P2.1–P2.5** No COD; Razorpay only (checkout, payment page, orders API, trust badges, order detail legacy COD only).

### 2.3 Core flows (no design overhaul required to ship)
- [ ] Browse, search, cart, checkout, Razorpay, order history, addresses, login/signup/reset password.
- [ ] Optional later: P0 mobile-first Meesho/Lifestyle redesign (can follow Tier 4).

### 2.4 Optional before ship (if time)
- [ ] **P3** Branding: bright blue logo/primary.
- [ ] **P4** Account settings persistence (DB + API + settings page).
- [ ] **P5.1** Update `docs/web-customer/features.md`.

---

## Tier 3 – Web vendor (must ship)

Minimal list; no advanced features.

- [ ] **Login** (vendor auth; guard by vendor record).
- [ ] **Product CRUD** (create, edit, delete/soft delete, variants, images, stock).
- [ ] **Order list** (vendor’s orders only) + **order status update** (e.g. confirm, ship, deliver).
- [ ] **Basic store profile** (name, contact, address; no subscription/analytics).
- [ ] **No** advanced analytics, no vendor team/members for ship.

---

## Tier 4 – Web admin (must ship)

### 4.1 Access and payments
- [ ] **Login** (admin only; role check).
- [ ] **Razorpay only:** Order create API rejects COD; only Razorpay payment links; same keys as web-customer/Edge.
- [ ] **Settlement wording:** Use “Vendor payable”, “Commission collected”, “Settlement pending” (Tier 1.2).

### 4.2 Core admin features
- [ ] **Vendors:** List, approve/suspend, view detail (no reward/wallet UI for ship).
- [ ] **Categories:** CRUD, hierarchy, image upload.
- [ ] **Platform banners:** CRUD, link to category/product, on/off (simple scheduling only).
- [ ] **Orders:** List all, detail view; filters by status/vendor/date.
- [ ] **Settlement summary:** Simple numbers (e.g. Vendor payable, Commission collected, Settlement pending) + **manual settlement mark** (e.g. mark as settled, add reference).
- [ ] **Products (admin):** List all products by vendor (filter by vendor, search); view product detail (read-only). Add “Products” in sidebar; reuse `GET /api/products`, add detail API if missing.

### 4.3 Do not build for ship
- Reward rules & wallets (stub or hide in nav).
- Promotions engine (stub or hide).
- Advanced analytics.
- Vendor team/members.
- Complex audit logs.
- Multiple banner scheduling layers.

---

## Tier 5 – Polish and docs (after Tier 1–4)

- [ ] **Web-customer:** P0 mobile-first redesign (Meesho/Lifestyle) if not done in 2.3.
- [ ] **Web-customer:** P3 branding, P4 settings persistence, P5 docs (if deferred from 2.4).
- [ ] **Docs:** Env vars (Razorpay keys for admin + Edge); RAZORPAY_WEBHOOK_SETUP; ship checklist.
- [ ] **Optional:** Wishlist sync on login; empty state on product listing.

---

## Tier 6 – Defer (post-ship)

- Reward rules & wallets.
- Promotions engine.
- Advanced analytics (vendor/admin).
- Vendor members/team.
- Complex audit logs.
- Multiple banner scheduling.
- Mobile apps (unless already in scope).

---

## Summary checklist (copy for standup)

**Tier 1 – Critical**
- [ ] 1.1 One order = one vendor (checkout split)
- [ ] 1.2 Naming (Commission collected, Vendor payable, Settlement pending)
- [ ] 1.3 Razorpay only (customer + admin)
- [ ] 1.4 App guards (customer / vendor / admin)

**Tier 2 – Web customer**
- [ ] 2.1 Products visible (DB, RLS, API/page)
- [ ] 2.2 No COD, Razorpay only
- [ ] 2.3 Core flows working
- [ ] 2.4 Optional: branding, settings, features doc

**Tier 3 – Web vendor**
- [ ] Login, Product CRUD, Order list + status, Store profile

**Tier 4 – Web admin**
- [ ] 4.1 Admin login, Razorpay only, settlement naming
- [ ] 4.2 Vendors, Categories, Banners, Orders, Settlement summary + manual mark, Products list/detail
- [ ] 4.3 Stub/hide: rewards, promotions, analytics, members, audit, complex banners

**Tier 5 – Polish**
- [ ] Mobile-first (if not done), branding, settings, docs

**Tier 6 – Defer**
- [ ] Rewards, promotions, advanced analytics, members, audit, complex scheduling, mobile

---

## References

| Doc | Purpose |
|-----|--------|
| `docs/ashok task/TASK-FILE.md` | Web-customer task checklist |
| `docs/ashok task/WORK-TO-100-PERCENT.md` | Web-customer full task list |
| `docs/ashok task/DESIGN-BRIEF-MOBILE-FIRST-MEESHO-LIFESTYLE.md` | Customer design direction |
| `docs/RAZORPAY_WEBHOOK_SETUP.md` | Razorpay + webhook setup |
| `docs/setup/environment-variables.md` | Env vars (add admin Razorpay keys) |

---

**When Tier 1–4 are done and Tier 5 polished, the platform is ready to ship.**
