# 💰 Glanz Platform — How Money & Orders Work

> **Simple explanation** of how the platform earns money, how orders flow, and how vendors get paid.

---

## The Big Picture — Why Was This Software Built?

```
┌─────────────────────────────────────────────────────────┐
│                   THE BUSINESS IDEA                      │
│                                                          │
│   Costume shop owners across India                       │
│   want to sell online but don't                          │
│   know how to build a website.                           │
│                                                          │
│   Glanz builds ONE platform where                        │
│   MANY shops can list & sell their                       │
│   costumes to customers all over India.                  │
│                                                          │
│   Glanz earns a % commission on every sale.              │
│                                                          │
│   Think: Amazon for Costumes                             │
│   (but Glanz owns the platform)                          │
└─────────────────────────────────────────────────────────┘
```

**In simple words:**
- **Vendors** = Costume shop owners who sell products
- **Customers** = People who buy costumes
- **Glanz (Admin)** = The platform that connects vendors to customers and earns a cut

---

## 💵 How Does Glanz Make Money?

Glanz takes a **commission** (a percentage) from every order. The percentage depends on which **subscription plan** the vendor has chosen:

### Commission Rate Chart

```
┌─────────────────────────────────────────────┐
│         COMMISSION RATES TABLE               │
├──────────────┬──────┬──────┬──────┬─────────┤
│ Plan         │ UPI  │ Bank │ COD  │ Monthly │
│              │      │      │      │ Fee     │
├──────────────┼──────┼──────┼──────┼─────────┤
│ 🟢 Basic     │ 10%  │ 10%  │ 10%  │ Free    │
│ 🔵 Pro       │  7%  │  7%  │  7%  │ Paid    │
│ 🟣 Enterprise│  5%  │  0%  │  0%  │ Paid    │
└──────────────┴──────┴──────┴──────┴─────────┘
```

### What This Means — Real Example

```
Customer buys a costume for ₹1,000

If vendor is on BASIC PLAN (10% commission):
┌────────────────────────────────────────┐
│  Customer Pays:         ₹1,000        │
│  ─────────────────────────────         │
│  Glanz Commission (10%): ₹100         │
│  Vendor Gets:            ₹900         │
└────────────────────────────────────────┘

If vendor is on PRO PLAN (7% commission):
┌────────────────────────────────────────┐
│  Customer Pays:         ₹1,000        │
│  ─────────────────────────────         │
│  Glanz Commission (7%):  ₹70          │
│  Vendor Gets:            ₹930         │
└────────────────────────────────────────┘

If vendor is on ENTERPRISE PLAN (5% for UPI):
┌────────────────────────────────────────┐
│  Customer Pays:         ₹1,000        │
│  ─────────────────────────────         │
│  Glanz Commission (5%):  ₹50          │
│  Vendor Gets:            ₹950         │
└────────────────────────────────────────┘
```

> **Key Rule:** The commission percentage is **locked at the moment the order is placed** and never changes for that order — even if the vendor upgrades their plan later.

### 🔄 What Happens When a Vendor Upgrades Their Plan?

**Yes, the commission rate DOES change — but only for NEW orders.**

```
EXAMPLE: Vendor "Royal Costumes" upgrades from Basic → Pro

TIMELINE:
─────────────────────────────────────────────────────────────
 Jan 1                    Jan 15                    Jan 31
   │                        │                         │
   │   ◄── Basic Plan ──►  │  ◄── Pro Plan ────►     │
   │      (10% commission)  │     (7% commission)     │
   │                        │                         │
   │  Order #001: ₹1,000   │  Order #003: ₹1,000    │
   │  Commission: ₹100(10%)│  Commission: ₹70 (7%)  │
   │  Vendor gets: ₹900    │  Vendor gets: ₹930     │
   │                        │                         │
   │  Order #002: ₹2,000   │  Order #004: ₹2,000    │
   │  Commission: ₹200(10%)│  Commission: ₹140 (7%) │
   │  Vendor gets: ₹1,800  │  Vendor gets: ₹1,860   │
─────────────────────────────────────────────────────────────
```

**How it works:**
- **Old orders (before upgrade):** Stay at 10% — the commission was already saved when the order was created
- **New orders (after upgrade):** Use the new 7% rate
- Order #001 will **always** show 10% commission, even if you look at it in March
- This prevents disputes: "You charged me 10% but I'm on Pro now!" — the system records _which plan was active when the order was placed_

