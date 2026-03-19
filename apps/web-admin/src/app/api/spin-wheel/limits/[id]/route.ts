import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server-auth-utils";

// DELETE - Remove a spin limit policy
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const { error } = await supabase
      .from("spin_limit_policies")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("[spin-wheel-limits][DELETE] Error deleting policy:", error);
      return NextResponse.json({ error: "Failed to delete policy" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("[spin-wheel-limits][DELETE] Unexpected error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT/PATCH - Update a spin limit policy
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: authError || "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const data = await request.json();
    const { limit_count, is_active, starts_at, ends_at } = data;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const updates: any = {};
    if (limit_count !== undefined) updates.limit_count = limit_count;
    if (is_active !== undefined) updates.is_active = is_active;
    if (starts_at !== undefined) updates.starts_at = starts_at;
    if (ends_at !== undefined) updates.ends_at = ends_at;
    updates.updated_at = new Date().toISOString();

    const { data: updatedPolicy, error } = await supabase
      .from("spin_limit_policies")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("[spin-wheel-limits][PUT] Error updating policy:", error);
      return NextResponse.json({ error: "Failed to update policy" }, { status: 500 });
    }

    return NextResponse.json(updatedPolicy);
  } catch (error: any) {
    console.error("[spin-wheel-limits][PUT] Unexpected error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
