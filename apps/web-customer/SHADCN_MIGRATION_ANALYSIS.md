# Web-Customer: Pages & Components Analysis for Shadcn Migration

## 📋 Overview

This document provides a comprehensive analysis of all pages and components in the `web-customer` application to plan the migration to Shadcn UI components.

---

## 📄 All Pages in Web-Customer

### Authentication Pages (`(auth)` route group)
1. **`/login`** - User login page
2. **`/signup`** - User registration page
3. **`/forgot-password`** - Password reset request page
4. **`/reset-password`** - Password reset form page
5. **`/verify-email`** - Email verification page

### Main Application Pages (`(main)` route group)
6. **`/`** (Homepage) - Landing page with hero, categories, featured products, etc.
7. **`/products`** - Product listing page with filters
8. **`/products/[slug]`** - Product detail page
9. **`/categories`** - All categories listing page
10. **`/category/[slug]`** - Category-specific product listing
11. **`/search`** - Search results page
12. **`/cart`** - Shopping cart page
13. **`/checkout`** - Checkout page
14. **`/payment`** - Payment processing page
15. **`/orders`** - Order history page
16. **`/orders/[id]`** - Individual order details page
17. **`/orders/[id]/confirmation`** - Order confirmation page
18. **`/wishlist`** - Wishlist page
19. **`/vendors/[slug]`** - Vendor profile/store page
20. **`/account`** - Account dashboard/home
21. **`/account/addresses`** - Address management page
22. **`/account/addresses/[id]`** - Add/Edit address page
23. **`/contact-us`** - Contact page
24. **`/privacy-policy`** - Privacy policy page
25. **`/terms-and-conditions`** - Terms and conditions page
26. **`/shipping-policy`** - Shipping policy page
27. **`/cancellation-refund`** - Cancellation & refund policy page

### Account Pages (separate route group)
28. **`/account/profile`** - User profile management
29. **`/account/orders`** - Order history (alternative route)
30. **`/account/settings`** - Account settings
31. **`/account/security`** - Security settings

### Auth Pages (alternative routes)
32. **`/auth/signin`** - Alternative signin route
33. **`/auth/signup`** - Alternative signup route

**Total: 33 pages**

---

## 🧩 Components Currently Used

### Layout Components
1. **`header.tsx`** - Main navigation header with search, cart, wishlist, account menu
2. **`footer.tsx`** - Site footer
3. **`mobile-bottom-nav.tsx`** - Mobile bottom navigation bar
4. **`mobile-menu.tsx`** - Mobile hamburger menu
5. **`mobile-search-bar.tsx`** - Mobile search bar component
6. **`utility-bar.tsx`** - Utility bar component
7. **`protected-route.tsx`** - Route protection wrapper

### Product Components
8. **`product-card.tsx`** - Product card for listings
9. **`product-grid.tsx`** - Grid layout for products
10. **`product-carousel.tsx`** - Product carousel/slider
11. **`product-gallery.tsx`** - Product image gallery
12. **`product-info.tsx`** - Product information display
13. **`product-variants.tsx`** - Product variant selector
14. **`product-skeleton.tsx`** - Product loading skeleton
15. **`filter-sidebar.tsx`** - Product filter sidebar
16. **`seller-info.tsx`** - Vendor/seller information display

### Category Components
17. **`category-card.tsx`** - Category card component
18. **`category-grid.tsx`** - Category grid layout
19. **`category-icons-row.tsx`** - Category icons row

### Home Page Components (`home/` directory)
20. **`hero-banner.tsx`** - Hero banner section
21. **`visual-category-card.tsx`** - Visual category card
22. **`vendor-card.tsx`** - Vendor card component
23. **`review-card.tsx`** - Customer review card
24. **`sections/hero-section.tsx`** - Hero section wrapper
25. **`sections/categories-section.tsx`** - Categories section
26. **`sections/promotions-section.tsx`** - Promotions/deals section
27. **`sections/featured-products-section.tsx`** - Featured products section
28. **`sections/trending-section.tsx`** - Trending products section
29. **`sections/new-arrivals-section.tsx`** - New arrivals section
30. **`sections/best-sellers-section.tsx`** - Best sellers section
31. **`sections/reviews-section.tsx`** - Reviews section

