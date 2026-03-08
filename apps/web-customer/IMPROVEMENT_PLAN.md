# Web-Customer: Improvement Plan & Feature Checklist

## 🎨 Design Principles

- **Theme**: Keep current blue theme (`#2e338e` - primary color)
- **Design Approach**: Mobile-first (most users are mobile)
- **UI Library**: Migrate to Shadcn UI components
- **User Experience**: Amazon/Flipkart-inspired features

---

## 📊 Missing Features & Data from Vendor/Admin Side

### 1. Vendor Data Not Fully Utilized

#### Currently Missing:
- ❌ **Vendor Store Ratings** - `vendor.rating_average` and `rating_count` exist but not prominently displayed
- ❌ **Vendor Store Banners** - `vendor_banners` table exists but not shown on vendor store pages
- ❌ **Vendor Business Information** - Business name, GST, contact details not shown
- ❌ **Vendor Subscription Badge** - Premium vendor indicators not displayed
- ❌ **Vendor Total Products Count** - `vendor.total_products` not shown
- ❌ **Vendor Total Orders** - `vendor.total_orders` not displayed
- ❌ **Vendor Store Description** - `vendor.description` not shown on store page
- ❌ **Vendor Store Logo** - `vendor.logo_url` not prominently displayed
- ❌ **Vendor Store Banner** - `vendor.banner_url` not used on store page

#### Partially Implemented:
- ⚠️ **Vendor Store Page** - Basic page exists but missing many features
- ⚠️ **Vendor Products** - Shown but not with vendor context

### 2. Admin/Platform Data Not Utilized

#### Currently Missing:
- ❌ **Platform Banners** - `banners` table exists but not fully integrated on homepage
- ❌ **Category Descriptions** - `category.description` not shown
- ❌ **Category Images** - `category.image_url` not prominently used
- ❌ **Featured Products** - `product.is_featured` flag exists but not used in filtering
- ❌ **Product View Count** - `product.view_count` tracked but not displayed
- ❌ **Product Order Count** - `product.order_count` not shown
- ❌ **Category Hierarchy** - `category.parent_id` exists but not used for breadcrumbs/navigation

### 3. Product Data Not Utilized

#### Currently Missing:
- ❌ **Product Short Description** - `product.short_description` not shown
- ❌ **Product Tags** - `product.tags` array not used for filtering/search
- ❌ **Product Theme** - `product.theme` array not used for filtering
- ❌ **Product Age Group** - `product.age_group` not prominently displayed
- ❌ **Product Gender** - `product.gender` not prominently displayed
- ❌ **Low Stock Indicator** - `product.low_stock_threshold` not used for urgency badges
- ❌ **Compare at Price** - `product.compare_at_price` shown but discount % not calculated
- ❌ **Product Meta Title/Description** - Used for SEO but not shown in UI

### 4. Review & Rating Data Not Utilized

#### Currently Missing:
- ❌ **Review Helpful Votes** - Not implemented
- ❌ **Review Images** - Review images not supported
- ❌ **Review Filtering** - Can't filter by rating (1-5 stars)
- ❌ **Review Sorting** - Can't sort by helpful, recent, highest rated
- ❌ **Review Response** - Vendor can't respond to reviews
- ❌ **Review Verification Badge** - "Verified Purchase" badge not shown
- ❌ **Rating Distribution** - Star rating breakdown not shown

---

## 🛒 Amazon/Flipkart-Inspired Features to Add

### 1. Recently Viewed Products ⭐ HIGH PRIORITY

**Status**: ❌ Not Implemented

**Implementation Plan**:
- Create `recently_viewed_products` table or use localStorage + sync with DB
- Track product views in `view-tracker.tsx` (already exists)
- Store in database for logged-in users
- Display "Recently Viewed" section on:
  - Homepage (below hero)
  - Product detail page (sidebar/bottom)
  - Account page
- Show last 10-20 viewed products
- Mobile: Horizontal scroll carousel
- Desktop: Grid with "View All" link

**Database Schema** (if needed):
```sql
CREATE TABLE recently_viewed_products (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    product_id UUID REFERENCES products(id),
    viewed_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, product_id)
);
```

**Components Needed**:
- `RecentlyViewedSection.tsx` - Homepage section
- `RecentlyViewedCarousel.tsx` - Product carousel
- `RecentlyViewedSidebar.tsx` - Sidebar widget
- API: `/api/recently-viewed` - GET/POST endpoints

### 2. Frequently Bought Together

**Status**: ❌ Not Implemented

**Implementation**:
- Analyze order data to find products frequently bought together
- Show on product detail page
- Display as "Frequently Bought Together" section
- Show bundle discount if applicable

