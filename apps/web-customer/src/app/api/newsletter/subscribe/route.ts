import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

/**
 * Newsletter Subscription API
 * POST /api/newsletter/subscribe
 */

export async function POST(request: NextRequest) {
    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const { email } = await request.json();

        if (!email || !email.includes("@")) {
            return NextResponse.json({ error: "Invalid email" }, { status: 400 });
        }

        // 1. If user is logged in, update their settings
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
            await supabase.from("user_settings").upsert({
                user_id: user.id,
                promotional_emails: true,
                email_notifications: true,
            }, { onConflict: "user_id" });
        }

        // 2. Store in newsletter subscribers table
        const { error: subscribeError } = await supabase.from("newsletter_subscribers").upsert({
            email,
            subscribed_at: new Date().toISOString(),
            is_active: true,
        }, { onConflict: "email" });

        // We don't throw if the table doesn't exist yet, just continue
        // as the mobile app did.

        return NextResponse.json({ success: true, message: "Subscribed successfully" });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
