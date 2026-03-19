import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server-auth-utils";

// GET - List spin limit policies for a campaign
export async function GET(request: NextRequest) {
  try {
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const campaignId = searchParams.get("campaign_id");

    if (!campaignId) {
      return NextResponse.json(
        { error: "campaign_id is required" },
        { status: 400 }
      );
    }

    // Verify campaign exists and is accessible
    const { data: campaign, error: campaignError } = await supabase
      .from("spin_wheel_campaigns")
      .select("id")
      .eq("id", campaignId)
      .single();

    if (campaignError || !campaign) {
      return NextResponse.json(
        { error: "Campaign not found" },
        { status: 404 }
      );
    }

    // Get all policies for this campaign
    const { data: policies, error: policiesError } = await supabase
      .from("spin_limit_policies")
      .select("*")
      .eq("campaign_id", campaignId)
      .order("period_type", { ascending: true });

    if (policiesError) {
      console.error("[spin-wheel-limits][GET] Error fetching policies:", policiesError);
      return NextResponse.json(
        { error: "Failed to fetch policies" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      campaign_id: campaignId,
      policies: policies || [],
    });
  } catch (error: any) {
    console.error("[spin-wheel-limits][GET] Unexpected error:", error);
    return NextResponse.json(
      { error: "Failed to fetch spin limit policies" },
      { status: 500 }
    );
  }
}

// POST - Create a new spin limit policy
export async function POST(request: NextRequest) {
  try {
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
    }

    const data = await request.json();
    const { campaign_id, period_type, limit_count, is_active, starts_at, ends_at } = data;

    // Validate required fields
    if (!campaign_id || !period_type || !limit_count) {
      return NextResponse.json(
        { error: "campaign_id, period_type, and limit_count are required" },
        { status: 400 }
      );
    }

    // Validate period_type
    const validPeriods = ["daily", "weekly", "monthly", "yearly"];
    if (!validPeriods.includes(period_type)) {
      return NextResponse.json(
        { error: "period_type must be: daily, weekly, monthly, or yearly" },
        { status: 400 }
      );
    }

    // Validate limit_count
    if (typeof limit_count !== "number" || limit_count < 1) {
      return NextResponse.json(
        { error: "limit_count must be a positive integer" },
        { status: 400 }
      );
    }

    // Verify campaign exists
    const { data: campaign, error: campaignError } = await supabase
      .from("spin_wheel_campaigns")
      .select("id")
      .eq("id", campaign_id)
      .single();

    if (campaignError || !campaign) {
      return NextResponse.json(
        { error: "Campaign not found" },
        { status: 404 }
      );
    }

    // Create policy
    const { data: policy, error: policyError } = await supabase
      .from("spin_limit_policies")
      .insert({
        campaign_id,
        period_type,
        limit_count,
        is_active: is_active !== false,
        starts_at: starts_at || null,
        ends_at: ends_at || null,
      })
      .select()
      .single();

    if (policyError) {
      if (policyError.code === "23505") {
        return NextResponse.json(
          { error: "A policy for this campaign and period already exists" },
          { status: 409 }
        );
      }
      console.error("[spin-wheel-limits][POST] Error creating policy:", policyError);
      return NextResponse.json(
        { error: "Failed to create policy" },
        { status: 500 }
      );
    }

    return NextResponse.json(policy, { status: 201 });
  } catch (error: any) {
    console.error("[spin-wheel-limits][POST] Unexpected error:", error);
    return NextResponse.json(
      { error: "Failed to create spin limit policy" },
      { status: 500 }
    );
  }
}
