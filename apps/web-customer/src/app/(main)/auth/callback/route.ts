/**
 * OAuth Callback Route Handler
 *
 * Handles the OAuth callback from providers like Google.
 * For customers, we just verify they have a valid session.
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
                requestUrl.origin,
            ),
        );
    }

    // No code provided
    if (!code) {
        return NextResponse.redirect(new URL("/login?error=No+authorization+code+provided", requestUrl.origin));
    }

    // Create a response first so we can modify its cookies
    const returnTo = requestUrl.searchParams.get("returnTo");
    const redirectParam = requestUrl.searchParams.get("redirect");
    const finalRedirect = returnTo || redirectParam || "/";
    const redirectUrl = decodeURIComponent(finalRedirect);
    
    // console.log(`[Auth] OAuth callback: redirecting to ${redirectUrl} (from returnTo: ${returnTo}, redirect: ${redirectParam})`);
    const response = NextResponse.redirect(new URL(redirectUrl, requestUrl.origin));

    try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

        // Create Supabase client with proper cookie handling for the route
        // IMPORTANT: Must use the same cookieOptions.name as the browser client and middleware
        // so the PKCE code verifier (stored during signInWithOAuth) can be found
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
            cookieOptions: {
                name: process.env.NEXT_PUBLIC_AUTH_COOKIE_NAME,
            },
        });

        // Exchange code for session
        // console.log("[Auth] OAuth callback: Exchanging code for session...");
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) {
            console.error("Code exchange error:", exchangeError);
            return NextResponse.redirect(
                new URL(`/login?error=${encodeURIComponent(exchangeError.message)}`, requestUrl.origin),
            );
        }

        // Get the authenticated user
        const {
            data: { user: authUser },
        } = await supabase.auth.getUser();

        if (!authUser) {
            return NextResponse.redirect(new URL("/login?error=Authentication+failed", requestUrl.origin));
        }

        // Check if user exists in users table (with professional polling)
        // For new OAuth users, the trigger should create the user record
        let userData = null;
        let attempts = 0;
        const maxAttempts = 10; // 10 attempts * 300ms = 3 seconds max
        let currentInterval = 200;

        while (attempts < maxAttempts && !userData) {
            const { data, error } = await supabase
                .from("users")
                .select("id, email, full_name, role")
                .eq("id", authUser.id)
                .maybeSingle();

            if (data && !error) {
                userData = data;
                break;
            }

            // Exponential backoff
            if (attempts < maxAttempts - 1) {
                currentInterval = Math.min(200 * Math.pow(2, attempts), 1000);
                // console.log(`[Auth] OAuth callback: User record not found, retrying in ${currentInterval}ms (attempt ${attempts + 1}/${maxAttempts})`);
                await new Promise((resolve) => setTimeout(resolve, currentInterval));
            }
            attempts++;
        }

        // If user record still doesn't exist, try to create it
        if (!userData) {
            const { data: createdUser, error: createError } = await supabase
                .from("users")
                .insert({
                    id: authUser.id,
                    email: authUser.email || "",
                    role: "customer",
                    full_name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || "",
                    is_email_verified: authUser.email_confirmed_at ? true : false,
                    is_phone_verified: false,
                })
                .select()
                .single();

            if (createError || !createdUser) {
                // Check if it's a duplicate (user already exists)
                if (createError?.code === "23505") {
                    // User exists, fetch it
                    const { data: existingUser } = await supabase
                        .from("users")
                        .select("id, email, full_name, role")
                        .eq("id", authUser.id)
                        .single();
                    userData = existingUser;
                } else {
                    console.error("[Auth] OAuth callback: Failed to create user record:", createError);
                    await supabase.auth.signOut();
                    return NextResponse.redirect(
                        new URL("/login?error=Account+setup+failed.+Please+try+again.", requestUrl.origin),
                    );
                }
            } else {
                userData = createdUser;
            }
        }

        // Success! User is authenticated and has a user record
        // Response already has the redirect URL and cookies set
        return response;
    } catch (err) {
        console.error("Callback error:", err);
        return NextResponse.redirect(new URL("/login?error=Authentication+failed", requestUrl.origin));
    }
}