### Cart & Checkout Components
32. **`cart-content.tsx`** - Cart page content
33. **`CheckoutContent.tsx`** - Checkout page content
34. **`PaymentContent.tsx`** - Payment page content

### Order Components
35. **`order-item-card.tsx`** - Order item display card
36. **`OrdersContent.tsx`** - Orders listing content
37. **`OrderDetailContent.tsx`** - Order detail page content

### Review Components
38. **`review-form.tsx`** - Product review form
39. **`reviews-section.tsx`** - Reviews display section
40. **`ReviewForm.tsx`** - Alternative review form component

### UI/Utility Components
41. **`toast.tsx`** - Toast notification component (using Sonner)
42. **`sign-out-confirmation-modal.tsx`** - Sign out confirmation modal
43. **`location-prompt.tsx`** - Location selection prompt
44. **`go-back-button.tsx`** - Go back navigation button
45. **`trust-badges.tsx`** - Trust badges display
46. **`promotional-banner.tsx`** - Promotional banner
47. **`lifestyle-promotional-banner.tsx`** - Lifestyle promotional banner
48. **`top-deals-section.tsx`** - Top deals section
49. **`newsletter-section.tsx`** - Newsletter subscription section
50. **`view-tracker.tsx`** - Product view tracker
51. **`auth-sync.tsx`** - Authentication sync component

**Total: 51 components**

---

## 📦 Current UI Libraries & Dependencies

### Primary UI Libraries
1. **`sonner`** (v2.0.7) - Toast notifications
   - Used extensively throughout the app for user feedback
   - Currently using `<Toaster />` component in root layout

2. **`lucide-react`** (v0.446.0) - Icon library
   - Used for all icons throughout the application
   - Icons used: Heart, ShoppingCart, Star, Eye, EyeOff, Trash2, Plus, Minus, ArrowRight, Loader2, X, Search, Filter, User, MapPin, Package, Award, Clock, Home, Grid, LogOut, ChevronRight, Check, Shield, Quote, Mail, Phone, etc.

3. **`@glanz/ui`** (internal package) - Custom UI components
   - Currently used in:
     - `product-gallery.tsx` - Uses Button, Badge components
     - `hero-banner.tsx` - Uses Button, Badge components
   - This is a shared UI package that may need to be replaced or migrated

4. **Tailwind CSS** (v4) - Styling framework
   - All components use Tailwind for styling
   - Custom CSS variables for theming (--primary, --background, --foreground)

### State Management
5. **`zustand`** (v5.0.9) - State management
   - Stores: auth, cart, categories, filter, toast, wishlist

### Data Fetching
6. **`@tanstack/react-query`** (v5.59.0) - Data fetching and caching

### Other Dependencies
7. **`next`** (v16.1.1) - Next.js framework
8. **`react`** (v19.2.3) - React library
9. **`date-fns`** (v4.1.0) - Date formatting

---

## 🎯 Components That Need Shadcn Migration

### High Priority (Core UI Components)
1. **Buttons** - Currently using custom styled buttons, need `Button` from shadcn
2. **Input Fields** - Forms use custom inputs, need `Input` from shadcn
3. **Modals/Dialogs** - `sign-out-confirmation-modal.tsx` needs `Dialog` from shadcn
4. **Dropdown Menus** - Header account menu needs `DropdownMenu` from shadcn
5. **Select/Dropdown** - Filter sidebar and forms need `Select` from shadcn
6. **Cards** - Product cards, category cards can use `Card` from shadcn
7. **Badges** - Status badges, discount badges need `Badge` from shadcn
8. **Skeleton Loaders** - `product-skeleton.tsx` can use `Skeleton` from shadcn
9. **Tabs** - Account pages can use `Tabs` from shadcn
10. **Form Components** - All forms need `Form`, `FormField`, `FormLabel`, etc. from shadcn

