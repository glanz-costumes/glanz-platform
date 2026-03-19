# Coupon and Spin Wheel Business Guide

## Purpose

This document explains how the coupon and spin wheel feature works in simple business language, how it applies to products, and how it helps improve sales, engagement, and promotional control.

It is written so it can be shared with clients, business stakeholders, and internal team members.

---

## Simple Explanation

The easiest way to understand this feature is:

- A coupon is the reward
- The spin wheel is the way the reward is distributed
- The checkout system is the place where the reward is validated and applied

So the full customer journey is:

1. The business creates a coupon
2. The business connects that coupon to a spin wheel prize
3. The customer spins the wheel
4. If the customer wins, that reward becomes available to that customer
5. At checkout, the system checks whether the reward is valid for the current cart
6. If valid, the discount is applied

This means the business is not giving random discounts to everyone.
It is giving controlled rewards to selected customers under clear rules.

---

## Before This Feature

Before coupon and spin wheel implementation, the business flow is usually like this:

- Customers browse products and place orders at normal price
- Promotions are manual, broad, or not very targeted
- Customers have less reason to return frequently
- Marketing campaigns are harder to personalize
- It is difficult to push specific products, categories, or vendors without discounting everything

### Business limitations before implementation

- Lower repeat visit rate
- Less customer excitement
- Less promotional flexibility
- Harder to increase average order value
- Harder to move slow-selling inventory
- Harder to run vendor-specific campaigns

---

## After This Feature

After implementation, the business gets a gamified promotional engine.

Now the business can:

- Reward customers in a fun and engaging way
- Increase repeat visits through daily spin behavior
- Control discount exposure using rules
- Promote only selected products, categories, or vendors
- Increase average cart value using minimum order requirements
- Limit discount usage with expiry and total-use caps
- Support vendor campaigns without affecting the full platform

### Business improvements after implementation

- Better customer engagement
- More repeat traffic
- Better cart conversion
- Better promotional control
- Stronger category-level campaigns
- Better inventory movement
- Better vendor participation in marketing campaigns

---

## Core Business Concept

### Coupon

A coupon defines the reward itself.

A coupon can include:

- Discount type
- Discount value
- Minimum order amount
- Maximum discount cap
- Expiry date
- Active or inactive status
- Usage limits
- Product applicability
- Category applicability
- Vendor applicability

### Spin Wheel

The spin wheel defines how the reward is offered.

A spin wheel campaign includes:

- Campaign name
- Active date range
- One or more prize slices
- Probability for each slice
- Reward type for each slice
- Coupon connection for winning slices

### Checkout Validation

Checkout decides whether the reward should actually be used.

The system checks:

- Did this customer really win the reward
- Is the coupon still active
- Has the coupon expired
- Has the coupon already been used
- Has the total usage limit been reached
- Does the order meet the minimum amount
- Do the products in the cart match the coupon rules

Only when all checks pass is the discount applied.

---

## How This Works in the Business

This feature is useful because coupons are not forced to apply to the whole catalog.

The business can choose whether a coupon should apply to:

- All products
- Only selected products
- Only selected categories
- Only one vendor
- Only one vendor and one category together

That means promotions can be very controlled.

### Example business scenarios

#### Scenario 1: Platform-wide offer
A customer wins 10% off on the spin wheel.

Business result:
- Good for general engagement
- Safe for small reward campaigns
- Useful during weekends or festive periods

#### Scenario 2: Category-focused promotion
A customer wins flat Rs500 off on bridal products only.

Business result:
- Pushes a high-value category
- Increases focus on premium products
- Encourages larger baskets

#### Scenario 3: Vendor campaign
A customer wins 15% off for a specific vendor collection.

Business result:
- Useful for sponsored vendor campaigns
- Good for marketplace growth
- Helps individual vendors run promotions without affecting others

#### Scenario 4: Slow-moving inventory push
A coupon is limited to selected products only.

Business result:
- Moves aging stock
- Protects the margin on fast-selling items
- Gives the marketing team more precision

---

## What Products Will the Coupon Apply To

A coupon can be configured in four ways.

### 1. All products
If no product, category, or vendor filters are set, the coupon applies to all eligible products.

Use case:
- General campaign
- New user incentive
- Festival-wide offer

### 2. Specific products only
The coupon applies only to selected product IDs.

Use case:
- Push slow-moving products
- Promote a featured collection
- Run a campaign for a limited product list