**In the database, each order stores:**
- `commission_rate` — the percentage at order time
- `commission_amount` — the ₹ amount calculated at order time
- `vendor_payable` — total minus commission, calculated at order time
- `payment_method_at_order_time` — which payment method was used

These values are **set once and never recalculated.**

---

## 🛒 How an Order Works — Step by Step

Here's exactly what happens from the moment a customer clicks "Buy" to the vendor getting paid:

```
 CUSTOMER                    SYSTEM                     VENDOR                    ADMIN
 ────────                    ──────                     ──────                    ─────

 1) Picks products
    Selects size/color
    Adds to cart
        │
        ▼
 2) Goes to checkout
    Selects address
    Chooses payment
    Clicks "Place Order"
        │
        ▼
                     3) System creates ORDER
                        ┌──────────────────────┐
                        │ Order Number: GLZ-..  │
                        │ Status: PLACED        │
                        │ Items: 2 costumes     │
                        │ Subtotal: ₹2,000      │
                        │ Tax (GST): ₹100       │
                        │ Shipping: ₹0          │
                        │ Total: ₹2,100         │
                        │ Commission: ₹210 (10%)│
                        │ Vendor Gets: ₹1,890   │
                        └──────────────────────┘
                              │
                     4) System creates PAYMENT record
                        Status = "PENDING"
                              │
          ┌───────────────────┴──────────────────┐
          │                                      │
    If RAZORPAY (Online)                   If COD (Cash)
          │                                      │
          ▼                                      ▼
 5a) Razorpay checkout                  5b) Payment stays
     opens on screen                        "pending" until
     Customer pays via                      delivery
     UPI/Card/NetBanking                         │
          │                                      │
          ▼                                      │
 6a) Razorpay sends                              │
     webhook to confirm                          │
     Payment = "COMPLETED"                       │
          │                                      │
          └────────────┬─────────────────────────┘
                       │
                       ▼
                                          7) Vendor sees
                                             new order
                                             notification
                                                │
                                                ▼
                                          8) Vendor clicks
                                             "Accept Order"
                                             Status → CONFIRMED
                                                │
                                                ▼
                                          9) Vendor prepares
                                             the costume
                                             Status → PROCESSING
                                                │
                                                ▼
                                         10) Vendor packs &
                                             ships via courier
                                             Adds tracking number
                                             Status → SHIPPED
                                                │
        │                                       │
        ▼                                       │
11) Customer tracks                             │
    shipment with                               │
    tracking link                               │
        │                                       │
        ▼                                       │
12) Customer receives                           │
    the package                                 │
    Status → DELIVERED                          │
                                                │
                                                │               13) Admin creates
                                                │                   SETTLEMENT
                                                │                   (paying vendor)
                                                │                        │
                                                ▼                        ▼
                                         14) Vendor gets          Admin transfers
                                             paid ₹1,890          money via
                                             (₹2,100 - 10%        Bank/UPI/NEFT
                                              commission)
```

---

## 💳 Payment Flow — How Money Moves

### Scenario 1: Online Payment (Razorpay)

```
  Customer's                                          Glanz's
  Bank Account                                        Razorpay Account
  ┌──────────┐                                       ┌──────────┐
  │          │                                       │          │
  │  ₹2,100  │───── UPI/Card/NetBanking ────────────►│  ₹2,100  │
  │          │                                       │          │
  └──────────┘                                       └──────────┘
                                                          │
                         Money sits in Razorpay           │
                         until Glanz withdraws            │
                                                          │
                                                          ▼
                                                     ┌──────────┐
                                                     │  Glanz   │
                                                     │  Bank    │
                                                     │  Account │
                                                     │  ₹2,100  │
                                                     └────┬─────┘
                                                          │
                                           Admin creates settlement
                                                          │
                              ┌────────────────────────────┤
                              │                            │
                              ▼                            ▼
                        ┌──────────┐                ┌──────────┐
                        │  Glanz   │                │ Vendor's │
                        │  Keeps   │                │ Bank     │
                        │  ₹210    │                │ Account  │
                        │(commission)│               │  ₹1,890  │
                        └──────────┘                └──────────┘
```

### Scenario 2: Cash on Delivery (COD)

