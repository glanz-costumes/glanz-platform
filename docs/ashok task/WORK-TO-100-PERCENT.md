# Web Customer – Work to 100% (Developer: Ashok)

This document lists **all remaining work** for the **web-customer** app in **priority order**. Complete each section in order so the customer site reaches 100% for the listed modules.

**App location:** `apps/web-customer/`  
**Last updated:** February 2025

---

## Design decision (do first)

**Mobile-first, Meesho + Lifestyle style for a dress/costume shop.**

Full design brief: **[DESIGN-BRIEF-MOBILE-FIRST-MEESHO-LIFESTYLE.md](./DESIGN-BRIEF-MOBILE-FIRST-MEESHO-LIFESTYLE.md)**

Implement the design changes in **P0** below before or in parallel with functional fixes (P1–P5).

---

## Priority overview

| Priority | Focus | Impact |
|----------|--------|--------|
| **P0** | Mobile-first Meesho/Lifestyle redesign (dress/costume shop) | Look, feel, and UX of the entire app |
| **P1** | Products not loading on user side | Users cannot shop until fixed |
| **P2** | Online payment only (remove COD) | Business rule |
| **P3** | Branding: Glanz logo bright blue | Brand consistency |
| **P4** | Account settings persistence | Feature completion |
| **P5** | Docs and polish | Clarity and minor fixes |

---

## P0 – Mobile-first design (Meesho + Lifestyle style)

**Goal:** App looks and behaves like Meesho + Lifestyle, mobile-first, for a dress/costume shop. Follow [DESIGN-BRIEF-MOBILE-FIRST-MEESHO-LIFESTYLE.md](./DESIGN-BRIEF-MOBILE-FIRST-MEESHO-LIFESTYLE.md).

### Task P0.1 – Layout and breakpoints
- [ ] Ensure mobile is default (no prefix); use `sm:`, `md:`, `lg:` for larger screens. No critical content desktop-only.
- [ ] Main layout: sticky header (compact), main content, bottom nav on mobile; footer. Bottom nav hidden or adapted on `lg` if desired.
- [ ] Files: `apps/web-customer/src/app/(main)/layout.tsx`, global styles, any layout wrappers.

**Acceptance:** 375px viewport shows full experience; bottom nav visible on mobile.

### Task P0.2 – Home page
- [ ] Hero carousel with mobile image support; full-width on mobile.
- [ ] Deal/offer strip or banners after hero (e.g. “Under ₹999”, “New Arrivals”).
- [ ] Category tiles with images (horizontal scroll or 2x2 grid on mobile); tap → product listing with category filter.
- [ ] New Arrivals: 2-column product grid on mobile.
- [ ] Best Sellers / Trending section (same 2-col grid).
- [ ] Trust badges (delivery, returns, secure payment) near bottom.
- [ ] File: `apps/web-customer/src/app/(main)/page.tsx` and related components (HeroBanner, CategoryGrid, ProductGrid, TrustBadges, etc.).

**Acceptance:** Home matches design brief: hero → deals → categories → product sections → trust.

### Task P0.3 – Header (mobile-first)
- [ ] Sticky; minimal height. Logo, search (icon that opens full-screen search or inline bar), wishlist, cart, account.
- [ ] Touch targets ≥ 44px. Optional: category link or dropdown.
- [ ] File: `apps/web-customer/src/components/header.tsx`.

**Acceptance:** Header works on mobile; search and icons accessible.

### Task P0.4 – Bottom navigation
- [ ] Fixed at bottom on mobile. Items: Home, Categories, Cart, Orders, Account (or as per brief).
- [ ] Active state clear; badges for cart count if needed.
- [ ] File: `apps/web-customer/src/components/bottom-navbar.tsx`.

**Acceptance:** Bottom nav is primary nav on mobile; all items work.

### Task P0.5 – Categories page
- [ ] Grid or list of categories with images; tap → `/products?category=<slug>` (no extra catalog step).
- [ ] File: `apps/web-customer/src/app/(main)/categories/page.tsx` and category components.

**Acceptance:** Categories open product listing directly.

### Task P0.6 – Product listing
- [ ] Filters in drawer/sheet on mobile (category, price, size, colour, etc.); sort option.
- [ ] 2-column product grid on mobile; card: image, name, price, discount %.
- [ ] Infinite scroll or “Load more”.
- [ ] Files: `apps/web-customer/src/app/(main)/products/page.tsx`, product-listing.tsx, filter-sidebar.tsx, product-card.tsx.

