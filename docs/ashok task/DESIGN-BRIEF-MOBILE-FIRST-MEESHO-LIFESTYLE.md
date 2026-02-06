# Design Brief: Mobile-First, Meesho + Lifestyle Style (Dress/Costume Shop)

**Decision:** The web-customer app will be redesigned to a **mobile-first** experience that matches **Meesho** and **Lifestyle** style, tailored for a **dress/costume shop**.

**Audience:** Customers shopping for costumes, ethnic wear, party wear, and accessories (India-focused, tier 2+ friendly).

**Last updated:** February 2025

---

## 1. Design direction summary

| Principle | Description |
|-----------|-------------|
| **Mobile-first** | Design and build for mobile viewport first; desktop is an enhancement. Breakpoints: base = mobile, then `sm` / `md` / `lg` for larger screens. |
| **Meesho-style** | Simplified discovery (products/categories upfront), sticky bottom nav, deal banners, product grid with max density, focused checkout, trust cues. |
| **Lifestyle-style** | Clean fashion-store feel: category tiles with images, hero carousels, "New Arrivals" / "Trending" sections, clear search and filters, wishlist/cart in header. |
| **Dress/costume shop** | Categories like Ethnic Wear, Party Wear, Accessories, Men/Women/Kids; product cards show image, price, discount; occasion-based filters where relevant. |

---

## 2. Reference behaviour (what to match)

### From Meesho
- **Bottom navigation** always visible on mobile: Home, Categories, Cart, Orders, Account (or similar). Primary way to move around the app.
- **Simplified discovery:** Home shows categories and products directly; avoid deep catalog trees (e.g. no mandatory Catalog → Category → Products). Prefer: Home → Product listing (by category/search) → Product detail.
- **Deal / offer banners** at top or after hero: "Under ₹999", "New Arrivals", "Top Picks", etc., with clear CTA.
- **Product grid:** 2 columns on mobile; compact cards (image, title, price, discount badge). More products above the fold.
- **Focused checkout:** Few steps; payment options clear; minimal friction (aligned with "next billion" users).
- **Trust:** Delivery date, returns, safe payment badges near footer or after product sections.

### From Lifestyle (fashion store)
- **Category tiles** with images and labels (e.g. Women, Men, Ethnic, Party Wear, Accessories). Horizontal scroll or 2x2 grid on mobile.
- **Hero carousel** with full-width banners; optional separate mobile image for better fit.
- **Sections:** "New Arrivals", "Best Sellers" or "Trending", "Offers" with clear headings.
- **Header:** Logo, search bar, wishlist icon, cart icon, account. Compact on mobile.
- **Product cards:** Large image, brand/name, price, strike-through original price if discount, "Add to bag" or "Buy now".
- **Filters:** Category, price range, size/colour where applicable; sheet or drawer on mobile.

---

## 3. Mobile-first layout rules

- **Breakpoint strategy:** Default (no prefix) = mobile (e.g. 320px–480px). Use `sm:`, `md:`, `lg:` for tablet and desktop. No desktop-only layouts that hide critical content on mobile.
- **Touch targets:** Buttons and nav items at least 44px height/width on mobile.
- **Bottom nav:** Fixed at bottom on mobile; can hide or adapt on `lg` (e.g. move to sidebar or top nav).
- **Header:** Sticky; minimal height; logo + search + icons. Search can be icon that opens full-screen search on mobile (Meesho-style) or inline bar (Lifestyle-style)—choose one and stick to it.
- **Content width:** Full-bleed for banners; contained (e.g. max-w) for product grids and text. Adequate padding (e.g. 16px) on sides.
- **Typography:** Readable on small screens; hierarchy clear (section titles, price, labels).

---

## 4. Pages / areas to align with this design

| Page / Area | Mobile-first + Meesho/Lifestyle changes |
|-------------|----------------------------------------|
| **Home** | Hero carousel (mobile image support) → Deal/offer strip → Category tiles (horizontal scroll or 2x2) → New Arrivals grid (2 cols) → Best Sellers / Trending → Trust badges / footer CTA. |
| **Header** | Logo, search (icon or bar), wishlist, cart, account. Sticky; compact. Optional: category dropdown or link to /categories. |
| **Bottom nav** | Home, Categories, Cart, Orders, Account. Visible on mobile only (or always if design choice). |
| **Categories** | List or grid of categories with images; tap goes to product listing with that category filter (no extra catalog step). |
| **Product listing** | Filters in drawer/sheet (category, price, size, etc.); sort; 2-col grid; infinite scroll or "Load more". Card: image, name, price, discount %. |
| **Product detail** | Image gallery (swipe), title, price, variants (size/colour), Add to cart / Buy now. Mobile-optimised CTA bar. |
| **Cart** | List of items, quantity, total; sticky "Proceed" button. Simple, focused. |
| **Checkout** | Address → Order summary → Payment (online only). Minimal steps; big primary button. |
| **Account** | Orders, Addresses, Profile, Settings, Wishlist. List or cards; easy tap targets. |

---

## 5. Dress/costume shop specifics

- **Categories (examples):** Women Ethnic, Men Ethnic, Party Wear, Kids, Accessories, New Arrivals, Offers. Names can match your taxonomy in DB.
- **Product card:** Show discount % if `compare_at_price` exists; "New" or "Bestseller" badge optional. Image-first; costume/outfit clearly visible.
- **Filters:** Category, Price range, Gender, Age group (if applicable), Size, Colour. Same as current but ensure mobile drawer/sheet.
- **Search:** Suggestions for products and categories; recent searches optional. Results open in product listing with search param.
- **Trust:** "Free delivery above ₹X", "Easy returns", "Secure payment" (e.g. Razorpay). Place near footer or after key sections.

---

## 6. Out of scope for this brief

- Backend or API changes (unless required for new sections).
- New features (e.g. live chat, virtual try-on) unless explicitly added to Ashok task list.
- Brand colours/logo (handled in WORK-TO-100-PERCENT.md P3).

---

## 7. Acceptance (design complete when)

- [ ] All main flows (home → listing → detail → cart → checkout) are usable and feel mobile-first on 375px width.
- [ ] Home has: hero, deal/offer strip, category tiles, at least one product section (e.g. New Arrivals) in 2-col grid.
- [ ] Bottom nav is present and correct on mobile; header is sticky and compact.
- [ ] Product listing has 2-col grid on mobile and filter/sort UI appropriate for touch.
- [ ] Product detail has clear CTAs and variant selection; no horizontal scroll issues.
- [ ] Overall look and behaviour are clearly inspired by Meesho + Lifestyle for a fashion/costume store.

---

## 8. References

- Meesho: app/website – bottom nav, discovery, deals, product grid, checkout.
- Lifestyle: website – category tiles, hero, New Arrivals / Trending, fashion product cards.
- Internal: `apps/web-customer/` – current Header, BottomNavbar, home sections, product listing, cart, checkout.

---

**This brief is the source of truth for the mobile-first Meesho/Lifestyle-style redesign. Implementation tasks are listed in WORK-TO-100-PERCENT.md under P0 (Design).**