**Components Needed**:
- `FrequentlyBoughtTogether.tsx`
- API: `/api/products/[slug]/frequently-bought-together`

### 3. Customers Who Bought This Also Bought

**Status**: ❌ Not Implemented

**Implementation**:
- Similar to "Frequently Bought Together" but based on customer purchase patterns
- Show on product detail page
- Algorithm: Find products bought by customers who bought this product

**Components Needed**:
- `CustomersAlsoBought.tsx`
- API: `/api/products/[slug]/customers-also-bought`

### 4. Product Recommendations

**Status**: ⚠️ Partially Implemented (Similar products by category)

**Enhancements Needed**:
- Personalized recommendations based on:
  - Purchase history
  - Browsing history
  - Wishlist items
  - Similar customer behavior
- Show on homepage: "Recommended for You"
- Show on product page: "You May Also Like" (enhance existing)
- Show in cart: "Complete the Look"

**Components Needed**:
- `PersonalizedRecommendations.tsx`
- `CompleteTheLook.tsx` - Cart recommendations
- API: `/api/recommendations` - Personalized recommendations

### 5. Price Drop Alerts

**Status**: ❌ Not Implemented

**Implementation**:
- Allow users to set price alerts for products
- Notify when price drops below threshold
- Show "Price Drop" badge on products
- Email/push notifications