**Acceptance:** Listing is mobile-first; filters and grid match Meesho/Lifestyle.

### Task P0.7 – Product detail
- [ ] Image gallery (swipe on mobile); title, price, variants (size/colour), Add to cart / Buy now.
- [ ] Sticky or fixed CTA bar on mobile. Description, seller info below.
- [ ] File: `apps/web-customer/src/app/(main)/products/[slug]/page.tsx` and product-details-content.tsx.

**Acceptance:** Detail page is thumb-friendly; CTAs clear.

### Task P0.8 – Cart and checkout
- [ ] Cart: list, quantity, total; sticky “Proceed” button. Simple layout.
- [ ] Checkout: address → summary → payment; minimal steps; large primary button.
- [ ] Files: cart page, CheckoutContent.tsx, PaymentContent.tsx.

**Acceptance:** Cart and checkout feel focused and mobile-first.

### Task P0.9 – Account and orders
- [ ] Account: Orders, Addresses, Profile, Settings, Wishlist. List or cards; large tap targets.
- [ ] Orders list and detail readable on mobile.
- [ ] Files: account layout, orders pages.

**Acceptance:** Account and orders are easy to use on mobile.

---

## P1 – Fix products not loading (user side)

**Goal:** Customers can see product listing, search, and detail pages with real data.

### Task P1.1 – Verify database has products
- [ ] In Supabase: `SELECT id, name, is_active, is_deleted, total_stock FROM products LIMIT 20;`
- [ ] Ensure some rows have `is_active = true`, `is_deleted = false`, and (if in-stock only) at least one variant with `stock_quantity > 0`, `is_available = true`.
- [ ] If none: add test products via vendor app or seed.

**Acceptance:** DB returns active, non-deleted products (and stock if using in-stock filter).

### Task P1.2 – Ensure RLS allows public to read active products
- [ ] Check `supabase/migrations/20250101000001_rls_policies.sql`: policy "Public can view active products" with `USING (is_active = true)`.
- [ ] If schema has `is_deleted`, add migration so policy also requires `is_deleted = false`.
- [ ] Apply migrations; confirm anon can SELECT active, non-deleted products.

**Acceptance:** Anonymous users can read active, non-deleted products.

### Task P1.3 – Confirm products API and page use same filters
- [ ] Page: `apps/web-customer/src/app/(main)/products/page.tsx` uses `getProducts(supabase, productParams)`.
- [ ] API: `apps/web-customer/src/app/api/products/route.ts` uses `is_active`, `is_deleted`, stock filter.
- [ ] Service: `apps/web-customer/src/services/products.ts` (getProducts) uses same filters.
- [ ] Test `/products` and `/products?include_out_of_stock=true`.

**Acceptance:** Listing and API return the same products; empty only when DB has no match.

---

## P2 – Online payment only (remove Cash on Delivery)

**Goal:** Only Razorpay (online); no COD.

### Task P2.1 – Checkout: remove COD, default Razorpay
- [ ] File: `apps/web-customer/src/app/(main)/checkout/CheckoutContent.tsx`
- [ ] Remove "Cash on Delivery" option; default `paymentMethod` to `PaymentGateway.RAZORPAY`; remove COD UI.

**Acceptance:** Checkout shows only online payment; default Razorpay.

### Task P2.2 – Payment page: online only
- [ ] File: `apps/web-customer/src/app/(main)/payment/PaymentContent.tsx`
- [ ] Remove `"cod"` from type and options; default to Razorpay; handlePlaceOrder always online.

**Acceptance:** Payment page only online; place order uses online gateway.

### Task P2.3 – Orders API: reject COD
- [ ] File: `apps/web-customer/src/app/api/orders/route.ts`
- [ ] If payment is COD, return 400: "Cash on delivery is not available. Please use online payment." Do not create COD orders.

**Acceptance:** API does not create new COD orders.

### Task P2.4 – Trust badges: remove COD
- [ ] File: `apps/web-customer/src/components/trust-badges.tsx`
- [ ] Remove or replace "Cash on Delivery" (e.g. "Secure Online Payment").

**Acceptance:** Homepage does not mention COD.

### Task P2.5 – Order detail: legacy COD only
- [ ] File: `apps/web-customer/src/app/(main)/orders/[id]/OrderDetailContent.tsx`
- [ ] Keep "Cash on Delivery" only for existing COD orders.

**Acceptance:** Old COD orders show correctly; no new COD.

