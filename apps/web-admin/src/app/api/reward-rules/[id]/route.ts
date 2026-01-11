/**
 * Reward Rule Detail API
 * GET /api/reward-rules/[id] - Get rule details
 * PATCH /api/reward-rules/[id] - Update rule
 * DELETE /api/reward-rules/[id] - Delete rule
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createAdminClient();
    const auth = await verifyAdmin(request, supabase);
    
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { data: rule, error } = await supabase
      .from("reward_rules")
      .select(`
        *,
        created_by_user:users!reward_rules_created_by_fkey(id, full_name, email),
        updated_by_user:users!reward_rules_updated_by_fkey(id, full_name, email)
      `)
      .eq("id", id)
      .single();

    if (error || !rule) {
      return NextResponse.json({ error: "Reward rule not found" }, { status: 404 });
    }

    return NextResponse.json({ reward_rule: rule });
  } catch (error: any) {
    console.error("Reward rule fetch error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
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

    // Build update object
    const updateData: any = {
      updated_at: new Date().toISOString(),
      updated_by: auth.user.id,
    };

    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (action_type !== undefined) updateData.action_type = action_type;
    if (calculation_type !== undefined) updateData.calculation_type = calculation_type;
    if (value !== undefined) updateData.value = value;
    if (max_cap_per_order !== undefined) updateData.max_cap_per_order = max_cap_per_order;
    if (max_cap_per_user !== undefined) updateData.max_cap_per_user = max_cap_per_user;
    if (max_cap_per_day !== undefined) updateData.max_cap_per_day = max_cap_per_day;
    if (expiry_days !== undefined) updateData.expiry_days = expiry_days;
    if (min_order_value !== undefined) updateData.min_order_value = min_order_value;
    if (applicable_to_all_vendors !== undefined) {
      updateData.applicable_to_all_vendors = applicable_to_all_vendors;
      if (!applicable_to_all_vendors) {
        updateData.vendor_ids = vendor_ids || null;
      } else {
        updateData.vendor_ids = null;
      }
    }
    if (active !== undefined) updateData.active = active;
    if (priority !== undefined) updateData.priority = priority;

    // Update rule
    const { data: rule, error } = await supabase
      .from("reward_rules")
      .update(updateData)
      .eq("id", id)
      .select(`
        *,
        updated_by_user:users!reward_rules_updated_by_fkey(id, full_name, email)
      `)
      .single();

    if (error || !rule) {
      return NextResponse.json({ error: error?.message || "Failed to update rule" }, { status: 500 });
    }

    // Log admin action
    try {
      await supabase.from("reward_admin_actions").insert({
        admin_id: auth.user.id,
        action_type: "RULE_UPDATED",
        target_type: "rule",
        target_id: id,
        details: updateData,
        ip_address: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || null,
        user_agent: request.headers.get("user-agent") || null,
      });
    } catch (auditError) {
      console.error("Failed to log admin action:", auditError);
    }

    return NextResponse.json({ reward_rule: rule });
  } catch (error: any) {
    console.error("Reward rule update error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = createAdminClient();
    const auth = await verifyAdmin(request, supabase);
    
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    // Get rule name for audit log
    const { data: rule } = await supabase
      .from("reward_rules")
      .select("name")
      .eq("id", id)
      .single();

    // Delete rule
    const { error } = await supabase
      .from("reward_rules")
      .delete()
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Log admin action
    try {
      await supabase.from("reward_admin_actions").insert({
        admin_id: auth.user.id,
        action_type: "RULE_DELETED",
        target_type: "rule",
        target_id: id,
        details: { rule_name: rule?.name },
        ip_address: request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || null,
        user_agent: request.headers.get("user-agent") || null,
      });
    } catch (auditError) {
      console.error("Failed to log admin action:", auditError);
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Reward rule deletion error:", error);
    return NextResponse.json({ error: error.message || "Internal server error" }, { status: 500 });
  }
}