**Database Schema**:
```sql
CREATE TABLE price_alerts (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    product_id UUID REFERENCES products(id),
    target_price DECIMAL,
    is_active BOOLEAN DEFAULT true,
    notified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Components Needed**:
- `PriceAlertButton.tsx` - On product page
- `PriceAlertsPage.tsx` - Account section
- API: `/api/price-alerts` - CRUD operations

### 6. Product Comparison

**Status**: ❌ Not Implemented

**Implementation**:
- Allow users to compare up to 3-4 products side-by-side
- Compare: Price, ratings, features, variants, vendor
- Show comparison table
- Mobile: Stacked comparison

**Components Needed**:
- `CompareButton.tsx` - Add to comparison
- `ComparisonPage.tsx` - Comparison view
- `ComparisonTable.tsx` - Side-by-side table
- Store: `use-comparison-store.ts`

### 7. Save for Later (Cart Enhancement)

**Status**: ❌ Not Implemented

**Implementation**:
- Move items from cart to "Save for Later"
- Show saved items in cart page
- Easy move back to cart
- Persist in database

**Database Schema**:
```sql
-- Add to existing cart_items table
ALTER TABLE cart_items ADD COLUMN is_saved_for_later BOOLEAN DEFAULT false;
```

**Components Needed**:
- `SaveForLaterButton.tsx`
- `SavedForLaterSection.tsx` - In cart page
- Update `cart-content.tsx`

### 8. Quick View / Quick Add

**Status**: ❌ Not Implemented

**Implementation**:
- Quick view modal on product hover/click
- Quick add to cart without leaving page
- Show product images, price, variants in modal
- Mobile: Bottom sheet

**Components Needed**:
- `QuickViewModal.tsx`
- `QuickViewSheet.tsx` - Mobile version
- Update `product-card.tsx` to trigger quick view

### 9. Product Questions & Answers (Q&A)

**Status**: ❌ Not Implemented

**Implementation**:
- Allow customers to ask questions about products
- Vendor/customers can answer
- Show on product detail page
- Search Q&A

**Database Schema**:
```sql
CREATE TABLE product_questions (
    id UUID PRIMARY KEY,
    product_id UUID REFERENCES products(id),
    user_id UUID REFERENCES users(id),
    question TEXT NOT NULL,
    answer TEXT,
    answered_by UUID REFERENCES users(id),
    answered_at TIMESTAMPTZ,
    is_helpful_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Components Needed**:
- `ProductQASection.tsx`
- `QuestionForm.tsx`
- `QuestionCard.tsx`
- API: `/api/products/[slug]/questions`

### 10. Stock Status & Availability

**Status**: ⚠️ Partially Implemented

**Enhancements Needed**:
- Show "Only X left in stock" urgency message
- Show "In stock" / "Out of stock" / "Backorder" status
- Show estimated restock date
- Show "Low stock" warning
- Show stock by location (if applicable)

**Components Needed**:
- Enhance `product-info.tsx` with better stock display
- `StockStatusBadge.tsx`
- `LowStockAlert.tsx`

### 11. Delivery Time Estimates

**Status**: ⚠️ Partially Implemented (basic)

**Enhancements Needed**:
- Show estimated delivery date on product page
- Show delivery time by pincode
- Show "Fast delivery" badge for quick shipping
- Show delivery options (Standard, Express, Same-day)
- Show delivery charges upfront

**Components Needed**:
- `DeliveryEstimator.tsx` - Pincode-based delivery
- `DeliveryOptions.tsx` - Show delivery choices
- `EstimatedDeliveryBadge.tsx`
- API: `/api/delivery/estimate`

### 12. Product Videos

**Status**: ❌ Not Implemented

**Implementation**:
- Allow vendors to upload product videos
- Show video on product detail page
- Video gallery (if multiple videos)
- Thumbnail preview

**Database Schema**:
```sql
-- Add to products table or create separate table
ALTER TABLE products ADD COLUMN video_urls TEXT[];
```

**Components Needed**:
- `ProductVideo.tsx`
- `VideoGallery.tsx`
- Update `product-gallery.tsx`

### 13. Size Guide / Fit Guide

**Status**: ❌ Not Implemented

**Implementation**:
- Show size chart for products
- Interactive size guide
- Fit recommendations based on body measurements
- "How to measure" guide

**Components Needed**:
- `SizeGuide.tsx` - Modal/sheet
- `SizeChart.tsx` - Table display
- `FitGuide.tsx` - Measurement guide

### 14. Product Bundles / Combo Offers

**Status**: ❌ Not Implemented

**Implementation**:
- Create product bundles (buy together, save X%)
- Show bundle discount
- "Complete the Look" bundles
- Vendor-created bundles

**Database Schema**:
```sql
CREATE TABLE product_bundles (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    discount_percentage DECIMAL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE product_bundle_items (
    id UUID PRIMARY KEY,
    bundle_id UUID REFERENCES product_bundles(id),
    product_id UUID REFERENCES products(id),
    quantity INT DEFAULT 1
);
```

**Components Needed**:
- `ProductBundle.tsx`
- `BundleCard.tsx`
- `BundleSelector.tsx`
- API: `/api/bundles`

### 15. Flash Sales / Limited Time Offers

**Status**: ❌ Not Implemented

**Implementation**:
- Time-limited offers
- Countdown timer
- "Ending Soon" badges
- Flash sale section on homepage

**Components Needed**:
- `FlashSaleSection.tsx`
- `CountdownTimer.tsx`
- `LimitedOfferBadge.tsx`
- Update banner system to support countdown

### 16. Gift Options

**Status**: ❌ Not Implemented

**Implementation**:
- Gift wrap option at checkout
- Gift message
- Gift receipt option
- "Buy as Gift" button

**Components Needed**:
- `GiftOptions.tsx` - Checkout component
- `GiftMessageForm.tsx`
- Update checkout flow

### 17. Product Filters Enhancement

**Status**: ⚠️ Basic filters exist

**Enhancements Needed**:
- More filter options:
  - Brand/Vendor filter
  - Rating filter (4+ stars, 3+ stars, etc.)
  - Discount filter (% off)
  - New arrivals filter
  - Featured products filter
- Filter chips (show active filters)
- Clear all filters
- Save filter preferences
- Mobile: Bottom sheet filter drawer

**Components Needed**:
- Enhance `filter-sidebar.tsx`
- `FilterChips.tsx` - Active filters display
- `FilterDrawer.tsx` - Mobile filter sheet

### 18. Search Enhancements

**Status**: ⚠️ Basic search exists

**Enhancements Needed**:
- Search suggestions with images
- Recent searches
- Popular searches
- Search filters (category, price, rating)
- Voice search (future)
- Image search (future)
- Search history

**Components Needed**:
- Enhance `header.tsx` search
- `SearchSuggestions.tsx` - Enhanced dropdown
- `RecentSearches.tsx`
- `PopularSearches.tsx`
- `SearchHistory.tsx`

### 19. Order Tracking Enhancements

**Status**: ⚠️ Basic tracking exists

**Enhancements Needed**:
- Real-time tracking updates
- Map view of delivery location
- Delivery timeline visualization
- SMS/Email notifications
- Delivery person contact
- Reschedule delivery option

**Components Needed**:
- `OrderTrackingMap.tsx`
- `DeliveryTimeline.tsx`
- `TrackingUpdates.tsx`
- Enhance `OrderDetailContent.tsx`

### 20. Return & Refund Management

**Status**: ⚠️ Basic return flow exists

**Enhancements Needed**:
- Return request form
- Return status tracking
- Refund timeline
- Return pickup scheduling
- Return reason categories
- Return policy display

**Components Needed**:
- `ReturnRequestForm.tsx`
- `ReturnStatusTracker.tsx`
- `ReturnPolicy.tsx`
- API: `/api/orders/[id]/return`

### 21. Customer Support Chat

**Status**: ❌ Not Implemented

**Implementation**:
- Live chat support
- Chat history
- FAQ chatbot
- Support tickets

**Components Needed**:
- `SupportChat.tsx` - Chat widget
- `ChatHistory.tsx`
- `SupportTickets.tsx`
- Integration with support system

### 22. Social Proof Enhancements

**Status**: ⚠️ Basic reviews exist

**Enhancements Needed**:
- "X people bought this in last 24 hours"
- "X people viewing this now"
- "Trending" badges
- "Best Seller" badges
- "New Arrival" badges
- "Limited Stock" urgency

**Components Needed**:
- `SocialProofBadge.tsx`
- `LiveActivityIndicator.tsx`
- Enhance `product-card.tsx`

### 23. Wishlist Enhancements

**Status**: ⚠️ Basic wishlist exists

**Enhancements Needed**:
- Wishlist sharing
- Multiple wishlists (e.g., "Birthday", "Wedding")
- Wishlist notes
- Price drop notifications for wishlist items
- Move to cart from wishlist

**Components Needed**:
- `WishlistShare.tsx`
- `MultipleWishlists.tsx`
- `WishlistNotes.tsx`
- Enhance `wishlist/page.tsx`

### 24. Notifications System

**Status**: ❌ Not Implemented

**Implementation**:
- In-app notifications
- Browser push notifications
- Email notifications
- SMS notifications (optional)
- Notification preferences

**Components Needed**:
- `NotificationCenter.tsx` - Dropdown/bell icon
- `NotificationPreferences.tsx`
- `NotificationBadge.tsx`
- API: `/api/notifications`

### 25. Loyalty Points / Rewards

**Status**: ❌ Not Implemented

**Implementation**:
- Earn points on purchases
- Redeem points for discounts
- Points history
- Referral program

**Database Schema**:
```sql
CREATE TABLE loyalty_points (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    points INT DEFAULT 0,
    earned_points INT DEFAULT 0,
    redeemed_points INT DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE loyalty_transactions (
    id UUID PRIMARY KEY,
    user_id UUID REFERENCES users(id),
    points INT NOT NULL,
    type TEXT, -- 'earned', 'redeemed', 'expired'
    order_id UUID REFERENCES orders(id),
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**Components Needed**:
- `LoyaltyPointsDisplay.tsx`
- `PointsHistory.tsx`
- `ReferralProgram.tsx`
- API: `/api/loyalty`

---

## 🎨 Mobile-First Design Improvements

### 1. Navigation Enhancements
- [ ] Sticky header with search (mobile)
- [ ] Bottom navigation bar (already exists, enhance)
- [ ] Swipe gestures for navigation
- [ ] Pull-to-refresh on listings
- [ ] Infinite scroll optimization

### 2. Product Display
- [ ] Larger product images on mobile
- [ ] Swipeable product gallery
- [ ] Quick action buttons (Add to Cart, Wishlist)
- [ ] Sticky add to cart button (mobile)
- [ ] Product image zoom (pinch-to-zoom)

### 3. Cart & Checkout
- [ ] Simplified checkout flow (mobile)
- [ ] One-page checkout option
- [ ] Auto-fill address from saved
- [ ] Quick payment methods
- [ ] Mobile-optimized payment UI

### 4. Performance
- [ ] Image lazy loading
- [ ] Progressive image loading
- [ ] Skeleton loaders
- [ ] Optimized bundle size
- [ ] Service worker for offline support

### 5. Touch Interactions
- [ ] Swipe to add to cart
- [ ] Swipe to remove from cart
- [ ] Long press for quick actions
- [ ] Haptic feedback (where supported)
- [ ] Touch-friendly button sizes (min 44x44px)

---

## 📋 Implementation Checklist

### Phase 1: Foundation & Critical Features (Weeks 1-2)

#### Design System Setup
- [ ] Install and configure Shadcn UI
- [ ] Set up theme with blue color (#2e338e)
- [ ] Create mobile-first component library
- [ ] Set up design tokens

#### Recently Viewed Products
- [ ] Create database table (if needed)
- [ ] Update view tracker to save to DB
- [ ] Create API endpoints
- [ ] Create RecentlyViewedSection component
- [ ] Add to homepage
- [ ] Add to product detail page
- [ ] Add to account page

#### Vendor Data Utilization
- [ ] Enhance vendor store page with all vendor data
- [ ] Display vendor ratings prominently
- [ ] Show vendor banners on store page
- [ ] Display vendor business information
- [ ] Add vendor subscription badges

#### Platform Banners
- [ ] Ensure banners are fully integrated on homepage
- [ ] Add banner carousel with proper mobile images
- [ ] Add banner click tracking

### Phase 2: E-commerce Core Features (Weeks 3-4)

#### Product Recommendations
- [ ] Implement "Frequently Bought Together"
- [ ] Implement "Customers Also Bought"
- [ ] Enhance "You May Also Like" with ML
- [ ] Add personalized recommendations to homepage

#### Product Enhancements
- [ ] Add product comparison feature
- [ ] Add quick view modal
- [ ] Enhance stock status display
- [ ] Add delivery time estimates
- [ ] Add size guide

#### Cart & Checkout
- [ ] Add "Save for Later" feature
- [ ] Enhance cart UI (mobile-first)
- [ ] Add gift options
- [ ] Improve checkout flow

### Phase 3: Advanced Features (Weeks 5-6)

#### Social & Engagement
- [ ] Add product Q&A
- [ ] Enhance reviews with images
- [ ] Add review filtering and sorting
- [ ] Add social proof badges

#### Search & Discovery
- [ ] Enhance search with suggestions
- [ ] Add recent searches
- [ ] Add popular searches
- [ ] Improve filter system

#### Notifications
- [ ] Add price drop alerts
- [ ] Implement notification system
- [ ] Add in-app notifications
- [ ] Add browser push notifications

### Phase 4: Polish & Optimization (Weeks 7-8)

#### Performance
- [ ] Optimize images (WebP, lazy loading)
- [ ] Implement service worker
- [ ] Optimize bundle size
- [ ] Add skeleton loaders everywhere

#### Mobile Optimization
- [ ] Test all features on mobile
- [ ] Optimize touch interactions
- [ ] Add swipe gestures
- [ ] Improve mobile navigation

#### Analytics & Tracking
- [ ] Add product view tracking
- [ ] Add conversion tracking
- [ ] Add user behavior analytics
- [ ] Add A/B testing framework

---

## 🎯 Priority Matrix

### 🔴 High Priority (Must Have)
1. Recently Viewed Products
2. Vendor Data Utilization (store page enhancements)
3. Platform Banners Integration
4. Mobile-First Design Improvements
5. Product Recommendations (basic)
6. Search Enhancements
7. Stock Status Improvements

### 🟡 Medium Priority (Should Have)
1. Frequently Bought Together
2. Product Comparison
3. Quick View
4. Price Drop Alerts
5. Product Q&A
6. Save for Later
7. Delivery Time Estimates
8. Size Guide
9. Enhanced Filters
10. Social Proof Badges

### 🟢 Low Priority (Nice to Have)
1. Product Videos
2. Product Bundles
3. Flash Sales
4. Gift Options
5. Loyalty Points
6. Customer Support Chat
7. Multiple Wishlists
8. Referral Program

---

## 📱 Mobile-First Component Requirements

### Touch Targets
- Minimum 44x44px for all interactive elements
- Adequate spacing between touch targets (8px minimum)
- Large, clear buttons for primary actions

### Typography
- Minimum 16px font size for body text
- Clear hierarchy with proper font weights
- Readable line heights (1.5-1.6)

### Layout
- Single column layout on mobile
- Proper use of white space
- Sticky headers/footers where appropriate
- Bottom navigation for easy thumb access

### Performance
- Fast initial load (< 3 seconds)
- Smooth scrolling (60fps)
- Optimized images (WebP, responsive sizes)
- Lazy loading for below-fold content

---

## 🎨 Theme Configuration

### Colors (Keep Current Blue)
```css
--primary: #2e338e;        /* Main brand blue */
--secondary: #da3d34;      /* Accent red */
--background: #eef1fb;     /* Light blue background */
--foreground: #171717;     /* Dark text */
```

### Shadcn Theme Setup
- Use blue as primary color
- Ensure mobile-first responsive design
- Maintain accessibility (WCAG 2.1 AA)
- Support dark mode (optional, future)

---

## 📊 Success Metrics

### User Engagement
- Time on site
- Pages per session
- Bounce rate
- Return visitor rate

### Conversion
- Add to cart rate
- Checkout completion rate
- Order value
- Repeat purchase rate

### Mobile Performance
- Mobile conversion rate
- Mobile page load time
- Mobile bounce rate
- Mobile user satisfaction

---

## 🚀 Next Steps

1. **Review this plan** with the team
2. **Prioritize features** based on business goals
3. **Set up Shadcn UI** with blue theme
4. **Start with Phase 1** (Foundation)
5. **Iterate based on user feedback**

---

*Last Updated: January 2025*
*Status: Planning Phase*
