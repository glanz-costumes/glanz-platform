import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createAdminClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";

type LimitsRemaining = Record<
  string,
  {
    used: number;
    bonus: number;
    limit: number;
    total_available: number;
    remaining: number;
  }
>;

async function getMySpinLimits(
  admin: any,
  campaignId: string,
  userId: string,
  campaign: any
): Promise<{ limitsRemaining: LimitsRemaining; error?: string }> {
  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10);

  // Fetch policies
  const { data: policies, error: policiesError } = await admin
    .from("spin_limit_policies")
    .select("*")
    .eq("campaign_id", campaignId)
    .eq("is_active", true);

  if (policiesError) {
    return {
      limitsRemaining: {},
      error: "Failed to fetch spin limits",
    };
  }

  // Fallback to campaign's daily limit if no policies exist
  const defaultMaxSpinsPerDay = Math.max(
    1,
    Number(campaign.max_spins_per_user_per_day || 1)
  );
  const activePolicies =
    policies && policies.length > 0
      ? policies
      : [
          {
            period_type: "daily",
            limit_count: defaultMaxSpinsPerDay,
            is_active: true,
          },
        ];

  const limitsRemaining: LimitsRemaining = {};

  // Helper to calculate period boundaries
  const getPeriodBoundary = (type: string, checkDate: Date) => {
    switch (type) {
      case "daily":
        return { start: todayUtc, end: todayUtc };
      case "weekly": {
        const weekStart = new Date(checkDate);
        weekStart.setDate(weekStart.getDate() - weekStart.getDay());
        return {
          start: weekStart.toISOString().slice(0, 10),
          end: todayUtc,
        };
      }
      case "monthly": {
        const monthStart = new Date(checkDate);
        monthStart.setDate(1);
        return {
          start: monthStart.toISOString().slice(0, 10),
          end: todayUtc,
        };
      }
      default:
        return { start: todayUtc, end: todayUtc };
    }
  };

  // Check each policy
  for (const policy of activePolicies) {
    const boundary = getPeriodBoundary(policy.period_type, now);

    // Get spins used in this period
    const { count: spinsUsed, error: countError } = await admin
      .from("user_spins_log")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("campaign_id", campaignId)
      .eq("period_type", policy.period_type)
      .gte("period_start_date", boundary.start)
      .lte("period_end_date", boundary.end);

    if (countError) {
      console.error(`Error counting spins for ${policy.period_type}:`, countError);
      continue;
    }

    // Get bonus allocations for this period
    const { data: allocations, error: allocError } = await admin
      .from("user_spin_allocations")
      .select("allocated_spins")
      .eq("user_id", userId)
      .eq("campaign_id", campaignId)
      .eq("period_type", policy.period_type)
      .or(`expires_at.is.null,expires_at.gt.${now.toISOString()}`);

    if (allocError) {
      console.error(`Error fetching allocations for ${policy.period_type}:`, allocError);
      continue;
    }

    const bonusAllocated =
      allocations?.reduce((sum: number, a: any) => sum + a.allocated_spins, 0) ||
      0;
    const totalAvailable = policy.limit_count + bonusAllocated;
    const spinsUsedCount = spinsUsed || 0;
    const remaining = Math.max(0, totalAvailable - spinsUsedCount);

    limitsRemaining[policy.period_type] = {
      used: spinsUsedCount,
      bonus: bonusAllocated,
      limit: policy.limit_count,
      total_available: totalAvailable,
      remaining,
    };
  }

  return { limitsRemaining };
}

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL || "",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "",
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

    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError || !session?.user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const admin = createAdminClient();

    // Get active campaign
    const { data: settings, error: settingsError } = await admin
      .from("platform_settings")
      .select("setting_value")
      .eq("setting_key", "spin_wheel_settings")
      .order("updated_at", { ascending: false })
      .limit(1);

    if (settingsError || !settings?.length) {
      return NextResponse.json(
        { error: "Spin wheel not configured" },
        { status: 404 }
      );
    }

    const campaignId = settings[0].setting_value?.campaign_id;
    if (!campaignId) {
      return NextResponse.json(
        { error: "No active campaign" },
        { status: 404 }
      );
    }

    // Get campaign details
    const { data: campaign, error: campaignError } = await admin
      .from("spin_wheel_campaigns")
      .select("*")
      .eq("id", campaignId)
      .eq("is_active", true)
      .single();

    if (campaignError || !campaign) {
      return NextResponse.json(
        { error: "Active campaign not found" },
        { status: 404 }
      );
    }

    // Get user's spin limits
    const { limitsRemaining, error } = await getMySpinLimits(
      admin,
      campaignId,
      session.user.id,
      campaign
    );

    if (error) {
      return NextResponse.json(
        { error },
        { status: 500 }
      );
    }

    return NextResponse.json({
      campaign_id: campaignId,
      limits: limitsRemaining,
    });
  } catch (error: any) {
    console.error("[my-limits] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