```
  Customer                     Delivery                    Vendor
  ┌──────────┐                Person                  ┌──────────┐
  │          │               ┌──────┐                 │          │
  │  Gives   │──── ₹2,100 ──►│      │──── ₹2,100 ───►│ Receives │
  │  Cash    │               │      │                 │ Cash     │
  └──────────┘               └──────┘                 └──────────┘
                                                           │
                                          Vendor now has ₹2,100 cash
                                          But ₹210 is Glanz's commission
                                                           │
                                                           ▼
                                                    Admin creates
                                                    "Collection"
                                                    to get ₹210
                                                    from vendor
                                                           │
                              ┌─────────────────────────────┤
                              │                             │
                              ▼                             ▼
                        ┌──────────┐                 ┌──────────┐
                        │  Glanz   │                 │  Vendor  │
                        │ Receives │                 │  Keeps   │
                        │  ₹210    │                 │  ₹1,890  │
                        │(commission)│                └──────────┘
                        └──────────┘
```

> **Key Difference:**
> - **Online Payment** → Money goes to Glanz first, then Glanz pays vendor
> - **COD** → Money goes to Vendor first, then Vendor pays Glanz the commission

---

## 🏦 Settlement — How Admin Creates & Monitors Payments

### Two Types of Money Transactions

The system has **two different modules** because money flows in opposite directions depending on payment method:

```
┌──────────────────────────────────────────────────────────┐
│                                                            │
│  TYPE 1: SETTLEMENT (for Online Payment orders)            │
│  ────────────────────────────────────────────               │
│  Money is WITH Glanz → Glanz PAYS the vendor               │
│  Direction: Glanz ──► Vendor                               │
│                                                            │
│  TYPE 2: COLLECTION (for COD orders)                       │
│  ────────────────────────────────────                       │
│  Money is WITH Vendor → Vendor PAYS Glanz the commission   │
│  Direction: Vendor ──► Glanz                               │
│                                                            │
└──────────────────────────────────────────────────────────┘
```

---

### 📋 How Admin Creates a Settlement (Step by Step)

This is the exact process the admin follows in the Admin Panel:

```
  STEP 1: Go to Settlements Page
  ┌─────────────────────────────────────────────┐
  │  Admin Dashboard → Settlements              │
  │                                             │
  │  [+ Create New Settlement]                  │
  │                                             │
  │  Filter by: Vendor | Status | Date Range    │
  └─────────────────────────────────────────────┘
          │
          ▼
  STEP 2: Select a Vendor
  ┌─────────────────────────────────────────────┐
  │  Choose vendor: [ Royal Costumes ▼ ]        │
  │                                             │
  │  System automatically shows all             │
  │  DELIVERED orders that are NOT yet settled   │
  └─────────────────────────────────────────────┘
          │
          ▼
  STEP 3: Pick Orders to Settle
  ┌─────────────────────────────────────────────┐
  │  ☑ Order #001  Jan 5   ₹2,100  comm ₹210   │
  │  ☑ Order #002  Jan 12  ₹3,500  comm ₹350   │
  │  ☐ Order #003  Jan 18  ₹1,500  comm ₹150   │ ← not selected
  │  ☑ Order #004  Jan 25  ₹4,000  comm ₹400   │
  │                                             │
  │  Selected: 3 orders                         │
  │  Total Amount: ₹9,600                       │
  │  Total Commission: ₹960                     │
  │  ─────────────────────                      │
  │  NET PAYABLE TO VENDOR: ₹8,640              │
  └─────────────────────────────────────────────┘
          │
          ▼
  STEP 4: Choose Payment Method & Pay
  ┌─────────────────────────────────────────────┐
  │  Payment Method: [ Bank Transfer (NEFT) ▼ ] │
  │                                             │
  │  Options available:                         │
  │  • bank_transfer  (most common)             │
  │  • upi            (requires reference ID)   │
  │  • neft                                     │
  │  • rtgs           (for large amounts)       │
  │  • imps                                     │
  │  • cash           (local vendors)           │
  │  • cheque                                   │
  │                                             │
  │  Reference ID: [ NEFT-REF-12345 ]           │
  │  Notes: [ January settlement ]              │
  │                                             │
  │  [✅ Create Settlement]                      │
  └─────────────────────────────────────────────┘
          │
          ▼
  STEP 5: System Records Everything
  ┌─────────────────────────────────────────────┐
  │  ✅ Settlement Created!                      │
  │                                             │
  │  What happens behind the scenes:            │
  │  1. Settlement record created in DB         │
  │  2. All 3 orders linked to this settlement  │
  │  3. Orders marked as "settled"              │
  │  4. Audit log entry created                 │
  │     (who created it, when, IP address)      │
  │  5. Settlement period auto-calculated       │
  │     (Jan 1 to Jan 31)                       │
  └─────────────────────────────────────────────┘
```

