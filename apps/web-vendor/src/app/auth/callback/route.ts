/**
 * OAuth Callback Route Handler
 *
 * Handles the OAuth callback from providers like Google.
 * Verifies the user is a member of a vendor (via vendor_members table).
 */

import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function GET(request: NextRequest) {
    const requestUrl = new URL(request.url);
    const code = requestUrl.searchParams.get("code");
    const error = requestUrl.searchParams.get("error");
    const error_description = requestUrl.searchParams.get("error_description");

    // Handle OAuth errors (e.g., user cancelled)
    if (error) {
        console.error("OAuth error:", error, error_description);
        return NextResponse.redirect(
            new URL(
                `/login?error=${encodeURIComponent(error_description || "Authentication cancelled")}`,
                requestUrl.origin
            )
        );
    }

    // No code provided
    if (!code) {
        return NextResponse.redirect(new URL("/login?error=No+authorization+code+provided", requestUrl.origin));
    }

    // Create a response first so we can modify its cookies
    const response = NextResponse.redirect(new URL("/dashboard", requestUrl.origin));

    try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

        // Create Supabase client with proper cookie handling for the route
        const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
            cookies: {
                getAll() {
                    return request.cookies.getAll();
                },
                setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        response.cookies.set(name, value, options as Parameters<typeof response.cookies.set>[2]);
                    });
                },
            },
        });

        // Exchange code for session
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) {
            console.error("Code exchange error:", exchangeError);
            return NextResponse.redirect(
                new URL(`/login?error=${encodeURIComponent(exchangeError.message)}`, requestUrl.origin)
            );
        }

        // Get the authenticated user
        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.redirect(new URL("/login?error=Authentication+failed", requestUrl.origin));
        }

        // Check if user exists in users table
        const { data: userData, error: userError } = await supabase
            .from("users")
            .select("id, email, full_name")
            .eq("id", authUser.id)
            .single();

        if (userError || !userData) {
            await supabase.auth.signOut();
            return NextResponse.redirect(
                new URL("/login?error=Account+not+found.+Please+contact+support.", requestUrl.origin)
            );
        }

        // Check if user is a member of any vendor (vendor_members for portal access)
        const { data: vendorMembership, error: membershipError } = await supabase
            .from("vendor_members")
            .select("id, vendor_id, role")
            .eq("user_id", authUser.id)
            .single();

        if (membershipError || !vendorMembership) {
            // User is not a vendor member - sign them out
            await supabase.auth.signOut();
            return NextResponse.redirect(
                new URL("/login?error=Access+denied.+You+are+not+a+member+of+any+vendor.", requestUrl.origin)
            );
        }

        // Success! User is a valid vendor member
        return response;
    } catch (err) {
        console.error("Callback error:", err);
        return NextResponse.redirect(new URL("/login?error=Authentication+failed", requestUrl.origin));
    }
}