### 3. Specific categories only
The coupon applies only to products in selected categories.

Use case:
- Bridal campaign
- School event costume offer
- Seasonal category push

### 4. Specific vendors only
The coupon applies only to products from one or more vendors.

Use case:
- Vendor-sponsored sale
- Marketplace partnership campaign
- Vendor onboarding promotion

### Important rule
If more than one applicability filter is used together, the product must satisfy all of them.

Example:
- If a coupon is limited to one vendor and one category, the product must belong to that vendor and also that category.

This gives strong control and prevents discount leakage.

---

## Recommended Demo Setup

For a client demo, keep the setup simple and easy to explain.

Use three coupons:

### Coupon 1: SPIN10
- Reward: 10% off
- Scope: All products
- Minimum order: Rs1500
- Maximum discount: Rs500

Business explanation:
A broad but controlled reward that is easy to understand and encourages conversion.

### Coupon 2: BRIDAL500
- Reward: Flat Rs500 off
- Scope: Bridal category only
- Minimum order: Rs4000

Business explanation:
A category-focused reward used to push larger premium orders.

### Coupon 3: VENDOR15
- Reward: 15% off
- Scope: One selected vendor
- Minimum order: Rs2500
- Maximum discount: Rs700

Business explanation:
A vendor-sponsored promotion that helps platform-vendor partnership campaigns.

---

## Recommended Spin Wheel Distribution

A simple demo wheel can be:

- 40% chance: 10% OFF
- 20% chance: Rs500 OFF BRIDAL
- 10% chance: 15% OFF SPECIAL STORE
- 30% chance: Better Luck Next Time

### Why this is a good business mix

- Customers feel the wheel is rewarding
- The business still protects profitability
- Not every spin creates a financial liability
- High-value rewards stay limited
- The campaign remains sustainable

---

## Sample Data Setup Process

Before creating sample coupons, the team should identify:

- The category ID for the target category
- The vendor ID for the target vendor
- Optionally, the product IDs for product-specific campaigns

### Step 1: Find real categories

```sql
SELECT id, name
FROM public.categories
WHERE is_active = true
ORDER BY name;
```

### Step 2: Find real vendors

```sql
SELECT id, store_name, business_name
FROM public.vendors
ORDER BY store_name;
```

### Step 3: Find real products

```sql
SELECT id, name, category_id, vendor_id
FROM public.products
WHERE is_active = true
ORDER BY created_at DESC
LIMIT 20;
```

---

## Sample SQL for Demo Data

Replace these placeholders before running:

- BRIDAL_CATEGORY_ID
- VENDOR_ID

### Add missing coupon name field if needed

```sql
ALTER TABLE public.coupons
ADD COLUMN IF NOT EXISTS name TEXT NOT NULL DEFAULT 'Promo Coupon';
```

### Create sample coupons

```sql
INSERT INTO public.coupons (
  code,
  name,
  discount_type,
  discount_value,
  min_order_amount,
  max_discount_amount,
  applicable_product_ids,
  applicable_category_ids,
  applicable_vendor_ids,
  max_uses_per_user,
  total_max_uses,
  starts_at,
  expires_at,
  is_active
)
VALUES
(
  'SPIN10',
  '10% Off All Products',
  'percentage',
  10,
  1500,
  500,
  ARRAY[]::UUID[],
  ARRAY[]::UUID[],
  ARRAY[]::UUID[],
  1,
  200,
  NOW(),
  NOW() + INTERVAL '30 days',
  true
),
(
  'BRIDAL500',
  'Flat 500 Off Bridal',
  'fixed_amount',
  500,
  4000,
  NULL,
  ARRAY[]::UUID[],
  ARRAY['BRIDAL_CATEGORY_ID']::UUID[],
  ARRAY[]::UUID[],
  1,
  50,
  NOW(),
  NOW() + INTERVAL '30 days',
  true
),
(
  'VENDOR15',
  '15% Off Vendor Collection',
  'percentage',
  15,
  2500,
  700,
  ARRAY[]::UUID[],
  ARRAY[]::UUID[],
  ARRAY['VENDOR_ID']::UUID[],
  1,
  75,
  NOW(),
  NOW() + INTERVAL '30 days',
  true
);
```

### Enable the spin wheel master setting

```sql
UPDATE public.platform_settings
SET setting_value = '{
  "is_enabled": true,
  "trigger_rules": "home_page"
}'::jsonb
WHERE setting_key = 'spin_wheel_settings';
```

