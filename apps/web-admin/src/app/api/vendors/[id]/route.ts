/**
 * Vendor Detail/Edit API
 * GET /api/vendors/[id] - Get vendor details
 * PUT /api/vendors/[id] - Update vendor
 * DELETE /api/vendors/[id] - Delete vendor
 * PATCH /api/vendors/[id] - Update vendor status
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { getCachedAdmin } from "@/lib/auth-cache";

// Indian states for validation
const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu and Kashmir", "Ladakh"
];

// Legacy verifyAdmin for backward compatibility
async function verifyAdmin(request: NextRequest, supabase: any) {
  const auth = await getCachedAdmin(request, supabase);
  if ("error" in auth) {
    return { error: auth.error, status: auth.status };
  }
  return { user: auth.user };
}

// GET - Get vendor details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createAdminClient();
    
    // Use cached auth verification (60s TTL)
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    // Select all vendor columns for full detail view
    const { data: vendor, error } = await supabase
      .from("vendors")
      .select("id, user_id, store_name, store_slug, description, logo_url, banner_url, status, subscription_plan, subscription_expires_at, subscription_start_date, subscription_end_date, subscription_amount_paid, subscription_payment_reference, subscription_status, business_name, owner_name, gst_number, pan_number, email, phone, alternate_phone, address_line1, address_line2, city, state, pincode, country, bank_account_number, bank_ifsc_code, bank_account_holder_name, bank_name, bank_upi, total_products, total_orders, total_revenue, rating_average, rating_count, approved_at, approved_by, shipping_charge, free_shipping_threshold, created_at, updated_at")
      .eq("id", id)
      .single();

    if (error || !vendor) {
      return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
    }

    return NextResponse.json({ vendor });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PUT - Update vendor details
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createAdminClient();
    
    // Use cached auth verification (60s TTL)
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const data = await request.json();
    const { 
      storeName, ownerName, phone, gstNumber, 
      addressLine1, city, state, pincode,
      shippingCharge, freeShippingThreshold
    } = data;

    // Validate state if provided
    if (state && !INDIAN_STATES.includes(state)) {
      return NextResponse.json({ error: "Invalid state" }, { status: 400 });
    }

    const { data: vendor, error } = await supabase
      .from("vendors")
      .update({
        store_name: storeName,
        business_name: ownerName,
        phone,
        gst_number: gstNumber || null,
        address_line1: addressLine1 || null,
        city: city || null,
        state: state || null,
        pincode: pincode || null,
        shipping_charge: shippingCharge !== undefined ? shippingCharge : 0,
        free_shipping_threshold: freeShippingThreshold !== undefined ? freeShippingThreshold : 0,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, vendor });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE - Delete vendor
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createAdminClient();
    
    // Use cached auth verification (60s TTL)
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    // Get vendor's user_id first
    const { data: vendor } = await supabase
      .from("vendors")
      .select("user_id")
      .eq("id", id)
      .single();

    if (!vendor) {
      return NextResponse.json({ error: "Vendor not found" }, { status: 404 });
    }

    // Delete vendor (will cascade to vendor_members)
    const { error: vendorError } = await supabase
      .from("vendors")
      .delete()
      .eq("id", id);

    if (vendorError) {
      return NextResponse.json({ error: vendorError.message }, { status: 500 });
    }

    // Delete user record
    await supabase.from("users").delete().eq("id", vendor.user_id);
    
    // Delete auth user
    await supabase.auth.admin.deleteUser(vendor.user_id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH - Update vendor status (approve/reject/suspend)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createAdminClient();
    
    // Use cached auth verification (60s TTL)
    const auth = await getCachedAdmin(request, supabase);
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { status, shippingCharge, freeShippingThreshold } = await request.json();
    
    const validStatuses = ["pending", "active", "suspended", "rejected", "inactive"];
    if (status && !validStatuses.includes(status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    };

    if (status) updateData.status = status;
    if (shippingCharge !== undefined) updateData.shipping_charge = shippingCharge;
    if (freeShippingThreshold !== undefined) updateData.free_shipping_threshold = freeShippingThreshold;

    // Set approved_at and approved_by when activating
    if (status === "active") {
      updateData.approved_at = new Date().toISOString();
      updateData.approved_by = auth.user.id;
    }

    const { data: vendor, error } = await supabase
      .from("vendors")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, vendor });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
