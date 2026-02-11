/**
 * Public Settings API - No auth required
 * GET /api/settings/public - Fetch public-facing settings (announcement, free shipping, etc.)
 */

import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function GET() {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
            {
                cookies: {
                    getAll() {
                        return cookieStore.getAll();
                    },
                    setAll(cookiesToSet) {
                        try {
                            cookiesToSet.forEach(({ name, value, options }) =>
                                cookieStore.set(name, value, options)
                            );
                        } catch {
                            // Server Component context
                        }
                    },
                },
            }
        );

        const { data, error } = await supabase
            .from("platform_settings")
            .select("setting_value")
            .eq("setting_key", "general_settings")
            .eq("is_active", true)
            .single();

        if (error || !data) {
            // Return empty defaults if no settings exist yet
            return NextResponse.json({
                announcement: { enabled: false, text: "", link: "" },
                free_shipping: { enabled: false, min_amount: 999, text: "" },
            });
        }

        // Only expose public-safe fields
        const settings = data.setting_value as any;
        return NextResponse.json({
            announcement: {
                enabled: settings?.announcement?.enabled || false,
                text: settings?.announcement?.text || "",
                link: settings?.announcement?.link || "",
            },
            free_shipping: {
                enabled: settings?.free_shipping?.enabled || false,
                min_amount: settings?.free_shipping?.min_amount || 999,
                text: settings?.free_shipping?.text || "",
            },
        });
    } catch (error: any) {
        console.error("Public settings error:", error);
        return NextResponse.json({
            announcement: { enabled: false, text: "", link: "" },
            free_shipping: { enabled: false, min_amount: 999, text: "" },
        });
    }
}