### Important Rules the System Enforces

| Rule | What Happens |
|------|-------------|
| **Only DELIVERED orders** can be settled | If order is still "shipped", it won't appear in the list |
| **No double-settlement** | If an order is already settled, it's rejected |
| **All selected orders must be valid** | If you pick 4 orders but 1 is invalid, the whole settlement fails |
| **UPI requires reference ID** | Must enter UPI transaction ID for verification |
| **Every action is logged** | Audit trail records who created the settlement, when, and from where |

---

### 📋 How Admin Collects Commission for COD (Step by Step)

For COD orders, the vendor already has the cash. Admin needs to **collect Glanz's commission** from the vendor:

```
  STEP 1: Go to Vendor's Page
  ┌─────────────────────────────────────────────┐
  │  Vendors → Royal Costumes → Collect         │
  └─────────────────────────────────────────────┘
          │
          ▼
  STEP 2: Enter Collection Details
  ┌─────────────────────────────────────────────┐
  │  Total COD Amount (vendor has):  ₹10,000    │
  │  Collecting from vendor:         ₹1,000     │
  │  Remaining due:                  ₹9,000     │
  │                                (vendor keeps)│
  │                                             │
  │  Payment Method: [ UPI ▼ ]                  │
  │  Reference ID: [ vendor-upi-txn-456 ]       │
  │  Collection Date: [ 2025-01-31 ]            │
  │  Notes: [ January COD commission ]          │
  │                                             │
  │  [✅ Record Collection]                      │
  └─────────────────────────────────────────────┘
          │
          ▼
  STEP 3: System Records It
  ┌─────────────────────────────────────────────┐
  │  ✅ ₹1,000.00 collected successfully        │
  │     Remaining due: ₹9,000.00                │
  │                                             │
  │  Saved to: settlement_collections table     │
  │  Duplicate check: No duplicate found ✅      │
  │  Audit logged ✅                             │
  └─────────────────────────────────────────────┘
```

---

### 📊 How Admin Monitors Settlements

The admin can monitor all money activity from the **Settlements Dashboard**:

```
┌──────────────────────────────────────────────────────────┐
│                 SETTLEMENTS DASHBOARD                      │
├──────────────────────────────────────────────────────────┤
│                                                            │
│  FILTERS: [All Vendors ▼] [All Status ▼] [This Month ▼]  │
│                                                            │
│  ┌─────────────────────────────────────────────────────┐  │
│  │ ID    │ Vendor          │ Orders │ Amount   │ Status │  │
│  │───────│─────────────────│────────│──────────│────────│  │
│  │ S-005 │ Royal Costumes  │ 8      │ ₹45,000  │ ✅ Done│  │
│  │ S-004 │ Fashion Hub     │ 3      │ ₹12,500  │ ✅ Done│  │
│  │ S-003 │ Silk Palace     │ 12     │ ₹78,000  │ ✅ Done│  │
│  │ S-002 │ Royal Costumes  │ 5      │ ₹22,000  │ ✅ Done│  │
│  │ S-001 │ Fashion Hub     │ 2      │ ₹8,000   │ ✅ Done│  │
│  └─────────────────────────────────────────────────────┘  │
│                                                            │
│  Click any settlement to see:                              │
│  • Which orders were included                              │
│  • Payment method & reference ID                           │
│  • Who created it & when                                   │
│  • Commission breakdown                                    │
│                                                            │
├──────────────────────────────────────────────────────────┤
│  SUMMARY:                                                  │
│  Total Settled:     ₹1,65,500                              │
│  Total Commission:  ₹16,550                                │
│  Pending Orders:    15 orders (₹52,000 unsettled)          │
│                                                            │
│  ⚠️ 3 vendors have unsettled orders older than 15 days     │
└──────────────────────────────────────────────────────────┘
```

### What Admin Can Track

| What | Where | Details |
|------|-------|---------|
| **All settlements** | Settlements page | Filter by vendor, status, date |
| **Individual settlement** | Settlement detail page | Orders included, amounts, payment proof |
| **Unsettled orders** | Vendor page | Which orders haven't been paid yet |
| **Collections (COD)** | Vendor page | Commission collected from COD vendors |
| **Audit trail** | Audit Logs page | Every settlement/collection action with timestamp, IP, admin name |
| **Vendor balance** | Vendor detail page | How much is owed to each vendor |

