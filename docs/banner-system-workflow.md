# 🎨 Banner System - Workflow Documentation

> **Document Version:** 1.1  
> **Date:** January 3, 2026  
> **For:** Glanz Platform Development Team

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [System Architecture](#system-architecture)
3. [How It Works](#how-it-works)
4. [Current Approach (Phase 1)](#current-approach-phase-1)
5. [Vendor Banners](#vendor-banners) ⭐ NEW
6. [Future Approach (Phase 2)](#future-approach-phase-2)
7. [Important: About Discounts](#important-about-discounts)
8. [Banner Types & Best Practices](#banner-types--best-practices)
9. [Customer Side Integration Notes](#customer-side-integration-notes)
10. [FAQ](#faq)

---

## Overview

### What is the Banner System?

The Banner System allows **Super Admin** and **Vendors** to create promotional banners:
- **Super Admin** creates platform-wide banners for the homepage
- **Vendors** create store-specific banners for their own store page

These banners help highlight products, categories, or announcements to customers.

### Key Points

| Aspect | Description |
|--------|-------------|
| **Who creates platform banners?** | Super Admin only |
| **Who creates store banners?** | Vendors (for their own store page) |
| **Where do platform banners appear?** | Customer website homepage (Port 3000) |
| **Where do vendor banners appear?** | Vendor's store page on customer website |
| **Is it related to vendor products?** | Platform banners: No. Vendor banners: Yes, their products |

---

## System Architecture

### Simple Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    SUPER ADMIN PANEL                            │
│                    (Port 3002)                                   │
│                                                                  │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │                 BANNER MANAGEMENT                        │   │
│   │                                                          │   │
│   │   [+ Add Banner]                                        │   │
│   │                                                          │   │
│   │   📷 Upload Image                                        │   │
│   │   📝 Enter Title                                         │   │
│   │   🔗 Select Link (Category/Product/External)            │   │
│   │   📅 Set Start & End Date                               │   │
│   │   ✅ Activate/Deactivate                                │   │
│   │                                                          │   │
│   └─────────────────────────────────────────────────────────┘   │
│                              │                                   │
└──────────────────────────────┼───────────────────────────────────┘
                               │
                               │ Saves to Database
                               ▼
                    ┌──────────────────────┐
                    │    SUPABASE          │
                    │    (banners table)   │
                    └──────────┬───────────┘
                               │
                               │ Fetches Active Banners
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                    CUSTOMER WEBSITE                             │
│                    (Port 3000)                                   │
│                                                                  │
│   ┌─────────────────────────────────────────────────────────┐   │
│   │              HOMEPAGE HERO SECTION                       │   │
│   │                                                          │   │
│   │   ┌─────────────────────────────────────────────────┐   │   │
│   │   │                                                  │   │   │
│   │   │            🎭 DIWALI COLLECTION                  │   │   │
│   │   │            Explore Festival Costumes             │   │   │
│   │   │                                                  │   │   │
│   │   │               [Shop Now →]                       │   │   │
│   │   │                                                  │   │   │
│   │   └─────────────────────────────────────────────────┘   │   │
│   │                    ● ○ ○ ○                              │   │
│   │              (Multiple banners rotate)                   │   │
│   └─────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## How It Works

### Step-by-Step Workflow

```
Step 1                    Step 2                    Step 3
┌─────────────┐          ┌─────────────┐          ┌─────────────┐
│  Admin      │          │  Database   │          │  Customer   │
│  Creates    │ ──────►  │  Stores     │ ──────►  │  Sees       │
│  Banner     │          │  Banner     │          │  Banner     │
└─────────────┘          └─────────────┘          └─────────────┘

Details:                 Details:                 Details:
• Upload image           • Stores in             • Homepage loads
• Add title               'banners' table        • Fetches active
• Link to category       • Checks dates           banners
• Set dates              • Checks active         • Displays in
• Activate                 status                  carousel
```

### Admin Actions

| Action | Result |
|--------|--------|
| **Create Banner** | New banner added to system |
| **Upload Image** | Image stored in Supabase Storage |
| **Link to Category** | Banner click → Customer goes to category page |
| **Set Dates** | Banner auto-shows/hides based on dates |
| **Activate/Deactivate** | Instant show/hide on customer site |
| **Reorder** | Change display order in carousel |

---

## Current Approach (Phase 1)

### Simple Banner System

In Phase 1, we implement a **simple banner system** with the following features:

```
┌─────────────────────────────────────────────────────────────────┐
│                    PHASE 1: SIMPLE BANNERS                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ✅ What's Included:                                            │
│     • Create/Edit/Delete banners                                │
│     • Upload banner images                                      │
│     • Link to categories or products                            │
│     • Set active/inactive status                                │
│     • Set display order                                         │
│     • Set start & end dates                                     │
│                                                                  │
│  ❌ What's NOT Included:                                        │
│     • Discount campaigns                                        │
│     • Vendor participation                                      │
│     • Automatic product filtering                               │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### How to Use (For Admin)

1. **Go to:** Admin Panel → Banners
2. **Click:** "+ Add New Banner"
3. **Fill in:**
   - Title (e.g., "Diwali Collection")
   - Upload Image
   - Select Link Type:
     - Category (e.g., "Festival Costumes")
     - Product (specific product)
     - External URL
   - Set dates (optional)
4. **Save & Activate**

---

## Vendor Banners

### What are Vendor Banners?

Vendor banners are **store-specific banners** that vendors can create for their own store page. When a customer visits a specific vendor's store on the customer website, they see:
1. **Vendor's banners** (at the top of the store page)
2. **Vendor's products** (below the banners)

### Complete System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         BANNER SYSTEM OVERVIEW                              │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│   ┌─────────────────────┐         ┌─────────────────────┐                  │
│   │   SUPER ADMIN       │         │     VENDOR          │                  │
│   │   (Port 3002)       │         │   (Port 3001)       │                  │
│   │                     │         │                     │                  │
│   │  Creates PLATFORM   │         │  Creates STORE      │                  │
│   │  banners            │         │  banners            │                  │
│   └──────────┬──────────┘         └──────────┬──────────┘                  │
│              │                               │                              │
│              │                               │                              │
│              ▼                               ▼                              │
│   ┌──────────────────────────────────────────────────────┐                 │
│   │                    SUPABASE DATABASE                 │                 │
│   │                                                      │                 │
│   │  ┌────────────────┐      ┌─────────────────────┐    │                 │
│   │  │  banners       │      │  vendor_banners     │    │                 │
│   │  │  (platform)    │      │  (vendor-specific)  │    │                 │
│   │  │                │      │                     │    │                 │
│   │  │  vendor_id:    │      │  vendor_id: UUID    │    │                 │
│   │  │  NULL          │      │  (required)         │    │                 │
│   │  └────────────────┘      └─────────────────────┘    │                 │
│   └──────────────────────────────────────────────────────┘                 │
│              │                               │                              │
│              ▼                               ▼                              │
│   ┌──────────────────────────────────────────────────────────────────────┐ │
│   │                    CUSTOMER WEBSITE (Port 3000)                      │ │
│   │                                                                      │ │
│   │  ┌─────────────────────┐      ┌─────────────────────────────────┐   │ │
│   │  │     HOMEPAGE        │      │     VENDOR STORE PAGE           │   │ │
│   │  │                     │      │     /shop/[vendor-slug]          │   │ │
│   │  │  Shows: Platform    │      │                                  │   │ │
│   │  │  banners            │      │  Shows: Vendor banners           │   │ │
│   │  │                     │      │       + Vendor products          │   │ │
│   │  └─────────────────────┘      └─────────────────────────────────┘   │ │
│   └──────────────────────────────────────────────────────────────────────┘ │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Vendor Banner Workflow

```
Step 1                    Step 2                    Step 3
┌─────────────┐          ┌─────────────┐          ┌─────────────┐
│  Vendor     │          │  Database   │          │  Customer   │
│  Creates    │ ──────►  │  Stores     │ ──────►  │  Visits     │
│  Banner     │          │  Banner     │          │  Store      │
└─────────────┘          └─────────────┘          └─────────────┘
                          (with vendor_id)         (sees vendor's
                                                    banners only)
```

### Vendor Banner Features

| Feature | Description |
|---------|-------------|
| **Create Banner** | Vendors can add banners for their store |
| **Link to Products** | Can link to their OWN products only |
| **Link to Categories** | Can link to categories (filtered to their products) |
| **Scheduling** | Set start/end dates |
| **Ordering** | Control display order |
| **Limit** | Max 3-5 active banners per vendor (recommended) |

### Key Differences: Platform vs Vendor Banners

| Aspect | Platform Banners | Vendor Banners |
|--------|-----------------|----------------|
| **Created by** | Super Admin | Vendor |
| **Shows on** | Homepage | Vendor store page |
| **Can link to** | Any category/product/vendor | Own products only |
| **Purpose** | Platform marketing | Store promotion |
| **Visibility** | All customers | Customers visiting that store |

### How to Use (For Vendors)

1. **Go to:** Vendor Panel → Banners (or Store Settings → Banners)
2. **Click:** "+ Add Banner"
3. **Fill in:**
   - Title (e.g., "New Arrivals")
   - Upload Image
   - Select Link Type:
     - Product (from their products)
     - Category (shows their products in that category)
     - None (just display)
   - Set dates (optional)
4. **Save & Activate**

---

## Future Approach (Phase 2)

### Hybrid System with Campaigns

```
┌─────────────────────────────────────────────────────────────────┐
│                    PHASE 2: HYBRID APPROACH                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  SIMPLE BANNERS (from Phase 1)                                  │
│     • General announcements                                     │
│     • Category promotions                                       │
│     • New arrivals                                              │
│                                                                  │
│  + CAMPAIGN BANNERS (New Feature)                               │
│     • Sale events with actual discounts                         │
│     • Vendors opt-in with their products                        │
│     • Only discounted products shown                            │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Campaign Workflow (Phase 2)

> **Note:** Approval is **automatic** when vendors meet the campaign conditions. This scales to 1000+ vendors without manual work.

```
                    ADMIN                         VENDOR
                      │                             │
Step 1:  Creates Campaign ────────────────────────►│
         "Diwali Sale 2026"                        │
         Min discount: 10%                          │
         Dates: Oct 15-25                           │
         Auto-approve: ✅ ON                        │
                                                    │
                      │◄──────────────────────────── Step 2:
                      │              Vendor sees invitation
                      │              "Join Diwali Sale"
                      │                             │
                      │                             │
                      │◄──────────────────────────── Step 3:
                      │              Vendor opts-in products
                      │              Sets discount % (≥ 10%)
                      │                             │
         ┌────────────┴────────────┐                │
         │  SYSTEM AUTO-CHECKS:    │                │
         │  ✓ Discount ≥ minimum?  │                │
         │  ✓ Product active?      │                │
         │  ✓ Vendor in good       │                │
         │    standing?            │                │
         └────────────┬────────────┘                │
                      │                             │
Step 4:  Auto-approved ────────────────────────────►│
         (or rejected if                            │
          conditions not met)                       │
                      │                             │
                      ▼                             ▼
            ┌─────────────────────────────────────────┐
            │           CUSTOMER SEES                 │
            │    Banner: "Diwali Sale - Up to 50%"   │
            │    Shows ONLY auto-approved products    │
            └─────────────────────────────────────────┘
```

---

## Important: About Discounts

### ⚠️ Key Question: Do Banners Require Discounts?

**Answer: NO, not in Phase 1.**

### Understanding the Difference

| Banner Type | Discount Required? | Example |
|-------------|-------------------|---------|
| **Category Banner** | ❌ No | "Explore Wedding Collection" |
| **Announcement Banner** | ❌ No | "New Arrivals This Week" |
| **Festival Banner** | ❌ No | "Diwali Costumes Now Available" |
| **Sale Banner** | ✅ Yes (Phase 2) | "Diwali Sale - 50% Off" |

### Best Practice: Choose Your Words Carefully

```
┌─────────────────────────────────────────────────────────────────┐
│  ✅ SAFE BANNER TEXTS (No discount promise)                     │
├─────────────────────────────────────────────────────────────────┤
│  • "Explore Diwali Collection"                                  │
│  • "Wedding Season is Here"                                     │
│  • "New School Costumes"                                        │
│  • "Festival Wear Now Live"                                     │
│  • "Dance Costumes Collection"                                  │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  ⚠️ AVOID THESE (Unless you have confirmed discounts)          │
├─────────────────────────────────────────────────────────────────┤
│  • "50% Off Sale"                                               │
│  • "Biggest Discount Ever"                                      │
│  • "Flat 30% Off"                                               │
│  • "Special Price Today"                                        │
└─────────────────────────────────────────────────────────────────┘
```

### Why This Matters

If you create a banner saying "50% OFF" but vendors haven't added discounts:
- ❌ Customers will be disappointed
- ❌ Trust in platform decreases
- ❌ Could be considered false advertising

---

## Banner Types & Best Practices

### Recommended Banner Categories

```
┌─────────────────────────────────────────────────────────────────┐
│                    BANNER TYPES FOR GLANZ                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  1️⃣ CATEGORY BANNERS                                           │
│     Purpose: Highlight product categories                       │
│     Example: "School Costumes" → Links to school category       │
│     When: Start of school season                                │
│                                                                  │
│  2️⃣ EVENT BANNERS                                              │
│     Purpose: Promote seasonal collections                       │
│     Example: "Onam Collection" → Links to festival category     │
│     When: Before major festivals                                │
│                                                                  │
│  3️⃣ NEW ARRIVALS                                               │
│     Purpose: Showcase new products                              │
│     Example: "Just Landed" → Links to newest products           │
│     When: After vendors add new stock                           │
│                                                                  │
│  4️⃣ FEATURED VENDORS                                           │
│     Purpose: Highlight top sellers                              │
│     Example: "Top Rated Shops" → Links to vendor collection     │
│     When: To promote quality vendors                            │
│                                                                  │
│  5️⃣ ANNOUNCEMENTS                                              │
│     Purpose: Platform news                                      │
│     Example: "Free Shipping Above ₹500"                         │
│     When: Special offers or news                                │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

### Banner Image Guidelines

| Aspect | Recommendation |
|--------|---------------|
| **Size** | 1920 x 600 pixels (desktop) |
| **Format** | JPG or WebP (smaller file size) |
| **File Size** | Max 500KB |
| **Text on Image** | Keep minimal, use banner title field |
| **Mobile** | System auto-crops, keep important content centered |

---

## Customer Side Integration Notes

> **📝 Note for Frontend Developers:**  
> This section explains how to integrate banners on the customer website.

### Homepage Integration

**Location:** Customer homepage  
**Data Source:** `banners` table where `vendor_id IS NULL`  
**Component:** Hero carousel

```
fetch: banners WHERE vendor_id IS NULL AND is_active = true
display: in hero carousel, ordered by position
```

### Vendor Store Page Integration

**Location:** `/shop/[vendor-slug]` or `/store/[vendor-slug]`  
**Data Source:** `vendor_banners` table filtered by `vendor_id`  
**Component:** Store page hero section

```
fetch: vendor_banners WHERE vendor_id = [current_vendor_id] AND is_active = true
display: at top of vendor store page, above products
```

### Auto-Mapping: Banner → Category → Vendor Products

When a vendor banner links to a category:

```
Customer clicks vendor banner
        │
        ▼
Banner links to category_id = 'wedding'
        │
        ▼
Show products WHERE:
  - category_id = 'wedding'
  - AND vendor_id = [this vendor's id]
  - AND is_active = true
```

This ensures customers only see **that vendor's products** in the linked category, not all platform products.

---

## FAQ

### Q1: Can vendors create their own banners?
**A:** Yes! Vendors can create banners for their own store page. Platform banners are created by Super Admin only.

### Q2: How many banners can be active at once?
**A:** Platform: 3-5 banners. Per Vendor: 3-5 banners. More becomes overwhelming.

### Q3: What happens when a banner's end date passes?
**A:** Banner automatically stops showing.

### Q4: Can vendors link banners to other vendors' products?
**A:** No. Vendors can only link to their own products.

### Q5: Do vendors need admin approval for banners?
**A:** No, Phase 1 has no approval. Vendors can publish directly. (Moderation can be added later if needed.)

### Q6: Can a vendor see platform banners?
**A:** Vendors see their own store banners in their panel. Platform banners are managed separately by admin.

### Q7: What if a vendor links to a product they later delete?
**A:** Banner should show gracefully with no link, or admin can implement auto-deactivation.

---

## Summary

```
┌─────────────────────────────────────────────────────────────────┐
│                    KEY TAKEAWAYS                                │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ✅ TWO TYPES OF BANNERS:                                       │
│     • Platform Banners (Super Admin) → Homepage                 │
│     • Vendor Banners (Vendors) → Vendor store pages             │
│                                                                  │
│  ✅ Vendors can only link to their OWN products                 │
│                                                                  │
│  ✅ No discount coordination needed for category banners        │
│                                                                  │
│  ✅ Be careful with "Sale" wording                              │
│                                                                  │
│  ✅ Phase 2 will add campaign system for sale events            │
│                                                                  │
│  ✅ Keep UI simple - designed for easy use                      │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```

---

## Next Steps

1. Review this document with team
2. Confirm Phase 1 approach
3. Proceed with technical implementation
4. Test with sample banners
5. Train admin users on banner creation

---

**Document Prepared By:** Development Team  
**Last Updated:** January 3, 2026
