# Task File – Web Customer to 100% (Ashok)

**Full details:** [WORK-TO-100-PERCENT.md](./WORK-TO-100-PERCENT.md)  
**Design brief:** [DESIGN-BRIEF-MOBILE-FIRST-MEESHO-LIFESTYLE.md](./DESIGN-BRIEF-MOBILE-FIRST-MEESHO-LIFESTYLE.md)

Tick each box when done. Order: P0 → P1 → P2 → P3 → P4 → P5.

---

## P0 – Mobile-first design (Meesho + Lifestyle)

- [x] **P0.1** Layout and breakpoints (mobile default, sticky header, bottom nav)
- [x] **P0.2** Home page (hero, deals, category tiles, New Arrivals, Best Sellers, trust badges)
- [x] **P0.3** Header mobile-first (sticky, logo, search, wishlist, cart, account, 44px touch)
- [x] **P0.4** Bottom nav (Home, Categories, Cart, Orders, Account; fixed on mobile)
- [ ] **P0.5** Categories page (grid with images → product listing by category)
- [ ] **P0.6** Product listing (filter drawer, 2-col grid, infinite scroll / Load more)
- [ ] **P0.7** Product detail (gallery, variants, sticky CTA, Add to cart / Buy now)
- [ ] **P0.8** Cart and checkout (simple list, sticky Proceed; address → summary → payment)
- [ ] **P0.9** Account and orders (list/cards, large tap targets, mobile readable)

---

## P1 – Products not loading

- [ ] **P1.1** DB has active products (`is_active = true`, `is_deleted = false`, stock if needed)
- [ ] **P1.2** RLS: public can read active (and non-deleted) products
- [ ] **P1.3** Products API and page use same filters; test `/products` and `?include_out_of_stock=true`

---

## P2 – Online payment only (no COD)

- [ ] **P2.1** Checkout: remove COD, default Razorpay (`CheckoutContent.tsx`)
- [ ] **P2.2** Payment page: online only, no COD (`PaymentContent.tsx`)
- [ ] **P2.3** Orders API: reject COD with 400, do not create COD orders
- [ ] **P2.4** Trust badges: remove “Cash on Delivery” (`trust-badges.tsx`)
- [ ] **P2.5** Order detail: show “Cash on Delivery” only for existing COD orders

---

## P3 – Branding (bright blue)

- [ ] **P3.1** `globals.css`: set `--primary` to bright blue (e.g. `#2563EB`)
- [x] **P3.2** `header.tsx`: replace `text-[#fb991a]` with `text-(--primary)` for GLANZ
- [ ] **P3.3** (Optional) Replace `logo.png` / `logo.svg` with blue versions
- [ ] **P3.4** Footer and mobile menu: Glanz uses `text-(--primary)`

---

## P4 – Account settings persistence

- [ ] **P4.1** Migration: `user_settings` table + RLS (own row only)
- [ ] **P4.2** API: `GET` and `PATCH` `/api/account/settings`
- [ ] **P4.3** Settings page: load/save via API; remove localStorage and TODO

---

## P5 – Docs and polish

- [ ] **P5.1** `docs/web-customer/features.md`: mark Checkout, Order history, Wishlist done; add Online payment only, Mobile-first
- [ ] **P5.2** (Optional) Wishlist sync on login
- [ ] **P5.3** (Optional) Empty state when no products

---

**App:** `apps/web-customer/`
