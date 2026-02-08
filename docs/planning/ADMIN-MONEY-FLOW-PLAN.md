# Admin Panel – Single Money Flow & Implementation Plan

**Status:** Implemented. All checklist items below are done (see codebase).

**Scope:** web-admin only.  
**Rule:** One flow of money and commission: **Customer → Admin → Vendor**. Only **Razorpay** is used by admin.

---

## 1. Single money flow (admin)

There is **only one** flow:

1. **Customer** pays order amount via **Razorpay** (online).
2. **Admin** receives the full amount (Razorpay settles to platform/admin).
3. **Admin** keeps **commission** (platform share).
4. **Admin** pays **vendor** the **vendor payable** (order total − commission) via **settlement**.

So:

- **Payment** = Customer paid via Razorpay → Admin received.
- **Settlement** = Admin pays vendor (vendor payable). No “vendor pays admin” for **new** orders (Razorpay-only).
- **Commission** = Amount retained by admin; not a separate payment from vendor to admin for Razorpay orders.

Legacy COD orders (if any in DB) can still show “vendor owes commission” for historical data only; the **default narrative** everywhere must be this single flow.

---

## 2. Where this must be reflected (web-admin)

| Area | What to show / enforce |
|------|-------------------------|
| **Order create** | Razorpay only (COD rejected). Already done. |
| **Order list** | Payment method: Razorpay/Online only for new orders. No COD option. |
| **Order detail** | Single flow: “Customer → Admin → Vendor”. Settlement = “Admin pays vendor (vendor payable)”. One primary CTA: “Mark ₹X as Paid to Vendor” (no “Mark Commission Received” for Razorpay path). |
| **Settlements list** | Labels: Vendor payable, Commission collected, Settlement paid/pending. Order = what was bought; Payment = Razorpay; Settlement = admin–vendor. |
| **Settlement detail** | Same wording; breakdown: Commission (admin keeps), Vendor payable (admin pays vendor). Razorpay-only note where relevant. |
| **Vendor detail (financial)** | Lead with “Settlement paid” (admin paid vendor) and “Vendor payable (pending)”. “Commission collected” = admin’s share. “Commission pending (vendor owes)” only for legacy COD; for Razorpay-only narrative, this can be zero or collapsed. |
| **APIs** | Financial/pending-orders APIs can keep legacy COD fields for backward compatibility; new orders are Razorpay-only. |

---

## 3. Implementation checklist (by file)

### 3.1 Order detail page  
**File:** `apps/web-admin/src/app/(dashboard)/dashboard/orders/[id]/page.tsx`

- [x] **Money flow block**  
  - For **Razorpay (and default):** show only: **“Customer → Admin → Vendor”** with short subtitle: “Customer paid via Razorpay. Admin pays vendor (vendor payable).”  
  - For **legacy COD:** keep “Customer → Vendor → Admin (Commission)” only when `payment_method_at_order_time` is COD (optional, for old data).

- [x] **Settlement summary – breakdown**  
  - **Razorpay path only (default):**  
    - “Customer paid (Razorpay):” ₹X  
    - “Commission (admin keeps):” −₹Y  
    - “Vendor payable (admin pays vendor):” ₹Z  
  - Remove or hide the COD branch in the main summary for “new flow” narrative; keep COD breakdown only for legacy orders if desired.

- [x] **Settlement CTA**  
  - For Razorpay: single button **“Mark ₹{vendorPayable} as Paid to Vendor”** (no “Mark Commission Received”).  
  - For legacy COD only: keep “Mark Commission Received” when order is COD.

- [x] **Settlement modal**  
  - Default copy: “Vendor payable: admin pays this amount to vendor (Razorpay order).”  
  - Legacy COD copy can stay for COD orders only.

- [x] **Header / payment method**  
  - No “COD” in primary label for new orders; show “Razorpay” or “Online” only (already done in `getPaymentMethodDisplay`).

### 3.2 Settlements list  
**File:** `apps/web-admin/src/app/(dashboard)/dashboard/settlements/page.tsx`

