/**
 * OAuth Callback Route Handler
 *
 * Handles the OAuth callback from providers like Google.
 * Creates user record if new user (role: customer).
 */

import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { UserRole } from "@glanz/contracts";

export async function GET(request: NextRequest) {
    const requestUrl = new URL(request.url);
    const code = requestUrl.searchParams.get("code");
    const error = requestUrl.searchParams.get("error");
    const error_description = requestUrl.searchParams.get("error_description");
    const redirectTo = requestUrl.searchParams.get("redirect") || "/account";

    // Handle OAuth errors (e.g., user cancelled)
    if (error) {
        console.error("OAuth error:", error, error_description);
        return NextResponse.redirect(
            new URL(
                `/auth/signin?error=${encodeURIComponent(error_description || "Authentication cancelled")}`,
                requestUrl.origin
            )
        );
    }

    // No code provided
    if (!code) {
        return NextResponse.redirect(
            new URL("/auth/signin?error=No+authorization+code+provided", requestUrl.origin)
        );
    }

    try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

        // Create a response first so we can modify its cookies
        const response = NextResponse.redirect(new URL(redirectTo, requestUrl.origin));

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
                new URL(`/auth/signin?error=${encodeURIComponent(exchangeError.message)}`, requestUrl.origin)
            );
        }

        // Get the authenticated user
        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.redirect(new URL("/auth/signin?error=Authentication+failed", requestUrl.origin));
        }

        // Check if user record exists (trigger should have created it)
        // Only check once - don't wait, let client-side handle retries
        const { data: userData, error: userError } = await supabase
            .from("users")
            .select("id, email, role, full_name")
            .eq("id", authUser.id)
            .maybeSingle();

        if (userError || !userData) {
            // User record doesn't exist - trigger might not be set up or failed
            console.warn("User record not found after OAuth. Trigger may not be set up. Auth user ID:", authUser.id);
            
            // Try to create manually as fallback (will fail if RLS policy not set)
            const { error: createError } = await supabase.from("users").insert({
                id: authUser.id,
                email: authUser.email || "",
                role: UserRole.CUSTOMER,
                full_name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || "",
                is_email_verified: authUser.email_confirmed_at ? true : false,
                is_phone_verified: false,
            });

            if (createError) {
                console.error("Error creating user record:", createError);
                // Redirect anyway - the client-side AuthProvider will handle retrying
                // The trigger should create it eventually
            }

            // New user - redirect to account (will show loading while user record is created)
            return NextResponse.redirect(new URL("/account", requestUrl.origin));
        }

        // Verify user is a customer (not vendor or admin)
        if (userData.role !== UserRole.CUSTOMER) {
            await supabase.auth.signOut();
            return NextResponse.redirect(
                new URL("/auth/signin?error=Access+denied.+This+account+is+not+a+customer+account.", requestUrl.origin)
            );
        }

        // Existing customer - redirect to account or return URL
        return response;
    } catch (err) {
        console.error("Callback error:", err);
        return NextResponse.redirect(new URL("/auth/signin?error=Authentication+failed", requestUrl.origin));
    }
}