### Medium Priority (Enhanced UX)
11. **Sheet/Drawer** - Mobile address drawer in header can use `Sheet` from shadcn
12. **Popover** - Search suggestions dropdown can use `Popover` from shadcn
13. **Tooltip** - Icon buttons can use `Tooltip` from shadcn
14. **Alert** - Error messages, notifications can use `Alert` from shadcn
15. **Separator** - Section dividers can use `Separator` from shadcn
16. **Avatar** - User profile images can use `Avatar` from shadcn
17. **Checkbox** - Filter checkboxes can use `Checkbox` from shadcn
18. **Radio Group** - Variant selection can use `RadioGroup` from shadcn
19. **Slider** - Price range filter can use `Slider` from shadcn
20. **Accordion** - FAQ sections, collapsible filters can use `Accordion` from shadcn

### Low Priority (Nice to Have)
21. **Carousel** - Product carousels can use `Carousel` from shadcn
22. **Command** - Search command palette can use `Command` from shadcn
23. **Pagination** - Product listing pagination can use `Pagination` from shadcn
24. **Progress** - Loading states can use `Progress` from shadcn
25. **ScrollArea** - Scrollable sections can use `ScrollArea` from shadcn
26. **Switch** - Toggle switches can use `Switch` from shadcn
27. **Table** - Order history tables can use `Table` from shadcn
28. **Textarea** - Review forms can use `Textarea` from shadcn

---

## 📝 Migration Strategy Recommendations

### Phase 1: Foundation (Week 1)
- Install and configure Shadcn UI
- Set up theme configuration
- Replace `@glanz/ui` Button and Badge components
- Migrate basic form inputs

### Phase 2: Core Components (Week 2)
- Migrate all buttons to shadcn Button
- Migrate all inputs to shadcn Input
- Migrate modals to shadcn Dialog
- Migrate dropdowns to shadcn DropdownMenu
- Migrate cards to shadcn Card

### Phase 3: Enhanced Components (Week 3)
- Migrate filters to shadcn Select, Checkbox, RadioGroup, Slider
- Migrate mobile drawers to shadcn Sheet
- Migrate tooltips and popovers
- Migrate skeleton loaders
- Migrate badges

### Phase 4: Advanced Components (Week 4)
- Migrate tables for order history
- Migrate carousels
- Migrate pagination
- Migrate accordions
- Final polish and testing

---

## 🔍 Key Files to Review

### Components Using Custom UI (Need Migration)
- `components/header.tsx` - Account dropdown, search suggestions
- `components/product-card.tsx` - Badges, buttons
- `components/sign-out-confirmation-modal.tsx` - Modal
- `components/product/filter-sidebar.tsx` - Filters, checkboxes
- `components/product/product-variants.tsx` - Radio groups, selects
- All form pages (login, signup, account pages) - Inputs, buttons
- `components/product/product-gallery.tsx` - Uses @glanz/ui Button, Badge
- `components/home/hero-banner.tsx` - Uses @glanz/ui Button, Badge

### Pages with Forms (Need Form Components)
- `app/(auth)/login/page.tsx`
- `app/(auth)/signup/page.tsx`
- `app/(auth)/reset-password/page.tsx`
- `app/(auth)/forgot-password/page.tsx`
- `app/(main)/account/page.tsx`
- `app/account/profile/page.tsx`
- `app/account/security/page.tsx`
- `app/(main)/account/addresses/page.tsx`
- `app/account/addresses/[id]/page.tsx`
- `app/(main)/checkout/CheckoutContent.tsx`
- `components/product/review-form.tsx`

---

## 📊 Statistics

- **Total Pages**: 33
- **Total Components**: 51
- **Components Using Custom UI**: ~35-40
- **Pages with Forms**: 11
- **Components Using @glanz/ui**: 2 (product-gallery, hero-banner)
- **Components Using Sonner**: ~20+
- **Components Using Lucide Icons**: ~40+

---

## ✅ Next Steps

1. Review this analysis document
2. Set up Shadcn UI in the project
3. Create a migration plan with priorities
4. Start with Phase 1 (Foundation)
5. Test each migration incrementally
6. Update documentation as components are migrated

---

*Last Updated: January 2025*