### Create one active campaign and attach wheel slices

```sql
UPDATE public.spin_wheel_campaigns
SET is_active = false;

WITH new_campaign AS (
  INSERT INTO public.spin_wheel_campaigns (
    name,
    start_date,
    end_date,
    is_active,
    max_spins_per_user_per_day
  )
  VALUES (
    'Festival Lucky Spin',
    NOW(),
    NOW() + INTERVAL '30 days',
    true,
    1
  )
  RETURNING id
)
INSERT INTO public.spin_wheel_slices (
  campaign_id,
  label,
  color,
  probability,
  result_type,
  coupon_id
)
SELECT
  new_campaign.id,
  demo.label,
  demo.color,
  demo.probability,
  demo.result_type,
  (
    SELECT id
    FROM public.coupons
    WHERE code = demo.coupon_code
  )
FROM new_campaign
CROSS JOIN (
  VALUES
    ('10% OFF', '#F59E0B', 40, 'coupon', 'SPIN10'),
    ('Rs500 OFF BRIDAL', '#EF4444', 20, 'coupon', 'BRIDAL500'),
    ('15% OFF SPECIAL STORE', '#10B981', 10, 'coupon', 'VENDOR15'),
    ('BETTER LUCK NEXT TIME', '#64748B', 30, 'no_win', NULL)
) AS demo(label, color, probability, result_type, coupon_code);
```

---

## Demo Flow for Client Presentation

Use this exact flow during a meeting.

### Admin side
1. Open the coupon management screen
2. Show that coupons can be created with discount value, limits, and expiry
3. Open spin wheel management
4. Show that each slice has a reward and a probability
5. Explain that the business controls all rules from admin

### Customer side
1. Customer visits the site
2. Customer opens the spin wheel
3. Customer spins and wins a reward
4. Customer adds eligible products to cart
5. At checkout, the platform validates whether the reward can be used
6. If valid, discount is applied

### What to say to the client
This is not only a discount feature.
It is an engagement engine and a promotional control system.

It gives customers a reason to return, while giving the business complete control over:
- who gets rewarded
- how much discount is given
- which products are affected
- how long the campaign runs
- how much promotional exposure is allowed

---

## Business Benefits

### 1. Increases repeat visits
A daily or campaign-based spin creates a return habit.

### 2. Increases conversion
Winning a reward creates intent to complete a purchase.

### 3. Increases average order value
Minimum order conditions encourage customers to spend more.

### 4. Supports category growth
Specific categories can be promoted without discounting the whole platform.

### 5. Supports vendor campaigns
Specific vendors can run or sponsor campaigns.

### 6. Protects margins
Probability, expiry, caps, and usage limits reduce uncontrolled discounting.

### 7. Helps move inventory
Coupons can be limited to selected products or collections.

---

## Suggested Business Improvements

This feature can be expanded later for even stronger business performance.

### Phase 1 improvements
- Add first-order spin campaigns
- Add festival campaign templates
- Add category-based promotional presets
- Add vendor-specific sponsored wheel campaigns

### Phase 2 improvements
- Add segmentation by new customers vs repeat customers
- Add separate wheels for category pages
- Add abandoned-cart spin rewards
- Add campaign analytics by coupon, category, and vendor

### Phase 3 improvements
- Add auto-trigger rules based on customer behavior
- Add loyalty-based spin access
- Add campaign ROI reporting
- Add A/B testing for probabilities and prize mixes

---

## Current Notes for Internal Team

These are important internal notes before a full live rollout.

### Known implementation alignment items
- The coupon-related UI expects a name field, so the coupons table should include a name column
- The rewards display flow should align with the actual spin log reward field
- The live checkout UI should be verified to ensure the won coupon is passed into order creation
- For demo and early rollout, use only percentage and fixed_amount coupons

### Recommended rollout approach
- First launch with 2 or 3 coupon types only
- Keep one active campaign at a time
- Use strict usage caps
- Use short expiry windows
- Start with category-level targeting before product-level micro-targeting

---

## One-Minute Client Summary

The coupon and spin wheel feature helps Glanz turn promotions into a controlled business tool.

Before this, discounts were harder to target and customers had less reason to come back.

After this, the business can:
- bring customers back regularly
- reward them in a fun way
- control exactly where discounts apply
- improve category sales
- support vendor campaigns
- increase conversion without giving open discounts to everyone

In short, this feature is both a customer engagement tool and a revenue optimization tool.

---
