import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@glanz/supabase-client";
import { verifyAdminAuth } from "@/lib/server-auth-utils";

function parseProbability(value: any): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
}

const DEFAULT_SLICE_COLOR = "#94A3B8";

function validateSpinWheelPayload(campaign: any, slices: any[]) {
  if (!campaign || typeof campaign !== "object") {
    return "Campaign details are required";
  }
  if (!String(campaign.name || "").trim()) {
    return "Campaign name is required";
  }
  if (!Array.isArray(slices) || slices.length < 2) {
    return "At least 2 slices are required";
  }

  if (campaign.start_date && campaign.end_date) {
    const start = new Date(campaign.start_date);
    const end = new Date(campaign.end_date);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return "Campaign dates are invalid";
    }
    if (end < start) {
      return "Campaign end date must be after start date";
    }
  }

  let total = 0;
  for (const slice of slices) {
    if (!String(slice?.label || "").trim()) {
      return "Every slice must have a label";
    }
    const resultType = String(slice?.result_type || "");
    if (resultType !== "coupon" && resultType !== "no_win") {
      return "Slice result type must be coupon or no_win";
    }

    const probability = parseProbability(slice?.probability);
    if (!Number.isFinite(probability) || probability < 0 || probability > 100) {
      return "Each slice probability must be between 0 and 100";
    }
    total += probability;

    if (resultType === "coupon" && !slice?.coupon_id) {
      return "Coupon result slices must include a coupon";
    }
    if (resultType === "no_win" && slice?.coupon_id) {
      return "No-win slices cannot be connected to coupons";
    }
  }

  if (Math.abs(total - 100) > 0.001) {
    return "Total probability must equal 100";
  }

  return null;
}

