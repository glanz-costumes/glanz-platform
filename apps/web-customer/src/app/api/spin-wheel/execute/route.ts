import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createAdminClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";

type CouponData = {
  id: string;
  code: string;
  is_active: boolean;
  starts_at: string | null;
  expires_at: string | null;
  usage_count: number | null;
  total_max_uses: number | null;
};

type RawSlice = {
  id: string;
  label: string;
  color: string;
  probability: number;
  result_type: "coupon" | "no_win";
  coupon_id: string | null;
  coupons?: CouponData | CouponData[] | null;
};

async function executeSpinFallback(campaignId: string, userId: string) {
  const admin = createAdminClient();
  const now = new Date();

  const { data: settingsRows, error: settingsError } = await admin
    .from("platform_settings")
    .select("setting_value, updated_at")
    .eq("setting_key", "spin_wheel_settings")
    .order("updated_at", { ascending: false })
    .limit(1);

  if (settingsError) {
    return { status: 500, payload: { error: "Failed to read spin settings" } };
  }

  const isEnabled = settingsRows?.[0]?.setting_value?.is_enabled;
  if (!isEnabled) {
    return { status: 403, payload: { error: "Spin Wheel is currently disabled" } };
  }

  const { data: campaign, error: campaignError } = await admin
    .from("spin_wheel_campaigns")
    .select("*")
    .eq("id", campaignId)
    .eq("is_active", true)
    .single();

  if (campaignError || !campaign) {
    return { status: 404, payload: { error: "Invalid or inactive campaign" } };
  }

  if (campaign.start_date && new Date(campaign.start_date) > now) {
    return { status: 400, payload: { error: "Campaign has not started yet" } };
  }

  if (campaign.end_date && new Date(campaign.end_date) < now) {
    return { status: 400, payload: { error: "Campaign has ended" } };
  }

  const todayUtc = now.toISOString().slice(0, 10);
  const maxSpinsPerDay = Math.max(1, Number(campaign.max_spins_per_user_per_day || 1));

  const { count: spinsTodayCount, error: spinsCountError } = await admin
    .from("user_spins_log")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("campaign_id", campaignId)
    .eq("spin_day", todayUtc);

  if (spinsCountError) {
    return { status: 500, payload: { error: "Failed to validate daily spin limit" } };
  }

  if ((spinsTodayCount || 0) >= maxSpinsPerDay) {
    return {
      status: 429,
      payload: {
        error: maxSpinsPerDay === 1
          ? "You have already spun the wheel for this campaign today."
          : `You have reached today's spin limit (${maxSpinsPerDay}) for this campaign.`,
      },
    };
  }

  const { data: slicesData, error: slicesError } = await admin
    .from("spin_wheel_slices")
    .select(`
      id,
      label,
      color,
      probability,
      result_type,
      coupon_id,
      coupons (
        id,
        code,
        is_active,
        starts_at,
        expires_at,
        usage_count,
        total_max_uses
      )
    `)
    .eq("campaign_id", campaignId);

  if (slicesError || !slicesData || slicesData.length === 0) {
    return { status: 400, payload: { error: "No slices configured for this campaign" } };
  }

  const slices = slicesData as RawSlice[];

  let totalProbability = 0;
  const activeSlices = slices.map((slice) => {
    let activeProb = Number(slice.probability);
    const coupon = Array.isArray(slice.coupons) ? slice.coupons[0] : slice.coupons;

    if (slice.result_type === "coupon" && coupon) {
      const usageCount = coupon.usage_count || 0;
      const maxUses = coupon.total_max_uses;
      if (maxUses !== null && usageCount >= maxUses) {
        activeProb = 0;
      }
    }

    if (slice.result_type === "coupon") {
      const isMissingCoupon = !coupon;
      const isInactiveCoupon = coupon?.is_active === false;
      const notStarted = Boolean(coupon?.starts_at) && new Date(coupon?.starts_at as string) > now;
      const expired = Boolean(coupon?.expires_at) && new Date(coupon?.expires_at as string) < now;

      if (isMissingCoupon || isInactiveCoupon || notStarted || expired) {
        activeProb = 0;
      }
    }

    totalProbability += activeProb;
    return { ...slice, coupons: coupon, activeProb };
  });

  if (totalProbability <= 0) {
    return { status: 400, payload: { error: "No available prizes at this time" } };
  }

  const randomValue = Math.random() * totalProbability;
  let cumulative = 0;
  let winningSlice: any = activeSlices[0];

  for (const slice of activeSlices) {
    cumulative += slice.activeProb;
    if (randomValue <= cumulative) {
      winningSlice = slice;
      break;
    }
  }

  if (winningSlice.result_type === "coupon") {
    const coupon = winningSlice.coupons as CouponData | null;
    const invalidWinner =
      !coupon ||
      coupon.is_active === false ||
      (coupon.starts_at && new Date(coupon.starts_at) > now) ||
      (coupon.expires_at && new Date(coupon.expires_at) < now);

    if (invalidWinner) {
      const noWinSlice = activeSlices.find((s: any) => s.result_type === "no_win" && s.activeProb > 0);
      if (noWinSlice) {
        winningSlice = noWinSlice;
      } else {
        winningSlice = {
          ...winningSlice,
          result_type: "no_win",
          coupon_id: null,
          coupons: null,
          label: "Better Luck Next Time",
        };
      }
    }
  }

  const wonCouponCode =
    winningSlice.result_type === "coupon" && winningSlice.coupons
      ? winningSlice.coupons.code
      : null;

  const { error: logError } = await admin
    .from("user_spins_log")
    .insert({
      user_id: userId,
      campaign_id: campaignId,
      slice_id: winningSlice.id,
      won_coupon_code: wonCouponCode,
    });

  if (logError) {
    if (logError.code === "23505") {
      return {
        status: 429,
        payload: { error: "You have already spun the wheel for this campaign today." },
      };
    }

    return { status: 500, payload: { error: "Failed to save spin result" } };
  }

  return {
    status: 200,
    payload: {
      message: "Spin executed successfully",
      result: {
        slice_id: winningSlice.id,
        label: winningSlice.label,
        result_type: winningSlice.result_type,
        coupon_id: winningSlice.coupon_id,
        coupon_code: wonCouponCode,
      },
    },
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const campaignId = body?.campaign_id;

    if (!campaignId) {
      return NextResponse.json({ error: "campaign_id is required" }, { status: 400 });
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => {
                cookieStore.set(name, value, options);
              });
            } catch {
              // no-op in server contexts where setting cookies is not allowed
            }
          },
        },
      }
    );

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.access_token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let edgeResponse: Response | null = null;

    try {
      edgeResponse = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/execute-spin`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.access_token}`,
            "apikey": process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          },
          body: JSON.stringify({ campaign_id: campaignId }),
        }
      );
    } catch {
      edgeResponse = null;
    }

    if (edgeResponse) {
      const raw = await edgeResponse.text();
      let payload: any;

      try {
        payload = raw ? JSON.parse(raw) : {};
      } catch {
        payload = { error: raw || "Invalid response from execute-spin" };
      }

      const isMissingFunction =
        edgeResponse.status === 404 && payload?.code === "NOT_FOUND";

      if (!isMissingFunction) {
        return NextResponse.json(payload, { status: edgeResponse.status });
      }
    }

    const fallbackResult = await executeSpinFallback(campaignId, session.user.id);
    return NextResponse.json(fallbackResult.payload, { status: fallbackResult.status });
  } catch (error: any) {
    console.error("[spin-wheel-execute][POST] Unexpected error:", error?.message || error);
    return NextResponse.json({ error: "Failed to execute spin" }, { status: 500 });
  }
}