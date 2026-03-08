/**
 * Account Settings API Route
 * Handles GET (fetch settings) and PATCH (update settings) requests
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function GET() {
    try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

        const cookieStore = await cookies();
        const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookieStore.set(name, value, options);
                    });
                },
            },
        });

        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { data: settings, error } = await supabase
            .from("user_settings")
            .select("*")
            .eq("user_id", user.id)
            .single();

        if (error && error.code !== "PGRST116") {
            // PGRST116 is "No rows found", which might happen if the trigger hasn't run yet
            console.error("Error fetching settings:", error);
            return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
        }

        // If no settings found, return defaults
        if (!settings) {
            return NextResponse.json({
                email_notifications: true,
                sms_notifications: false,
                promotional_emails: true,
            });
        }

        return NextResponse.json(settings);
    } catch (error) {
        console.error("Settings GET error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}

export async function PATCH(request: NextRequest) {
    try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

        const cookieStore = await cookies();
        const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        cookieStore.set(name, value, options);
                    });
                },
            },
        });

        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;

        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const body = await request.json();
        const { email_notifications, sms_notifications, promotional_emails } = body;

        const { data: settings, error } = await supabase
            .from("user_settings")
            .upsert({
                user_id: user.id,
                email_notifications,
                sms_notifications,
                promotional_emails,
                updated_at: new Date().toISOString(),
            })
            .select()
            .single();

        if (error) {
            console.error("Error updating settings:", error);
            return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
        }

        return NextResponse.json(settings);
    } catch (error) {
        console.error("Settings PATCH error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
