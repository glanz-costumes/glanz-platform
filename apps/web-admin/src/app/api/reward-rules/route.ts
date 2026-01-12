/**
 * Reward Rules API
 * GET /api/reward-rules - List all reward rules
 * POST /api/reward-rules - Create new reward rule
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";

async function verifyAdmin(request: NextRequest, supabase: any) {
  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { error: "Unauthorized", status: 401 };
  }
  
  const token = authHeader.substring(7);
  const { data: { user }, error: authError } = await supabase.auth.getUser(token);
  
  if (authError || !user) {
    return { error: "Invalid token", status: 401 };
  }

  const { data: adminUser } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!adminUser || adminUser.role !== "admin") {
    return { error: "Forbidden", status: 403 };
  }

  return { user };
}

export async function GET(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    const auth = await verifyAdmin(request, supabase);
    
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get("active_only") === "true";

    let query = supabase
      .from("reward_rules")
      .select(`
        *,
        created_by_user:users!reward_rules_created_by_fkey(id, full_name, email),
        updated_by_user:users!reward_rules_updated_by_fkey(id, full_name, email)
      `)
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false });

    if (activeOnly) {
      query = query.eq("active", true);
    }

    const { data: rules, error } = await query;

    if (error) {
      console.error("Reward rules fetch error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ reward_rules: rules || [] });
  } catch (error: any) {
    console.error("Reward rules API error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createAdminClient();
    const auth = await verifyAdmin(request, supabase);
    
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = await request.json();
    const {
      name,
      description,
      action_type,
      calculation_type,
      value,
      max_cap_per_order,
      max_cap_per_user,
      max_cap_per_day,
      expiry_days,
      min_order_value,
      applicable_to_all_vendors,
      vendor_ids,
      active,
      priority,
    } = body;

    // Validation
    if (!name || !action_type || !calculation_type || value === undefined) {
      return NextResponse.json(
        { error: "Missing required fields: name, action_type, calculation_type, value" },
        { status: 400 }
      );
    }

    if (!["ORDER_COMPLETED", "FIRST_ORDER", "PROMOTIONAL", "REFERRAL"].includes(action_type)) {
      return NextResponse.json({ error: "Invalid action_type" }, { status: 400 });
    }

    if (!["percentage", "flat"].includes(calculation_type)) {
      return NextResponse.json({ error: "Invalid calculation_type" }, { status: 400 });
    }

    if (calculation_type === "percentage" && (value < 0 || value > 100)) {
      return NextResponse.json({ error: "Percentage value must be between 0 and 100" }, { status: 400 });
    }

    if (calculation_type === "flat" && value < 0) {
      return NextResponse.json({ error: "Flat value must be positive" }, { status: 400 });
    }

    // Create rule
    const { data: rule, error: createError } = await supabase
      .from("reward_rules")
      .insert({
        name,
        description: description || null,
        action_type,
        calculation_type,
        value,
        max_cap_per_order: max_cap_per_order || null,
        max_cap_per_user: max_cap_per_user || null,
        max_cap_per_day: max_cap_per_day || null,
        expiry_days: expiry_days || null,
        min_order_value: min_order_value || null,
        applicable_to_all_vendors: applicable_to_all_vendors !== false,
        vendor_ids: applicable_to_all_vendors === false && vendor_ids ? vendor_ids : null,
        active: active !== false,
        priority: priority || 0,
        created_by: auth.user.id,
        updated_by: auth.user.id,
      })
      .select(`
        *,
        created_by_user:users!reward_rules_created_by_fkey(id, full_name, email)
      `)
      .single();

    if (createError) {
      console.error("Reward rule creation error:", createError);
      return NextResponse.json({ error: createError.message }, { status: 500 });
    }

    // Log admin action
    try {
      await supabase.from("reward_admin_actions").insert({
        admin_id: auth.user.id,
        action_type: "RULE_CREATED",
        target_type: "rule",
        target_id: rule.id,
        details: { rule_name: name, action_type, calculation_type, value },
        ip_address: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || null,
        user_agent: request.headers.get("user-agent") || null,
      });
    } catch (auditError) {
      console.error("Failed to log admin action:", auditError);
      // Non-blocking
    }

    return NextResponse.json({ reward_rule: rule }, { status: 201 });
  } catch (error: any) {
    console.error("Reward rule creation error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
