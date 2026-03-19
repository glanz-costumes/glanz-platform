import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server-auth-utils";

function isCouponsTableMissing(error: any): boolean {
  return error?.code === "42P01" || String(error?.message || "").toLowerCase().includes("relation \"coupons\"");
}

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

function validateCouponPayload(body: any) {
  const allowPastExpiry = body?.allow_past_expiry === true;
  const normalizedCode = String(body?.code || "").trim().toUpperCase();
  const normalizedName = String(body?.name || "").trim();
  const discountType = String(body?.discount_type || "").trim();
  const discountValue = parseNumber(body?.discount_value);
  const minOrderAmount = parseNumber(body?.min_order_amount) ?? 0;
  const maxDiscountAmount = parseNumber(body?.max_discount_amount);
  const maxUsesPerUser = parseNumber(body?.max_uses_per_user) ?? 1;
  const totalMaxUses = parseNumber(body?.total_max_uses);
  const startsAt = parseOptionalDate(body?.starts_at) || new Date().toISOString();
  const expiresAt = body?.expires_at ? parseOptionalDate(body?.expires_at) : null;

  if (!normalizedCode) return { error: "Coupon code is required" };
  if (!normalizedName) return { error: "Coupon name is required" };
  if (!ALLOWED_DISCOUNT_TYPES.has(discountType)) {
    return { error: "Invalid discount type" };
  }
  if (discountValue === null || discountValue <= 0) {
    return { error: "Discount value must be greater than 0" };
  }
  if (discountType === "percentage" && discountValue > 100) {
    return { error: "Percentage discount cannot be more than 100" };
  }
  if (minOrderAmount < 0) {
    return { error: "Minimum order amount cannot be negative" };
  }
  if (maxDiscountAmount !== null && maxDiscountAmount < 0) {
    return { error: "Maximum discount amount cannot be negative" };
  }
  if (!Number.isInteger(maxUsesPerUser) || maxUsesPerUser < 1) {
    return { error: "Max uses per user must be at least 1" };
  }
  if (totalMaxUses !== null && (!Number.isInteger(totalMaxUses) || totalMaxUses < 1)) {
    return { error: "Total max uses must be at least 1" };
  }
  if (expiresAt && new Date(expiresAt) < new Date(startsAt)) {
    return { error: "Expiry date must be after start date" };
  }
  if (expiresAt && new Date(expiresAt) < new Date() && !allowPastExpiry) {
    return { error: "Expiry date cannot be in the past for a new coupon" };
  }

  return {
    payload: {
      code: normalizedCode,
      name: normalizedName,
      discount_type: discountType,
      discount_value: discountValue,
      min_order_amount: minOrderAmount,
      max_discount_amount: maxDiscountAmount,
      max_uses_per_user: maxUsesPerUser,
      total_max_uses: totalMaxUses,
      starts_at: startsAt,
      expires_at: expiresAt,
      is_active: body?.is_active !== false,
      applicable_product_ids: normalizeUuidArray(body?.applicable_product_ids),
      applicable_category_ids: normalizeUuidArray(body?.applicable_category_ids),
      applicable_vendor_ids: normalizeUuidArray(body?.applicable_vendor_ids),
    },
  };
}

export async function GET(request: NextRequest) {
  try {
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: coupons, error } = await supabase
      .from("coupons")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      // Feature can be deployed before DB migration is applied; do not hard-fail dashboard list.
      if (isCouponsTableMissing(error)) {
        return NextResponse.json({
          coupons: [],
          warning: "Coupons table is missing. Run migration: supabase/migrations/20260314135500_spin_wheel_schema.sql",
          migrationRequired: true,
        });
      }
      throw error;
    }

    return NextResponse.json({ coupons: coupons || [] });
  } catch (error: any) {
    console.error("Coupons GET Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = validateCouponPayload(body);
    if ("error" in validation) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const { data: coupon, error } = await supabase
      .from("coupons")
      .insert(validation.payload)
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
    console.error("Coupons POST Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
