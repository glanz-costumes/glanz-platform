import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createAdminClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const admin = createAdminClient();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          },
        },
      }
    );
    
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
          enrichedRewards = enrichedRewards.map(reward => ({
            ...reward,
            coupon: coupons.find(c => c.id === reward.coupon_id),
            coupons: coupons.find(c => c.id === reward.coupon_id),
          }));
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
