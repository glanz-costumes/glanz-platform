import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server-auth-utils";

// GET - List user spin allocations
export async function GET(request: NextRequest) {
  try {
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const campaignId = searchParams.get("campaign_id");
    const userId = searchParams.get("user_id");
    const periodType = searchParams.get("period_type");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");

    let query = supabase
      .from("user_spin_allocations")
      .select("*, campaign:spin_wheel_campaigns(id, name), user:auth.users(id, email)", { count: "exact" });

    if (campaignId) {
      query = query.eq("campaign_id", campaignId);
    }
    if (userId) {
      query = query.eq("user_id", userId);
    }
    if (periodType) {
      query = query.eq("period_type", periodType);
    }

    // Pagination
    const from = (page - 1) * limit;
    const to = from + limit - 1;
    query = query.range(from, to).order("created_at", { ascending: false });

    const { data: allocations, count, error } = await query;

    if (error) {
      console.error("[spin-wheel-allocations][GET] Error fetching allocations:", error);
      return NextResponse.json(
        { error: "Failed to fetch allocations" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      allocations: allocations || [],
      total: count || 0,
      page,
      limit,
    });
  } catch (error: any) {
    console.error("[spin-wheel-allocations][GET] Unexpected error:", error);
    return NextResponse.json(
      { error: "Failed to fetch user spin allocations" },
      { status: 500 }
    );
  }
}

// POST - Create a user spin allocation
export async function POST(request: NextRequest) {
  try {
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
    }

    const data = await request.json();
    const { campaign_id, user_id, period_type, allocated_spins, bonus_reason, expires_at } = data;

    // Validate required fields
    if (!campaign_id || !user_id || !period_type || !allocated_spins) {
      return NextResponse.json(
        { error: "campaign_id, user_id, period_type, and allocated_spins are required" },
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

    // Validate allocated_spins
    if (typeof allocated_spins !== "number" || allocated_spins < 1) {
      return NextResponse.json(
        { error: "allocated_spins must be a positive integer" },
        { status: 400 }
      );
    }

    // Verify campaign exists
    const { data: campaign } = await supabase
      .from("spin_wheel_campaigns")
      .select("id")
      .eq("id", campaign_id)
      .single();

    if (!campaign) {
      return NextResponse.json(
        { error: "Campaign not found" },
        { status: 404 }
      );
    }

    // Verify user exists
    const { data: userData } = await supabase.auth.admin.getUserById(user_id);
    if (!userData.user) {
      return NextResponse.json(
        { error: "User not found" },
        { status: 404 }
      );
    }

    // Create allocation
    const { data: allocation, error: allocError } = await supabase
      .from("user_spin_allocations")
      .insert({
        campaign_id,
        user_id,
        period_type,
        allocated_spins,
        bonus_reason: bonus_reason || null,
        expires_at: expires_at || null,
        created_by: user.id,
      })
      .select()
      .single();

    if (allocError) {
      if (allocError.code === "23505") {
        return NextResponse.json(
          { error: "An allocation for this user, campaign, and period already exists" },
          { status: 409 }
        );
      }
      console.error("[spin-wheel-allocations][POST] Error creating allocation:", allocError);
      return NextResponse.json(
        { error: "Failed to create allocation" },
        { status: 500 }
      );
    }

    return NextResponse.json(allocation, { status: 201 });
  } catch (error: any) {
    console.error("[spin-wheel-allocations][POST] Unexpected error:", error);
    return NextResponse.json(
      { error: "Failed to create user spin allocation" },
      { status: 500 }
    );
  }
}