---

## 📊 The Complete Money Lifecycle

```
┌──────────────────────────────────────────────────────────┐
│                   COMPLETE MONEY FLOW                      │
│                                                            │
│                                                            │
│   CUSTOMER PAYS ₹1,000                                     │
│        │                                                   │
│        ▼                                                   │
│   ┌─────────────────┐                                      │
│   │ Order Created    │                                     │
│   │ Commission: ₹100 │ ← calculated based on vendor plan  │
│   │ Vendor Due: ₹900 │   at THIS moment (locked forever)  │
│   └────────┬────────┘                                      │
│            │                                               │
│     ┌──────┴──────┐                                        │
│     │             │                                        │
│   ONLINE        COD                                        │
│     │             │                                        │
│     ▼             ▼                                        │
│  Money goes    Money goes                                  │
│  to Razorpay   to Vendor                                   │
│     │             │                                        │
│     ▼             ▼                                        │
│  Razorpay →    Vendor owes                                 │
│  Glanz Bank    Glanz ₹100                                  │
│  Account       (commission)                                │
│     │             │                                        │
│     ▼             ▼                                        │
│  Admin creates  Admin creates                              │
│  SETTLEMENT     COLLECTION                                 │
│  (pays vendor)  (collects from vendor)                     │
│     │             │                                        │
│     ▼             ▼                                        │
│  Glanz sends   Vendor sends                                │
│  ₹900 to       ₹100 to                                    │
│  Vendor's      Glanz's                                     │
│  bank          bank                                        │
│     │             │                                        │
│     ▼             ▼                                        │
│  ┌──────────────────────┐                                  │
│  │    FINAL RESULT       │                                 │
│  │                       │                                 │
│  │  Vendor has: ₹900     │                                 │
│  │  Glanz has:  ₹100     │                                 │
│  │  Total:      ₹1,000 ✅│                                 │
│  └──────────────────────┘                                  │
│                                                            │
└──────────────────────────────────────────────────────────┘
```

---

## 📦 Order Status — What Each Status Means

An order goes through these stages. Think of it like a delivery tracking system:

```
  Customer places order
        │
        ▼
  ┌──────────┐
  │  PLACED  │  Order is created in the system
  └────┬─────┘
       │
       ▼
  ┌──────────┐
  │  PENDING │  Waiting for payment confirmation
  └────┬─────┘  (for online payment, this is automatic)
       │        (for COD, it stays pending until delivery)
       │
       ▼
  ┌───────────┐
  │ CONFIRMED │  Vendor accepted the order ✅
  └────┬──────┘  Payment confirmed
       │
       ▼
  ┌────────────┐
  │ PROCESSING │  Vendor is preparing/packing the costume
  └────┬───────┘
       │
       ▼
  ┌──────────┐
  │ SHIPPED  │  Costume packed and given to courier
  └────┬─────┘  Tracking number available
       │
       ▼
  ┌───────────┐
  │ DELIVERED │  Customer received the package 🎉
  └───────────┘

  ─── OR if something goes wrong ───

  ┌───────────┐
  │ CANCELLED │  Order cancelled by vendor/admin
  └───────────┘  (before shipping)

  ┌──────────┐
  │ RETURNED │  Customer returned the item
  └────┬─────┘  (after delivery)
       │
       ▼
  ┌──────────┐
  │ REFUNDED │  Money returned to customer
  └──────────┘
```

### Who Can Change Status?

| From | To | Who Does It |
|------|-----|------------|
| Placed | Confirmed | **Vendor** accepts order |
| Confirmed | Processing | **Vendor** starts preparing |
| Processing | Shipped | **Vendor** gives to courier |
| Shipped | Delivered | **Vendor** or auto-updated |
| Any stage | Cancelled | **Vendor** or **Admin** |
| Delivered | Returned | **Admin** processes return |
| Returned | Refunded | **Admin** processes refund |

---

## 🗄️ What Data is Stored for Each Order?

