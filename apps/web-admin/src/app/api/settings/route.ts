/**
 * Settings API Route
 * GET: Fetch all platform settings
 * PUT: Update platform settings
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@glanz/supabase-client";
import { verifyAdminAuth } from "@/lib/server-auth-utils";

export async function GET(request: NextRequest) {
  try {
    // Verify admin authentication
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Fetch all active settings - only needed columns
    const { data: settings, error } = await supabase
      .from("platform_settings")
      .select("id, setting_key, setting_type, setting_value, description, is_active, updated_by, created_at, updated_at")
      .eq("is_active", true)
      .order("setting_type", { ascending: true })
      .order("setting_key", { ascending: true });

    if (error) {
      console.error("Error fetching settings:", error);
      return NextResponse.json(
        { error: "Failed to fetch settings", details: error.message },
        { status: 500 }
      );
    }

    // Organize settings by type
    const organizedSettings: Record<string, any[]> = {};
    settings?.forEach((setting) => {
      if (!organizedSettings[setting.setting_type]) {
        organizedSettings[setting.setting_type] = [];
      }
      organizedSettings[setting.setting_type].push({
        key: setting.setting_key,
        value: setting.setting_value,
        description: setting.description,
        updated_at: setting.updated_at,
      });
    });

    return NextResponse.json({
      settings: organizedSettings,
      raw: settings,
    });
  } catch (error: any) {
    console.error("Settings API error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Verify admin authentication
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { setting_key, setting_value, description } = body;

    if (!setting_key || !setting_value) {
      return NextResponse.json(
        { error: "setting_key and setting_value are required" },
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

    // Update or insert setting
    const { data, error } = await supabase
      .from("platform_settings")
      .upsert(
        {
          setting_key,
          setting_value: validatedValue,
          description: description || null,
          updated_by: user.id,
          is_active: true,
        },
        {
          onConflict: "setting_key",
        }
      )
      .select()
      .single();

    if (error) {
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
    console.error("Settings update error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error.message },
      { status: 500 }
    );
  }
}
