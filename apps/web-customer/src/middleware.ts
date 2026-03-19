/**
 * Next.js Proxy for Supabase Auth
 *
 * This proxy handles:
 * - Session refresh on each request
 * - PKCE code verifier storage during OAuth flows
 * - Protected route redirects (unauthenticated users -> login)
 * - Auth page redirects (authenticated users -> home)
 */

import { logger } from "@/lib/logger";
import { rateLimiter } from "@/lib/rate-limiter";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Routes that require authentication
const protectedRoutes = ["/account", "/orders", "/checkout", "/wishlist", "/cart"];

// Auth routes that should redirect to home if already authenticated
const authRoutes = ["/login", "/signup"];

/**
 * Rate limiting configuration for different route patterns
 */
const RATE_LIMIT_CONFIGS = {
    auth: { limit: 10, windowMs: 15 * 60 * 1000 }, // 10 attempts per 15 mins
    api: { limit: 100, windowMs: 5 * 60 * 1000 }, // 100 requests per 5 mins (standard)
    orders: { limit: 20, windowMs: 15 * 60 * 1000 }, // 20 order attempts per 15 mins
};

/**
 * Check if the current path matches any of the specified routes
 */
function matchesRoute(pathname: string, routes: string[]): boolean {
    return routes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

export async function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const isMobile = request.headers.get("x-app-platform") === "mobile";
    const authHeader = request.headers.get("authorization");

    // --- Rate Limiting Logic ---
    if (pathname.startsWith("/api/")) {
        // Use IP or a static fallback if IP is unavailable (local dev)
        const identifier = (request as any).ip || request.headers.get("x-forwarded-for")?.split(",")[0] || "127.0.0.1";

        // Determine config based on route
        let config = RATE_LIMIT_CONFIGS.api;
        if (pathname.includes("/auth/")) config = RATE_LIMIT_CONFIGS.auth;
        if (pathname === "/api/orders" && request.method === "POST") config = RATE_LIMIT_CONFIGS.orders;

        if (rateLimiter.isRateLimited(identifier, config)) {
            return NextResponse.json(
                {
                    error: "Too many requests",
                    message: "You have exceeded the rate limit. Please wait a few minutes before trying again.",
                    retryAfter: Math.ceil(config.windowMs / 1000),
                },
                { status: 429 },
            );
        }
    }

    // --- CSRF Protection ---
    // Validate Origin/Referer for all mutation requests (POST, PUT, PATCH, DELETE)
    const mutationMethods = ["POST", "PUT", "PATCH", "DELETE"];
    if (mutationMethods.includes(request.method) && pathname.startsWith("/api/") && !isMobile) {
        const origin = request.headers.get("origin");
        const referer = request.headers.get("referer");
        const host = request.headers.get("host");

        // Simple but effective: check if the origin/referer matches the host
        // This prevents cross-site requests while allowing same-site mutations
        const isValidOrigin = origin && (origin.includes(host!) || origin.includes("localhost"));
        const isValidReferer = referer && (referer.includes(host!) || referer.includes("localhost"));

        if (!isValidOrigin && !isValidReferer) {
            logger.warn("Potential CSRF attack blocked", {
                pathname,
                origin,
                referer,
                host,
            });
            return NextResponse.json(
                { error: "Forbidden", message: "Cross-site request forgery protection triggered." },
                { status: 403 },
            );
        }
    }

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
        global: {
            headers: authHeader ? { Authorization: authHeader } : undefined,
        },
        cookies: {
            getAll() {
                return request.cookies.getAll();
            },
            setAll(
                cookiesToSet: Array<{
                    name: string;
                    value: string;
                    options?: Record<string, unknown>;
                }>,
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
        cookieOptions: {
            name: process.env.NEXT_PUBLIC_AUTH_COOKIE_NAME,
        },
    });

    const isProtectedRoute = matchesRoute(pathname, protectedRoutes);
    const isAuthRoute = matchesRoute(pathname, authRoutes);

    // Only fetch session if we are on a route that actually needs it for redirection logic
    // or to refresh the session for Server Components and API routes
    if (isProtectedRoute || isAuthRoute || pathname === "/" || pathname.startsWith("/api/")) {
        // Get the current user session
        const {
            data: { session },
        } = await supabase.auth.getSession();
        const authUser = session?.user;

        // Protected routes: redirect unauthenticated users to login
        if (isProtectedRoute && !authUser) {
            const loginUrl = new URL("/login", request.url);
            // Store the original URL to redirect back after login
            loginUrl.searchParams.set("returnTo", pathname);
            return NextResponse.redirect(loginUrl);
        }

        // Auth routes: redirect authenticated users to home
        // Bypass if 'switch=true' is present (allows switching accounts)
        const isSwitching = request.nextUrl.searchParams.get("switch") === "true";
        if (isAuthRoute && authUser && !isSwitching) {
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