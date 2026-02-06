# Razorpay Webhook Setup Guide - Complete Step-by-Step

This guide will walk you through setting up Razorpay webhooks to automatically update payment status in the admin panel.

---

## 📋 Overview

When a customer pays via Razorpay Payment Link, Razorpay sends a webhook event to your Supabase Edge Function. The webhook updates the payment status in your database so it shows in the admin panel.

**Webhook URL**: `https://dekelkpmdmskcewkwmqb.supabase.co/functions/v1/razorpay-webhook`

---

## 🔧 Part 1: Configure Webhook in Razorpay Dashboard

### Step 1: Login to Razorpay Dashboard

1. Go to: https://dashboard.razorpay.com
2. Login with your Razorpay account credentials

### Step 2: Navigate to Webhooks Settings

1. Click on **Settings** in the left sidebar
2. Click on **Webhooks** from the settings menu
3. You'll see a list of existing webhooks (if any)

### Step 3: Add New Webhook (or Edit Existing)

**If adding a NEW webhook:**
1. Click the **"Add New Webhook"** button (usually at top right)
2. Fill in the form:

**If editing an EXISTING webhook:**
1. Find your existing webhook in the list
2. Click on it or click the **Edit** button

### Step 4: Configure Webhook Details

Fill in the following fields:

#### **Webhook URL**
```
https://dekelkpmdmskcewkwmqb.supabase.co/functions/v1/razorpay-webhook
```

#### **Active Status**
- Toggle **"Active"** to **ON** (enabled)

#### **Events to Subscribe**

Select these events (check the boxes):

✅ **Required Events:**
- `payment_link.paid` - When customer pays via payment link
- `payment_link.expired` - When payment link expires (optional but recommended)

✅ **Optional Events (for backwards compatibility):**
- `order.paid` - For Razorpay Orders API (if you use it)

#### **Webhook Secret**

1. **If creating NEW webhook:**
   - Razorpay will generate a secret automatically
   - **COPY THIS SECRET** - you'll need it in Part 2
   - It looks like: `whsec_xxxxxxxxxxxxxxxxxxxxx`

2. **If editing EXISTING webhook:**
   - If secret is already set, you can view it or generate a new one
   - Click **"Show Secret"** or **"Generate New Secret"**
   - **COPY THE SECRET** - you'll need it in Part 2

### Step 5: Save Webhook