```
┌─────────────────────────────────────────────────┐
│                   ORDER RECORD                    │
├─────────────────────────────────────────────────┤
│                                                   │
│  Order Number:    GLZ-20250115-000001             │
│  Date:            Jan 15, 2025, 10:00 AM          │
│                                                   │
│  CUSTOMER INFO:                                   │
│    Name:          John Doe                        │
│    Phone:         +91 9876543210                  │
│    Email:         john@example.com                │
│                                                   │
│  VENDOR INFO:                                     │
│    Store:         Royal Costumes                  │
│    Plan:          Basic (10% commission)          │
│                                                   │
│  ITEMS:                                           │
│    1. Wedding Costume (Medium, Red)  x2  ₹2,500  │
│    2. Matching Dupatta (Free-size)   x1  ₹500    │
│                                                   │
│  MONEY BREAKDOWN:                                 │
│    Subtotal:           ₹5,500                     │
│    Tax (GST 5%):       ₹275                       │
│    Shipping:           ₹0 (free)                  │
│    Discount:           ₹0                         │
│    ─────────────────────────                      │
│    CUSTOMER PAYS:      ₹5,775                     │
│                                                   │
│    Commission (10%):   ₹577.50  → Glanz keeps     │
│    Vendor Gets:        ₹5,197.50 → paid later     │
│                                                   │
│  PAYMENT:                                         │
│    Method:         Razorpay (UPI)                 │
│    Status:         Completed ✅                    │
│    Transaction ID: pay_O1234567890                │
│    Paid At:        Jan 15, 2025, 10:05 AM         │
│                                                   │
│  DELIVERY:                                        │
│    Address:        123 Main St, Kochi, Kerala     │
│    Tracking:       DEL123456789                   │
│    Courier:        Delhivery                      │
│    Status:         DELIVERED ✅                    │
│                                                   │
│  SETTLEMENT:                                      │
│    Settlement ID:  S-001                          │
│    Status:         Settled ✅                      │
│    Paid to vendor: ₹5,197.50 via NEFT            │
│                                                   │
└─────────────────────────────────────────────────┘
```

---

## 📈 Admin's Financial Dashboard View

This is what the admin sees when managing money:

```
┌─────────────────────────────────────────────────┐
│           VENDOR: Royal Costumes                 │
│           Plan: Basic (10% commission)           │
├─────────────────────────────────────────────────┤
│                                                   │
│  Total Revenue (all orders):    ₹1,50,000        │
│  Total Commission Earned:       ₹15,000          │
│  Total Payable to Vendor:       ₹1,35,000        │
│                                                   │
│  Already Settled (paid):        ₹1,00,000        │
│  Pending Settlement:            ₹35,000          │
│                                                   │
│  ┌─────────────────────────────────────────┐     │
│  │ ⚠️  You owe this vendor ₹35,000         │     │
│  │     Create a settlement to pay them     │     │
│  └─────────────────────────────────────────┘     │
│                                                   │
└─────────────────────────────────────────────────┘
```

---

## 🔄 Summary — The Whole Picture in One View

```
┌──────────────────────────────────────────────────────────┐
│                                                            │
│   CUSTOMER buys costume for ₹1,000                         │
│        │                                                   │
│        ├──► Pays online (Razorpay)                         │
│        │    or Cash on Delivery                            │
│        │                                                   │
│        ▼                                                   │
│   ORDER is created with:                                   │
│   • Items + prices                                         │
│   • Tax calculated                                         │
│   • Commission calculated (based on vendor's plan NOW)     │
│   • Vendor payable = Total - Commission                    │
│   • These numbers are LOCKED forever for this order        │
│        │                                                   │
│        ▼                                                   │
│   VENDOR fulfills order:                                   │
│   Accept → Prepare → Ship → Deliver                       │
│        │                                                   │
│        ▼                                                   │
│   ADMIN settles payment:                                   │
│   • Groups completed orders                                │
│   • Calculates total payable                               │
│   • Transfers money to vendor's bank (SETTLEMENT)          │
│   • OR collects commission from vendor (COLLECTION for COD)│
│   • Records the transaction with proof                     │
│   • Everything is audit-logged                             │
│        │                                                   │
│        ▼                                                   │
│   EVERYONE IS HAPPY:                                       │
│   • Customer got their costume 🎭                          │
│   • Vendor got paid (minus commission) 💰                  │
│   • Glanz earned commission 📈                             │
│   • Everything is tracked & auditable 📋                   │
│                                                            │
└──────────────────────────────────────────────────────────┘
```

### Revenue Model Summary

| Revenue Source | How It Works | Amount |
|---------------|-------------|--------|
| **Order Commission** | Percentage cut from every order | 5-10% per order |
| **Subscription Fees** | Monthly fee for Pro/Enterprise plans | Monthly recurring |
| **Total = Commission + Subscriptions** | The more orders = the more Glanz earns | Scales with volume |
