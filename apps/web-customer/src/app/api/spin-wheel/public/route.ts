import { NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
};

const DEFAULT_SPIN_WHEEL_SETTINGS = {
  is_enabled: false,
};

export async function GET() {
  try {
    const supabase = createAdminClient();

    const { data: settingsRows, error: settingsError } = await supabase
      .from("platform_settings")
      .select("setting_value, updated_at")
      .eq("setting_key", "spin_wheel_settings")
      .order("updated_at", { ascending: false })
      .limit(5);

    if (settingsError) {
      console.error("[spin-wheel-public][GET] Failed to fetch settings:", settingsError.message);
      return NextResponse.json({
        settings: DEFAULT_SPIN_WHEEL_SETTINGS,
        campaign: null,
        slices: [],
      }, { headers: NO_STORE_HEADERS });
    }

    if ((settingsRows || []).length > 1) {
      console.warn("[spin-wheel-public][GET] Multiple settings rows found. Using latest.", {
        count: settingsRows?.length,
      });
    }

    const settings = settingsRows?.[0]?.setting_value || DEFAULT_SPIN_WHEEL_SETTINGS;

    if (!settings?.is_enabled) {
      return NextResponse.json({
        settings,
        campaign: null,
        slices: [],
      }, { headers: NO_STORE_HEADERS });
    }

    const { data: campaigns, error: campaignError } = await supabase
      .from("spin_wheel_campaigns")
      .select("*")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(1);

    if (campaignError) {
      console.error("[spin-wheel-public][GET] Failed to fetch active campaign:", campaignError.message);
      return NextResponse.json({
        settings,
        campaign: null,
        slices: [],
      }, { headers: NO_STORE_HEADERS });
    }

    const campaign = campaigns?.[0] || null;

    if (!campaign) {
      return NextResponse.json({
        settings,
        campaign: null,
        slices: [],
      }, { headers: NO_STORE_HEADERS });
    }

    const { data: slices, error: slicesError } = await supabase
      .from("spin_wheel_slices")
      .select("*")
      .eq("campaign_id", campaign.id)
      .order("id", { ascending: true });

    if (slicesError) {
      console.error("[spin-wheel-public][GET] Failed to fetch slices:", slicesError.message);
      return NextResponse.json({
        settings,
        campaign,
        slices: [],
      }, { headers: NO_STORE_HEADERS });
    }

    return NextResponse.json({
      settings,
      campaign,
      slices: slices || [],
    }, { headers: NO_STORE_HEADERS });
  } catch (error: any) {
    console.error("[spin-wheel-public][GET] Unexpected error:", error?.message || error);
    return NextResponse.json({
      settings: DEFAULT_SPIN_WHEEL_SETTINGS,
      campaign: null,
      slices: [],
    }, { headers: NO_STORE_HEADERS });
  }
}