export async function GET(request: NextRequest) {
  try {
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const campaignId = searchParams.get("campaign_id");

    // 1. Fetch Spin Wheel Settings
    const { data: settingsRows, error: settingsError } = await supabase
      .from("platform_settings")
      .select("setting_value, updated_at, created_at")
      .eq("setting_key", "spin_wheel_settings")
      .order("updated_at", { ascending: false })
      .limit(1);

    if (settingsError) {
      console.error("[spin-wheel][GET] Failed to fetch settings:", settingsError.message);
    }

    const settings = settingsRows?.[0] || null;

    // 2. Fetch Campaign(s)
    let campaign = null;
    let slices = [];
    let campaigns = [];

    // Always fetch the list of campaigns for the selector
    const { data: allCampaigns } = await supabase
      .from("spin_wheel_campaigns")
      .select("id, name, is_active, created_at")
      .order("created_at", { ascending: false });
    
    campaigns = allCampaigns || [];

    if (campaignId === "all") {
      // Just return the list (already fetched)
    } else if (campaignId) {
      // Fetch specific campaign
      const { data: specificCampaign } = await supabase
        .from("spin_wheel_campaigns")
        .select("*")
        .eq("id", campaignId)
        .single();
      
      campaign = specificCampaign;
    } else {
      // Fetch active campaign
      const { data: activeCampaign } = await supabase
        .from("spin_wheel_campaigns")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      
      campaign = activeCampaign;
    }

    // 3. Fetch Slices for the selected campaign
    if (campaign) {
      const { data: slicesData } = await supabase
        .from("spin_wheel_slices")
        .select("*")
        .eq("campaign_id", campaign.id)
        .order("id", { ascending: true });
      slices = slicesData || [];
    }

    // 4. Fetch Available Coupons for the selector
    const { data: coupons } = await supabase
      .from("coupons")
      .select("id, code, name, discount_value, discount_type, min_order_amount, usage_count, total_max_uses, starts_at, expires_at, is_active")
      .eq("is_active", true);

    return NextResponse.json({
      settings: settings?.setting_value || { is_enabled: false, trigger_rules: "home_page" },
      campaign,
      campaigns,
      slices,
      availableCoupons: coupons || [],
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user, error: authError } = await verifyAdminAuth(request);
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { settings, campaign, slices } = body;

    console.info("[spin-wheel][POST] Incoming payload", {
      is_enabled: settings?.is_enabled,
      campaign_id: campaign?.id || null,
      slices_count: Array.isArray(slices) ? slices.length : 0,
    });

    if (settings?.is_enabled) {
      const validationError = validateSpinWheelPayload(campaign, slices);
      if (validationError) {
        console.warn("[spin-wheel][POST] Validation blocked while enabled:", validationError);
        return NextResponse.json({ error: validationError }, { status: 400 });
      }
    }

    // 1. Update Platform Settings
    if (settings) {
      const { error: settingsUpsertError } = await supabase
        .from("platform_settings")
        .upsert({
          setting_key: "spin_wheel_settings",
          setting_value: settings,
          setting_type: "general",
          updated_by: user.id,
          is_active: true,
        }, { onConflict: "setting_key" });

      if (settingsUpsertError) {
        console.error("[spin-wheel][POST] Failed to upsert spin settings:", settingsUpsertError.message);
        throw settingsUpsertError;
      }

      console.info("[spin-wheel][POST] Spin settings saved", {
        is_enabled: settings?.is_enabled,
      });
    }

    // 2. Update/Create Campaign & Slices
    if (campaign && slices) {
      // Keep exactly one active campaign at a time.
      if (campaign.is_active) {
        await supabase
          .from("spin_wheel_campaigns")
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq("is_active", true)
          .neq("id", campaign.id || "00000000-0000-0000-0000-000000000000");
      }

      // Upsert campaign
      const { data: savedCampaign, error: campaignErr } = await supabase
        .from("spin_wheel_campaigns")
        .upsert({
          ...campaign,
          updated_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (campaignErr) throw campaignErr;

      // Sync campaign_id to platform_settings if it's the active one
      if (savedCampaign.is_active) {
        const { data: currentSettings } = await supabase
          .from("platform_settings")
          .select("setting_value")
          .eq("setting_key", "spin_wheel_settings")
          .maybeSingle();
        
        const updatedSettingValue = {
          ...(currentSettings?.setting_value || {}),
          campaign_id: savedCampaign.id
        };

        await supabase
          .from("platform_settings")
          .upsert({
            setting_key: "spin_wheel_settings",
            setting_value: updatedSettingValue,
            setting_type: "general",
            updated_by: user.id,
            is_active: true,
          }, { onConflict: "setting_key" });
      }

      const couponSliceIds = slices
        .filter((slice: any) => slice.result_type === "coupon")
        .map((slice: any) => slice.coupon_id);

      if (couponSliceIds.length > 0) {
        const { data: validCoupons, error: couponsError } = await supabase
          .from("coupons")
          .select("id")
          .in("id", couponSliceIds)
          .eq("is_active", true);

        if (couponsError) throw couponsError;

        const validCouponSet = new Set((validCoupons || []).map((coupon: any) => coupon.id));
        const invalidId = couponSliceIds.find((id: string) => !validCouponSet.has(id));
        if (invalidId) {
          return NextResponse.json(
            { error: "One or more selected coupons are invalid or inactive" },
            { status: 400 }
          );
        }
      }

      const { data: existingSlices } = await supabase
        .from("spin_wheel_slices")
        .select("label, color, probability, result_type, coupon_id")
        .eq("campaign_id", savedCampaign.id);

      // Delete existing slices for this campaign to replace them
      const { error: deleteError } = await supabase
        .from("spin_wheel_slices")
        .delete()
        .eq("campaign_id", savedCampaign.id);

      if (deleteError) throw deleteError;

      // Insert new slices
      const slicesWithCampaignId = slices.map((s: any) => ({
        label: String(s.label || "").trim(),
        color: String(s.color || "").trim() || DEFAULT_SLICE_COLOR,
        probability: Number(s.probability),
        result_type: s.result_type,
        coupon_id: s.result_type === "coupon" ? s.coupon_id : null,
        campaign_id: savedCampaign.id,
      }));

      const { error: slicesErr } = await supabase
        .from("spin_wheel_slices")
        .insert(slicesWithCampaignId);

      if (slicesErr) {
        if (existingSlices && existingSlices.length > 0) {
          await supabase
            .from("spin_wheel_slices")
            .insert(
              existingSlices.map((slice: any) => ({
                ...slice,
                campaign_id: savedCampaign.id,
              }))
            );
        }
        throw slicesErr;
      }
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Spin Wheel Update Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
