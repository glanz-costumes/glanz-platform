/**
 * Next.js Middleware for Supabase Auth
 *
 * This middleware handles:
 * - Session refresh on each request
 * - PKCE code verifier storage during OAuth flows
 * - Protected route redirects (unauthenticated users → login)
 * - Auth page redirects (authenticated users → home)
 */

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Routes that require authentication
const protectedRoutes = ["/account", "/orders", "/checkout", "/wishlist", "/cart"];

// Auth routes that should redirect to home if already authenticated
const authRoutes = ["/login", "/signup"];

/**
 * Check if the current path matches any of the specified routes
 */
function matchesRoute(pathname: string, routes: string[]): boolean {
    return routes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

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
            setAll(
                cookiesToSet: Array<{
                    name: string;
                    value: string;
                    options?: Record<string, unknown>;
                }>
            ) {
                // Set cookies on the request for immediate use downstream
                cookiesToSet.forEach(({ name, value }) => {
                    request.cookies.set(name, value);
                });

                // Set cookies on the response for the browser
                cookiesToSet.forEach(({ name, value, options }) => {
                    const cookieOptions = {
                        ...options,
                        secure: process.env.NODE_ENV === "production",
                        sameSite: "lax" as const,
                        path: "/",
                    };
                    response.cookies.set(name, value, cookieOptions as any);
                });
            },
        },
    });

    const { pathname } = request.nextUrl;
    const isProtectedRoute = matchesRoute(pathname, protectedRoutes);
    const isAuthRoute = matchesRoute(pathname, authRoutes);

    // Only fetch user if we are on a route that actually needs it for redirection logic
    // or to refresh the session for Server Components
    if (isProtectedRoute || isAuthRoute || pathname === "/") {
        // Get the current user session
        const {
            data: { user },
        } = await supabase.auth.getUser();

        // Protected routes: redirect unauthenticated users to login
        if (isProtectedRoute && !user) {
            const loginUrl = new URL("/login", request.url);
            // Store the original URL to redirect back after login
            loginUrl.searchParams.set("returnTo", pathname);
            return NextResponse.redirect(loginUrl);
        }

        // Auth routes: redirect authenticated users to home
        if (isAuthRoute && user) {
            // Check if there's a returnTo parameter
            const returnTo = request.nextUrl.searchParams.get("returnTo");
            const redirectUrl = new URL(returnTo || "/", request.url);
            return NextResponse.redirect(redirectUrl);
        }
    }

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
};