1. Click **"Create Webhook"** (for new) or **"Update Webhook"** (for existing)
2. Note down the webhook secret (you'll need it in Part 2)

---

## 🔐 Part 2: Add Webhook Secret to Supabase Edge Functions

The webhook function needs the secret to verify that requests are actually from Razorpay.

### Step 1: Login to Supabase Dashboard

1. Go to: https://supabase.com/dashboard
2. Login with your Supabase account
3. Select your project (the one with URL: `dekelkpmdmskcewkwmqb.supabase.co`)

### Step 2: Navigate to Edge Functions Settings

1. In the left sidebar, click on **Edge Functions**
2. Click on **Secrets** (you might see it as a tab or button)
   - Alternatively, go to: **Settings** → **Edge Functions** → **Secrets**

### Step 3: Add Webhook Secret

1. Click **"Add new secret"** or **"New Secret"** button
2. Fill in:

   **Secret Name:**
   ```
   RAZORPAY_WEBHOOK_SECRET
   ```
   *(Must be exactly this name - case sensitive)*

   **Secret Value:**
   ```
   [Paste the webhook secret from Razorpay here]
   ```
   *(The secret you copied from Part 1, Step 4)*

3. Click **"Add Secret"** or **"Save"**

### Step 4: Verify Secret Added

- You should see `RAZORPAY_WEBHOOK_SECRET` in the list of secrets
- The value will be hidden (shown as `••••••••`)

---

## 🚀 Part 3: Deploy/Redeploy the Webhook Function

The webhook function code has been updated. You need to deploy it to Supabase.

### Option A: Deploy via Supabase CLI (Recommended)

1. **Open terminal/command prompt**

2. **Navigate to your project directory:**
   ```bash
   cd "c:\Supportta Projects\Glanz Costumes\glanz-platform"
   ```

3. **Make sure Supabase CLI is installed:**
   ```bash
   supabase --version
   ```
   If not installed:
   ```bash
   npm install -g supabase
   ```

4. **Login to Supabase:**
   ```bash
   supabase login
   ```
   (This will open browser for authentication)

5. **Link to your project:**
   ```bash
   supabase link --project-ref dekelkpmdmskcewkwmqb
   ```

6. **Deploy the webhook function:**
   ```bash
   supabase functions deploy razorpay-webhook
   ```

### Option B: Deploy via Supabase Dashboard

1. Go to Supabase Dashboard → **Edge Functions**
2. Find **razorpay-webhook** in the list
3. Click **"Deploy"** or **"Redeploy"** button
4. Wait for deployment to complete

---

## ✅ Part 4: Verify Setup

### Step 1: Check Webhook in Razorpay Dashboard

1. Go to Razorpay Dashboard → **Settings** → **Webhooks**
2. Your webhook should show:
   - ✅ Active status
   - ✅ Correct URL
   - ✅ Events subscribed (payment_link.paid, etc.)

### Step 2: Test the Webhook (Optional)

1. Create a test order from admin panel with Razorpay payment
2. Complete the payment via the payment link
3. Check if payment status updates in admin panel

### Step 3: Check Webhook Logs

**In Razorpay Dashboard:**
1. Go to **Settings** → **Webhooks**
2. Click on your webhook
3. Check **"Webhook Logs"** tab
4. You should see delivery attempts and their status

**In Supabase Dashboard:**
1. Go to **Edge Functions** → **razorpay-webhook**
2. Check **"Logs"** tab
3. You should see webhook requests being processed

---

## 🔬 How to Check If the Webhook & Edge Function Are Working

Use these checks to confirm the webhook and Edge Function are working correctly.

### 1. Razorpay webhook logs (did Razorpay call your URL?)

1. Go to **Razorpay Dashboard** → **Settings** → **Webhooks**.
2. Open your webhook (the one pointing to `.../functions/v1/razorpay-webhook`).
3. Open the **Webhook Logs** (or **Delivery Logs**) tab.
4. After a real payment via Payment Link, you should see:
   - **Event:** `payment_link.paid`
   - **URL:** your Supabase function URL
   - **Status:** `200` = your Edge Function accepted and responded OK; `4xx`/`5xx` = failure

**If you see no logs:** Razorpay isn’t sending events (webhook inactive, wrong events, or no payment completed).  
**If status is 401:** Signature verification failed → `RAZORPAY_WEBHOOK_SECRET` in Supabase doesn’t match Razorpay.  
**If status is 500:** Your Edge Function threw an error → check Supabase logs (below).

### 2. Supabase Edge Function logs (is the function running and succeeding?)

1. Go to **Supabase Dashboard** → **Edge Functions**.
2. Click **razorpay-webhook**.
3. Open the **Logs** tab (or **Invocations**).
4. After a payment you should see:
   - An **invocation** for each webhook delivery.
   - **Status 200** = success.
   - Any **errors** (e.g. `Invalid signature`, `Webhook error: ...`) and stack traces.

**If you see "Invalid signature":** Update `RAZORPAY_WEBHOOK_SECRET` in Supabase to match Razorpay, then redeploy the function.  
**If you see DB/update errors:** Check that `payments.gateway_order_id` for the order matches the Payment Link ID Razorpay sends in the event (for `payment_link.paid` it’s `payload.payment_link.entity.id`).

### 3. End-to-end test (did the database and admin UI update?)

1. In **admin panel**, create an order and send the payment link to the customer (or to yourself).
2. Complete the payment using the link (use test mode in Razorpay if needed).
3. Check:
   - **Admin panel:** Order detail / list shows payment as **completed** and order as **confirmed** (no longer pending).
   - **Database (optional):** In Supabase **Table Editor**, `payments` row for that order has `status: completed` and `paid_at` set; `orders` has `status: confirmed`.

If step 3 fails but Razorpay logs show **200**, the function ran but the DB update might be wrong (e.g. wrong `gateway_order_id`). If Razorpay shows **4xx/5xx**, fix signature or function errors first.

### 4. Quick connectivity check (is the Edge Function URL reachable?)

- Open in browser or use curl:
  ```bash
  curl -i "https://YOUR_PROJECT_REF.supabase.co/functions/v1/razorpay-webhook"
  ```
- You should get **400** (e.g. "No signature provided"), not a connection/timeout error. That confirms the URL is reachable; real webhooks must be POST with `x-razorpay-signature` and body.

### 5. Optional: Test other Edge Functions

For **any** Edge Function (e.g. `generate-invoice`, `apply-rewards`):

1. **Supabase Dashboard** → **Edge Functions** → select the function → **Logs**.
2. Trigger the feature in your app that calls that function.
3. Confirm an invocation appears and status is **200** (or the expected code). Check logs for `console.log` / `console.error` output.

---

## 🔍 Troubleshooting

### Issue: Payment status not updating in admin panel

**Possible Causes:**

1. **Webhook not receiving events:**
   - Check Razorpay Dashboard → Webhooks → Webhook Logs
   - Look for failed deliveries
   - Check if events are being sent

2. **Webhook secret mismatch:**
   - Verify `RAZORPAY_WEBHOOK_SECRET` in Supabase matches Razorpay secret
   - Redeploy function after updating secret

3. **Wrong events subscribed:**
   - Ensure `payment_link.paid` event is enabled in Razorpay
   - Check webhook configuration in Razorpay Dashboard

4. **Function deployment failed:**
   - Check Supabase Edge Functions logs
   - Verify function code is deployed

### Issue: "Invalid signature" error in logs

- Webhook secret in Supabase doesn't match Razorpay secret
- Solution: Update `RAZORPAY_WEBHOOK_SECRET` in Supabase and redeploy

### Issue: Webhook URL not accessible

- Verify the URL is correct: `https://dekelkpmdmskcewkwmqb.supabase.co/functions/v1/razorpay-webhook`
- Test URL accessibility (should return 200 OK for GET requests)
- Check Supabase Edge Functions are enabled for your project

---

## 📝 Important Notes

1. **Two Different Webhook Functions:**

   You have TWO Razorpay functions:
   
   **a) `/functions/v1/razorpay`** (Customer Website)
   - Used for customer checkout payments
   - Handles payment verification when customers place orders directly
   - Already configured and working
   
   **b) `/functions/v1/razorpay-webhook`** (Admin Panel)
   - Used for admin-created orders with Payment Links
   - This is the one we just updated
   - Needs to be configured in Razorpay Dashboard

   **Both can work together** - they serve different purposes:
   - Customer orders → Use `razorpay` function
   - Admin-created orders → Use `razorpay-webhook` function
   
   You need to configure **`razorpay-webhook`** in Razorpay Dashboard (this guide).

2. **Webhook Secret Security:**
   - Never share or commit the webhook secret
   - Keep it secure in Supabase Secrets
   - If compromised, generate a new secret in Razorpay

3. **Event Types:**
   - `payment_link.paid` - Required for Payment Links
   - `payment_link.expired` - Recommended for expired links
   - `order.paid` - Only if you use Razorpay Orders API

4. **Testing:**
   - Test with small amounts first
   - Monitor logs after testing
   - Verify database updates after payment

---

## 🎯 Summary Checklist

- [ ] Webhook URL added in Razorpay Dashboard
- [ ] Webhook set to Active in Razorpay
- [ ] `payment_link.paid` event subscribed in Razorpay
- [ ] Webhook secret copied from Razorpay
- [ ] `RAZORPAY_WEBHOOK_SECRET` added to Supabase Edge Functions Secrets
- [ ] Webhook function deployed to Supabase
- [ ] Tested with a payment and verified status updates

---

## 📞 Need Help?

If you encounter issues:
1. Check Razorpay webhook logs
2. Check Supabase Edge Functions logs
3. Verify all configuration steps above
4. Test with a small payment first
