import { NextRequest, NextResponse } from "next/server";
import { createServerClient, createAdminClient } from "@glanz/supabase-client";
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
  userId: string
): Promise<{ limitsRemaining: LimitsRemaining; error?: string }> {
  // Use the optimized RPC to get all limits and usage in one call
  const { data: rpcData, error: rpcError } = await admin.rpc(
    "list_user_limits_and_usage",
    {
      p_user_id: userId,
      p_campaign_id: campaignId,
    }
  );

  if (rpcError) {
    console.error("RPC Error fetching spin limits:", rpcError);
    return {
      limitsRemaining: {},
      error: `RPC Error: ${rpcError.message || "Unknown error"} (${rpcError.code || "No code"})`,
    };
  }

  const limitsRemaining: LimitsRemaining = {};

  if (rpcData && rpcData.length > 0) {
    rpcData.forEach((row: any) => {
      // Map the prefixed column names from the SQL (out_*)
      limitsRemaining[row.out_period_type] = {
        used: row.out_spins_used || 0,
        bonus: row.out_bonus_allocated || 0,
        limit: row.out_limit_count || 0,
        total_available: row.out_total_available || 0,
        remaining: Math.max(0, (row.out_total_available || 0) - (row.out_spins_used || 0)),
      };
    });
  } else {
    // If no data returned, initialize with defaults
    ['daily', 'weekly', 'monthly', 'yearly'].forEach(period => {
      limitsRemaining[period] = {
        used: 0,
        bonus: 0,
        limit: 0,
        total_available: 0,
        remaining: 0
      };
    });
  }

  return { limitsRemaining };
}

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    
    if (authError || !user) {
      console.error("[my-limits] Auth error:", authError);
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const admin = createAdminClient();

    // Get active campaign from settings
    const { data: settings, error: settingsError } = await admin
      .from("platform_settings")
      .select("setting_value")
      .eq("setting_key", "spin_wheel_settings")
      .order("updated_at", { ascending: false })
      .limit(1);

    if (settingsError || !settings?.length) {
      console.error("[my-limits] Platform settings error:", settingsError);
      return NextResponse.json(
        { error: "Spin wheel not configured" },
        { status: 404 }
      );
    }

    let campaignId = settings[0].setting_value?.campaign_id;
    let campaign = null;

    if (campaignId) {
      // Get campaign details by ID
      const { data: specificCampaign } = await admin
        .from("spin_wheel_campaigns")
        .select("*")
        .eq("id", campaignId)
        .eq("is_active", true)
        .maybeSingle();
      campaign = specificCampaign;
    }

    // Fallback: If no campaign ID in settings or campaign not found/inactive, 
    // fetch the latest active campaign
    if (!campaign) {
      const { data: activeCampaign } = await admin
        .from("spin_wheel_campaigns")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      
      campaign = activeCampaign;
      campaignId = activeCampaign?.id;
    }

    if (!campaign) {
      return NextResponse.json(
        { error: "No active campaign found" },
        { status: 404 }
      );
    }

    // Get user's spin limits
    const { limitsRemaining, error } = await getMySpinLimits(
      admin,
      campaignId,
      user.id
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
    console.error("[my-limits] Unexpected Error:", error);
    return NextResponse.json(
      { error: `Internal server error: ${error.message || "Unknown error"}` },
      { status: 500 }
    );
  }
}
