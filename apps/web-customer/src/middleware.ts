/**
 * Next.js Middleware for Supabase Auth
 *
 * This middleware handles authentication cookie management for:
 * - Session refresh on each request
 * - PKCE code verifier storage during OAuth flows
 */

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    });

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
        return response;
    }

    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
            getAll() {
                return request.cookies.getAll();
            },
            setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
                // First set cookies on the request (for downstream)
                cookiesToSet.forEach(({ name, value }) => {
                    request.cookies.set(name, value);
                });
                // Then set cookies on the response (for browser)
                response = NextResponse.next({
                    request: {
                        headers: request.headers,
                    },
                });
                cookiesToSet.forEach(({ name, value, options }) => {
                    // Ensure secure is false in development (allows localhost)
                    const cookieOptions = {
                        ...options,
                        secure: process.env.NODE_ENV === "production",
                        sameSite: "lax" as const,
                        path: "/",
                    };
                    response.cookies.set(name, value, cookieOptions as Parameters<typeof response.cookies.set>[2]);
                });
            },
        },
    });

    // Refresh session if expired - required for Server Components
    // This also handles the PKCE flow by storing the code verifier in cookies
    await supabase.auth.getUser();

    return response;
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - Public files (images, etc.)
         * - API routes are handled by their own auth checks
         */
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
    // Don't block public routes - let components handle redirects
};

