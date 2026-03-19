import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server-auth-utils";

function isCouponsTableMissing(error: any): boolean {
  return error?.code === "42P01" || String(error?.message || "").toLowerCase().includes("relation \"coupons\"");
}

const ALLOWED_UPDATE_FIELDS = new Set([
  "name",
  "code",
  "discount_type",
  "discount_value",
  "min_order_amount",
  "max_discount_amount",
  "max_uses_per_user",
  "total_max_uses",
  "starts_at",
  "expires_at",
  "is_active",
  "applicable_product_ids",
  "applicable_category_ids",
  "applicable_vendor_ids",
]);

const ALLOWED_DISCOUNT_TYPES = new Set(["percentage", "fixed_amount", "free_shipping"]);

function parseNumber(value: any): number | null {
  if (value === undefined || value === null || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseOptionalDate(value: any): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function normalizeUuidArray(value: any): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item === "string" && item.trim().length > 0);
}

function validatePatchPayload(body: any) {
  const allowExpiredActive = body?.allow_expired_active === true;
  const updatePayload: Record<string, any> = {};

  for (const key of Object.keys(body || {})) {
    if (ALLOWED_UPDATE_FIELDS.has(key)) {
      updatePayload[key] = body[key];
    }
  }

  if (Object.keys(updatePayload).length === 0) {
    return { error: "No valid fields were provided for update" };
  }

  if ("code" in updatePayload) {
    const normalizedCode = String(updatePayload.code || "").trim().toUpperCase();
    if (!normalizedCode) return { error: "Coupon code cannot be empty" };
    updatePayload.code = normalizedCode;
  }

  if ("name" in updatePayload) {
    const normalizedName = String(updatePayload.name || "").trim();
    if (!normalizedName) return { error: "Coupon name cannot be empty" };
    updatePayload.name = normalizedName;
  }

  if ("discount_type" in updatePayload) {
    const type = String(updatePayload.discount_type || "").trim();
    if (!ALLOWED_DISCOUNT_TYPES.has(type)) return { error: "Invalid discount type" };
    updatePayload.discount_type = type;
  }

  if ("discount_value" in updatePayload) {
    const value = parseNumber(updatePayload.discount_value);
    if (value === null || value <= 0) return { error: "Discount value must be greater than 0" };
    updatePayload.discount_value = value;
  }

  if ("min_order_amount" in updatePayload) {
    const value = parseNumber(updatePayload.min_order_amount);
    if (value === null || value < 0) return { error: "Minimum order amount cannot be negative" };
    updatePayload.min_order_amount = value;
  }

  if ("max_discount_amount" in updatePayload) {
    const value = parseNumber(updatePayload.max_discount_amount);
    if (value !== null && value < 0) return { error: "Maximum discount amount cannot be negative" };
    updatePayload.max_discount_amount = value;
  }

  if ("max_uses_per_user" in updatePayload) {
    const value = parseNumber(updatePayload.max_uses_per_user);
    if (value === null || !Number.isInteger(value) || value < 1) {
      return { error: "Max uses per user must be at least 1" };
    }
    updatePayload.max_uses_per_user = value;
  }

  if ("total_max_uses" in updatePayload) {
    const value = parseNumber(updatePayload.total_max_uses);
    if (value !== null && (!Number.isInteger(value) || value < 1)) {
      return { error: "Total max uses must be at least 1" };
    }
    updatePayload.total_max_uses = value;
  }

  if ("starts_at" in updatePayload) {
    const value = parseOptionalDate(updatePayload.starts_at);
    if (!value) return { error: "Invalid start date" };
    updatePayload.starts_at = value;
  }

  if ("expires_at" in updatePayload) {
    if (!updatePayload.expires_at) {
      updatePayload.expires_at = null;
    } else {
      const value = parseOptionalDate(updatePayload.expires_at);
      if (!value) return { error: "Invalid expiry date" };
      updatePayload.expires_at = value;
    }
  }

  if ("applicable_product_ids" in updatePayload) {
    updatePayload.applicable_product_ids = normalizeUuidArray(updatePayload.applicable_product_ids);
  }
  if ("applicable_category_ids" in updatePayload) {
    updatePayload.applicable_category_ids = normalizeUuidArray(updatePayload.applicable_category_ids);
  }
  if ("applicable_vendor_ids" in updatePayload) {
    updatePayload.applicable_vendor_ids = normalizeUuidArray(updatePayload.applicable_vendor_ids);
  }

  if ("is_active" in updatePayload) {
    updatePayload.is_active = Boolean(updatePayload.is_active);
  }

  if ("discount_type" in updatePayload && "discount_value" in updatePayload) {
    if (updatePayload.discount_type === "percentage" && updatePayload.discount_value > 100) {
      return { error: "Percentage discount cannot be more than 100" };
    }
  }

  if (updatePayload.starts_at && updatePayload.expires_at) {
    if (new Date(updatePayload.expires_at) < new Date(updatePayload.starts_at)) {
      return { error: "Expiry date must be after start date" };
    }
  }

  if (
    updatePayload.is_active === true &&
    updatePayload.expires_at &&
    new Date(updatePayload.expires_at) < new Date() &&
    !allowExpiredActive
  ) {
    return { error: "Cannot keep coupon active with an already expired date" };
  }

  updatePayload.updated_at = new Date().toISOString();
  return { payload: updatePayload };
}