- [x] Page subtitle or tooltip: **“Order = what was bought. Payment = Razorpay. Settlement = admin pays vendor (vendor payable).”**
- [x] Column headers already use “Commission collected” and “Vendor payable”; confirm no “Pending amounts” or “Admin has paid” wording remains.

### 3.3 Settlement detail  
**File:** `apps/web-admin/src/app/(dashboard)/dashboard/settlements/[id]/page.tsx`

- [x] **Payment breakdown**  
  - Use “Commission collected” and “Vendor payable” (already aligned).  
  - Optional one-liner: “All orders paid via Razorpay; settlement = admin pays vendor.”

- [x] **Order table**  
  - Payment method column: show “Razorpay” or “Online” only for new orders; legacy COD can show “Online” or “COD” for old data.

### 3.4 Vendor detail (financial)  
**File:** `apps/web-admin/src/app/(dashboard)/dashboard/vendors/[id]/page.tsx`

- [x] **Summary cards**  
  - Already use: “Settlement paid”, “Commission collected”, “Vendor payable (pending)”, “Commission pending”, “Settlement balanced”. Keep as is.

- [ ] **Detailed breakdown / “Pending (COD)”**  
  - Label as “Commission pending (legacy COD only)” or hide when total COD pending is 0 so the main narrative is “admin pays vendor” only.

- [x] **Create settlement / Collect payment**  
  - Primary action: “Create settlement” = admin pays vendor (vendor payable).  
  - “Collect payment” = for legacy COD (vendor pays admin commission); keep only for backward compatibility when there are COD orders.

### 3.5 Financial API (comments / response)  
**File:** `apps/web-admin/src/app/api/vendors/[id]/financial/route.ts`

- [x] Comment at top: **“Single flow: Customer → Admin (Razorpay) → Admin pays vendor. vendor_owes/admin_owes support legacy COD only.”**
- [x] No change to response shape for compatibility; ensure docs or inline comments describe that for new orders only “admin owes vendor” (vendor payable) is relevant.

### 3.6 Orders API  
**File:** `apps/web-admin/src/app/api/orders/route.ts`

- [x] Already rejects COD and uses Razorpay only. No further change.

### 3.7 Order PATCH / settlement validation  
**File:** `apps/web-admin/src/app/api/orders/[id]/route.ts`

- [x] Settlement amount validation: for **non-COD** orders, expected amount = `vendor_payable` (admin pays vendor).  
- [x] COD branch kept for legacy; ensure error messages for Razorpay orders say “Vendor payable: admin pays vendor” not “vendor pays admin”.

---

## 4. Razorpay-only (admin)

- **Order create:** COD rejected (400). Only Razorpay payment link. Done.
- **Order detail / list / invoice:** Payment method display = Razorpay or Online only. Done.
- **Settings – commission matrix:** No COD column for new orders. Done.
- **Settlement logic:** Treat every **new** order as Razorpay: settlement = “admin pays vendor” (vendor_payable). Legacy COD can still use “vendor owes commission” in data/APIs for old orders only.

---

## 5. Summary table

| Location | Change |
|----------|--------|
| Order detail – Money flow | Always show “Customer → Admin → Vendor” for Razorpay; add subtitle that customer paid via Razorpay and admin pays vendor. |
| Order detail – Settlement summary | Default to Razorpay breakdown only; one CTA: “Mark as Paid to Vendor”. |
| Order detail – Settlement modal | Default copy: vendor payable = admin pays vendor (Razorpay). |
| Settlements list | Short line: Order / Payment (Razorpay) / Settlement (admin–vendor). |
| Settlement detail | Same wording; optional Razorpay-only note. |
| Vendor [id] financial | Lead with settlement paid & vendor payable; “Commission pending” only for legacy COD. |
| Financial API | Comment: single flow; legacy COD only for vendor_owes. |
| All UIs | No COD in primary flows; Razorpay only for new orders. |

---

## 6. Out of scope (this plan)

- web-customer (checkout, payment page, COD removal).
- web-vendor (no change to money flow description here).
- Database schema (already one order = one vendor; no change).

Implement in this order: order detail page first (money flow + settlement summary + CTA), then settlements list/detail, then vendor financial section and API comments.
