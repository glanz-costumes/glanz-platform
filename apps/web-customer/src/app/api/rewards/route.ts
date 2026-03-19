import { NextRequest, NextResponse } from "next/server";
import { createServerClient, createAdminClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    
    const admin = createAdminClient();
    
    // Get current user session
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      console.error("[rewards] Auth error:", authError);
      return NextResponse.json(
        { status: "unauthorized", rewards: [], error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Fetch user rewards (spin wheel wins)
    // Simple query first - fetch spin log entries with coupon IDs
    const { data: rewards, error } = await supabase
      .from("user_spins_log")
      .select("*")
      .eq("user_id", user.id)
      .not("coupon_id", "is", null)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("[rewards] Query error:", error);
      return NextResponse.json(
        { status: "error", rewards: [], error: "Failed to fetch rewards" },
        { status: 500 }
      );
    }

    // If we have rewards, fetch coupon details separately to avoid join issues
    let enrichedRewards = rewards || [];
    if (enrichedRewards.length > 0) {
      const couponIds = enrichedRewards
        .map(r => r.coupon_id)
        .filter(Boolean);

      if (couponIds.length > 0) {
        const { data: coupons, error: couponError } = await admin
          .from("coupons")
          .select("*")
          .in("id", couponIds);

        if (!couponError && coupons) {
          // Fetch Vendor names if any coupons have vendor restrictions
          const vendorIds = Array.from(new Set(coupons.flatMap(c => c.applicable_vendor_ids || [])));
          let vendorMap: Record<string, string> = {};
          if (vendorIds.length > 0) {
            const { data: vendors } = await admin.from("vendors").select("id, store_name").in("id", vendorIds);
            vendors?.forEach(v => vendorMap[v.id] = v.store_name);
          }

          // Fetch Category names if any coupons have category restrictions
          const categoryIds = Array.from(new Set(coupons.flatMap(c => c.applicable_category_ids || [])));
          let categoryMap: Record<string, string> = {};
          if (categoryIds.length > 0) {
            const { data: categories } = await admin.from("categories").select("id, name").in("id", categoryIds);
            categories?.forEach(c => categoryMap[c.id] = c.name);
          }

          enrichedRewards = enrichedRewards.map(reward => {
            const coupon = coupons.find(c => c.id === reward.coupon_id);
            if (coupon) {
              // Attach names for UI
              (coupon as any).applicable_vendor_names = (coupon.applicable_vendor_ids || []).map((id: string) => vendorMap[id]).filter(Boolean);
              (coupon as any).applicable_category_names = (coupon.applicable_category_ids || []).map((id: string) => categoryMap[id]).filter(Boolean);
            }
            return {
              ...reward,
              coupon,
              coupons: coupon, // for backwards compat
            };
          });
        }
      }
    }

    return NextResponse.json({ status: "ok", rewards: enrichedRewards });
  } catch (error: any) {
    console.error("[rewards] Catch error:", error?.message || error);
    return NextResponse.json(
      { status: "error", rewards: [], error: "Failed to fetch rewards" },
      { status: 500 }
    );
  }
}