async function isCouponAttachedToActiveCampaign(supabase: any, couponId: string): Promise<boolean> {
  const { data: activeCampaigns, error: activeCampaignErr } = await supabase
    .from("spin_wheel_campaigns")
    .select("id")
    .eq("is_active", true);

  if (activeCampaignErr) throw activeCampaignErr;

  const campaignIds = (activeCampaigns || []).map((campaign: any) => campaign.id);
  if (campaignIds.length === 0) return false;

  const { data: slices, error: sliceErr } = await supabase
    .from("spin_wheel_slices")
    .select("id")
    .eq("coupon_id", couponId)
    .in("campaign_id", campaignIds)
    .limit(1);

  if (sliceErr) throw sliceErr;
  return Boolean(slices && slices.length > 0);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: coupon, error } = await supabase
      .from("coupons")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      if (isCouponsTableMissing(error)) {
        return NextResponse.json(
          {
            error: "Coupons feature is not initialized in database. Apply migration: supabase/migrations/20260314135500_spin_wheel_schema.sql",
            migrationRequired: true,
          },
          { status: 503 }
        );
      }
      throw error;
    }

    return NextResponse.json({ coupon });
  } catch (error: any) {
    console.error("Coupon Detail GET Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = validatePatchPayload(body);
    if ("error" in validation) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    if (validation.payload.is_active === false) {
      const isAttached = await isCouponAttachedToActiveCampaign(supabase, id);
      if (isAttached) {
        return NextResponse.json(
          {
            error:
              "This coupon is linked to an active spin wheel campaign. Remove it from active wheel slices before disabling.",
          },
          { status: 409 }
        );
      }
    }
    
    const { data: coupon, error } = await supabase
      .from("coupons")
      .update(validation.payload)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (isCouponsTableMissing(error)) {
        return NextResponse.json(
          {
            error: "Coupons feature is not initialized in database. Apply migration: supabase/migrations/20260314135500_spin_wheel_schema.sql",
            migrationRequired: true,
          },
          { status: 503 }
        );
      }
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "Coupon code already exists. Please use a unique code." },
          { status: 409 }
        );
      }
      throw error;
    }

    return NextResponse.json({ coupon });
  } catch (error: any) {
    console.error("Coupon Detail PATCH Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isAttached = await isCouponAttachedToActiveCampaign(supabase, id);
    if (isAttached) {
      return NextResponse.json(
        {
          error:
            "This coupon is linked to an active spin wheel campaign. Remove it from active wheel slices before deleting.",
        },
        { status: 409 }
      );
    }

    const { error } = await supabase
      .from("coupons")
      .delete()
      .eq("id", id);

    if (error) {
      if (isCouponsTableMissing(error)) {
        return NextResponse.json(
          {
            error: "Coupons feature is not initialized in database. Apply migration: supabase/migrations/20260314135500_spin_wheel_schema.sql",
            migrationRequired: true,
          },
          { status: 503 }
        );
      }
      throw error;
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Coupon Detail DELETE Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
