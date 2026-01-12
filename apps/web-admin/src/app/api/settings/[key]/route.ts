/**
 * Individual Setting API Route
 * GET: Fetch a specific setting by key
 * PUT: Update a specific setting by key
 * DELETE: Deactivate a setting (soft delete)
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyAdminAuth } from "@/lib/server-auth-utils";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    // Verify admin authentication
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { key } = await params;

    const { data: setting, error } = await supabase
      .from("platform_settings")
      .select("id, setting_key, setting_type, setting_value, description, is_active, updated_by, created_at, updated_at")
      .eq("setting_key", key)
      .eq("is_active", true)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json(
          { error: "Setting not found" },
          { status: 404 }
        );
      }
      console.error("Error fetching setting:", error);
      return NextResponse.json(
        { error: "Failed to fetch setting", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      setting: {
        key: setting.setting_key,
        value: setting.setting_value,
        type: setting.setting_type,
        description: setting.description,
        updated_at: setting.updated_at,
      },
    });
  } catch (error: any) {
    console.error("Setting API error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    // Verify admin authentication
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { key } = await params;
    const body = await request.json();
    const { setting_value, description } = body;

    if (!setting_value) {
      return NextResponse.json(
        { error: "setting_value is required" },
        { status: 400 }
      );
    }

    // Validate JSON value
    let validatedValue: any;
    try {
      validatedValue = typeof setting_value === "string" 
        ? JSON.parse(setting_value) 
        : setting_value;
    } catch (e) {
      return NextResponse.json(
        { error: "Invalid JSON in setting_value" },
        { status: 400 }
      );
    }

    // Update setting
    const { data, error } = await supabase
      .from("platform_settings")
      .update({
        setting_value: validatedValue,
        description: description || null,
        updated_by: user.id,
      })
      .eq("setting_key", key)
      .select()
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json(
          { error: "Setting not found" },
          { status: 404 }
        );
      }
      console.error("Error updating setting:", error);
      return NextResponse.json(
        { error: "Failed to update setting", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      setting: {
        key: data.setting_key,
        value: data.setting_value,
        description: data.description,
        updated_at: data.updated_at,
      },
    });
  } catch (error: any) {
    console.error("Setting update error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ key: string }> }
) {
  try {
    // Verify admin authentication
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { key } = await params;

    // Soft delete (deactivate) setting
    const { data, error } = await supabase
      .from("platform_settings")
      .update({
        is_active: false,
        updated_by: user.id,
      })
      .eq("setting_key", key)
      .select()
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json(
          { error: "Setting not found" },
          { status: 404 }
        );
      }
      console.error("Error deactivating setting:", error);
      return NextResponse.json(
        { error: "Failed to deactivate setting", details: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Setting deactivated successfully",
    });
  } catch (error: any) {
    console.error("Setting delete error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