---

## P3 – Branding: Glanz logo bright blue

**Goal:** One bright blue for primary and logo text.

### Task P3.1 – Primary color
- [ ] File: `apps/web-customer/src/app/globals.css` – set `--primary` to e.g. `#2563EB` or `#0EA5E9`.

### Task P3.2 – Header logo text
- [ ] File: `apps/web-customer/src/components/header.tsx` – replace `text-[#fb991a]` with `text-(--primary)` or same blue for "GLANZ" (mobile + desktop).

### Task P3.3 – Logo assets (optional)
- [ ] Replace `apps/web-customer/public/logo.png` and `logo.svg` with blue versions if needed.

### Task P3.4 – Footer and mobile menu
- [ ] Confirm `footer.tsx` and `mobile-menu.tsx` "Glanz" use `text-(--primary)`.

**Acceptance:** All Glanz text and primary UI use the new blue.

---

## P4 – Account settings persistence

**Goal:** Notification prefs in DB; load on login.

### Task P4.1 – Database
- [ ] Migration: create `user_settings` (user_id, email_notifications, sms_notifications, promotional_emails, updated_at); RLS for own row only.

### Task P4.2 – Settings API
- [ ] Create `apps/web-customer/src/app/api/account/settings/route.ts`: GET (settings or defaults), PATCH (upsert for current user).

### Task P4.3 – Settings page
- [ ] File: `apps/web-customer/src/app/account/settings/page.tsx` – load from GET, save via PATCH; remove localStorage and TODO.

**Acceptance:** Settings load and save via database.

---

## P5 – Documentation and polish

### Task P5.1 – Features doc
- [ ] File: `docs/web-customer/features.md` – mark Checkout, Order history, Wishlist done; add "Online payment only", "Mobile-first design" if desired.

### Task P5.2 – Optional: wishlist sync on login
- [ ] After login, call fetchWishlist/mergeLocalWithRemote in wishlist store or auth flow.

### Task P5.3 – Optional: empty state
- [ ] When products.length === 0, show clear message and link to clear filters or home.

---

## Checklist summary

**P0 – Design (mobile-first Meesho/Lifestyle)**
- [ ] P0.1 Layout and breakpoints
- [ ] P0.2 Home page
- [ ] P0.3 Header
- [ ] P0.4 Bottom nav
- [ ] P0.5 Categories page
- [ ] P0.6 Product listing
- [ ] P0.7 Product detail
- [ ] P0.8 Cart and checkout
- [ ] P0.9 Account and orders

**P1 – Products:** [ ] P1.1 [ ] P1.2 [ ] P1.3  
**P2 – No COD:** [ ] P2.1 [ ] P2.2 [ ] P2.3 [ ] P2.4 [ ] P2.5  
**P3 – Branding:** [ ] P3.1 [ ] P3.2 [ ] P3.3 [ ] P3.4  
**P4 – Settings:** [ ] P4.1 [ ] P4.2 [ ] P4.3  
**P5 – Docs & polish:** [ ] P5.1 [ ] P5.2 [ ] P5.3  

---

## Key files

| Area | Path |
|------|------|
| Design brief | `docs/ashok task/DESIGN-BRIEF-MOBILE-FIRST-MEESHO-LIFESTYLE.md` |
| Main layout | `apps/web-customer/src/app/(main)/layout.tsx` |
| Home | `apps/web-customer/src/app/(main)/page.tsx` |
| Header | `apps/web-customer/src/components/header.tsx` |
| Bottom nav | `apps/web-customer/src/components/bottom-navbar.tsx` |
| Products API | `apps/web-customer/src/app/api/products/route.ts` |
| Products service | `apps/web-customer/src/services/products.ts` |
| Products page | `apps/web-customer/src/app/(main)/products/page.tsx` |
| Checkout | `apps/web-customer/src/app/(main)/checkout/CheckoutContent.tsx` |
| Payment | `apps/web-customer/src/app/(main)/payment/PaymentContent.tsx` |
| Orders API | `apps/web-customer/src/app/api/orders/route.ts` |
| Trust badges | `apps/web-customer/src/components/trust-badges.tsx` |
| Globals CSS | `apps/web-customer/src/app/globals.css` |
| Settings page | `apps/web-customer/src/app/account/settings/page.tsx` |

---

**When all P0–P5 tasks are done, the web-customer app will be at 100% for this scope (mobile-first Meesho/Lifestyle design + functional completion).**
