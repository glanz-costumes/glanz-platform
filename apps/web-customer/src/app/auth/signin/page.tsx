/**
 * Customer Signin Page
 * Supports Google OAuth (primary) and email/password signin
 */

"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { createBrowserClient, signIn, signInWithOAuth } from "@glanz/supabase-client";
import { UserRole } from "@glanz/contracts";

function SigninContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectTo = searchParams.get("redirect") || "/account";
    const errorParam = searchParams.get("error");

    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [rememberMe, setRememberMe] = React.useState(false);
    const [isLoading, setIsLoading] = React.useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(errorParam ? decodeURIComponent(errorParam) : null);

    // Clear error from URL
    React.useEffect(() => {
        if (errorParam) {
            window.history.replaceState({}, "", "/auth/signin");
        }
    }, [errorParam]);

    const handleEmailSignin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!email || !password) {
            setError("Email and password are required");
            return;
        }

        try {
            setIsLoading(true);
            setError(null);

            const supabase = createBrowserClient();
            const trimmedEmail = email.trim().toLowerCase();

            console.log("Attempting sign in for:", trimmedEmail);

            const { data: authData, error: signInError } = await signIn(supabase, trimmedEmail, password);

            if (signInError) {
                // Provide more specific error messages
                let errorMessage = signInError.message || "Invalid email or password";
                
                // Handle common Supabase auth errors
                if (signInError.message?.includes("Invalid login credentials")) {
                    errorMessage = "Invalid email or password. Please check your credentials. If you don't have an account, please sign up first.";
                } else if (signInError.message?.includes("Email not confirmed")) {
                    errorMessage = "Please verify your email address before signing in. Check your inbox for the verification email.";
                } else if (signInError.message?.includes("Too many requests")) {
                    errorMessage = "Too many login attempts. Please wait a few minutes and try again.";
                } else if (signInError.message) {
                    errorMessage = signInError.message;
                }
                
                console.error("Sign in error:", signInError);
                setError(errorMessage);
                setIsLoading(false);
                return;
            }

            if (!authData?.user) {
                console.error("No user data returned from sign in");
                setError("Authentication failed. Please try again.");
                setIsLoading(false);
                return;
            }

            console.log("Auth user signed in:", authData.user.id, authData.user.email);

            // Wait a moment for trigger to create user record (if new user)
            await new Promise(resolve => setTimeout(resolve, 500));

            // Check if user exists in users table - retry a few times
            let userData = null;
            let userError = null;
            let attempts = 0;
            const maxAttempts = 3;

            while (attempts < maxAttempts && !userData) {
                const result = await supabase
                    .from("users")
                    .select("id, email, role")
                    .eq("id", authData.user.id)
                    .maybeSingle();

                userData = result.data;
                userError = result.error;

                if (userData) {
                    break;
                }

                if (attempts < maxAttempts - 1) {
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
                attempts++;
            }

            if (userError || !userData) {
                console.error("User record not found after sign in:", {
                    authUserId: authData.user.id,
                    error: userError,
                    attempts
                });
                // Don't sign out - let the trigger create it
                // The AuthProvider will handle retrying
                setError("Account setup in progress. Please wait a moment and refresh the page.");
                setIsLoading(false);
                // Redirect anyway - AuthProvider will handle it
                setTimeout(() => {
                    router.push(redirectTo);
                }, 2000);
                return;
            }

            // Verify user is a customer (not vendor or admin)
            if (userData.role !== UserRole.CUSTOMER) {
                console.error("User is not a customer:", userData.role);
                await supabase.auth.signOut();
                setError("Access denied. This account is not a customer account.");
                setIsLoading(false);
                return;
            }

            console.log("Sign in successful, redirecting to:", redirectTo);
            // Small delay to ensure session is set
            await new Promise(resolve => setTimeout(resolve, 100));
            // Redirect to account or return URL
            window.location.href = redirectTo;
        } catch (err: unknown) {
            console.error("Sign in exception:", err);
            const message = err instanceof Error ? err.message : "An error occurred";
            setError(message);
            setIsLoading(false);
        }
    };

    const handleGoogleSignin = async () => {
        try {
            setIsGoogleLoading(true);
            setError(null);

            const supabase = createBrowserClient();
            const redirectUrl = `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirectTo)}`;

            const { data, error } = await signInWithOAuth(supabase, "google", redirectUrl);

            if (error) {
                setIsGoogleLoading(false);
                setError((error as { message?: string }).message || "Failed to sign in with Google");
                return;
            }

            // Redirect to Google OAuth URL
            if (data?.url) {
                window.location.href = data.url;
            } else {
                setIsGoogleLoading(false);
                setError("Failed to initiate Google sign in");
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            setError(message);
        } finally {
            setIsGoogleLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--background)]">
            <div className="w-full max-w-md">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-[var(--foreground)] mb-2">Welcome Back</h1>
                    <p className="text-gray-600">Sign in to your account</p>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                        {error}
                    </div>
                )}

                {/* Google Sign In Button (Primary) */}
                <button
                    type="button"
                    onClick={handleGoogleSignin}
                    disabled={isLoading || isGoogleLoading}
                    className="w-full py-3 px-4 rounded-lg font-medium border-2 border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-60 transition-colors flex items-center justify-center gap-3 mb-4"
                >
                    {isGoogleLoading ? (
                        <div className="w-5 h-5 border-2 border-gray-300 border-t-[var(--primary)] rounded-full animate-spin"></div>
                    ) : (
                        <>
                            <svg width="20" height="20" viewBox="0 0 24 24">
                                <path
                                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                    fill="#4285F4"
                                />
                                <path
                                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                    fill="#34A853"
                                />
                                <path
                                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                                    fill="#FBBC05"
                                />
                                <path
                                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                    fill="#EA4335"
                                />
                            </svg>
                            Continue with Google
                        </>
                    )}
                </button>

                {/* Divider */}
                <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-300"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="px-3 bg-[var(--background)] text-gray-500">or</span>
                    </div>
                </div>

                {/* Email/Password Form */}
                <form onSubmit={handleEmailSignin} className="space-y-4">
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={isLoading || isGoogleLoading}
                            placeholder="Enter your email"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                        />
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                                Password
                            </label>
                            <Link
                                href="/auth/forgot-password"
                                className="text-sm text-[var(--primary)] hover:underline"
                            >
                                Forgot password?
                            </Link>
                        </div>
                        <input
                            id="password"
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={isLoading || isGoogleLoading}
                            placeholder="Enter your password"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                        />
                    </div>

                    <div className="flex items-center">
                        <input
                            id="rememberMe"
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            disabled={isLoading || isGoogleLoading}
                            className="h-4 w-4 text-[var(--primary)] focus:ring-[var(--primary)] border-gray-300 rounded"
                        />
                        <label htmlFor="rememberMe" className="ml-2 text-sm text-gray-600">
                            Remember me
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading || isGoogleLoading}
                        className="w-full py-3 px-4 rounded-lg font-medium text-white bg-[var(--primary)] hover:bg-[#0320a0] disabled:opacity-60 transition-colors"
                    >
                        {isLoading ? "Signing in..." : "Sign In"}
                    </button>
                </form>

                {/* Sign Up Link */}
                <p className="mt-6 text-center text-sm text-gray-600">
                    Don't have an account?{" "}
                    <Link href="/auth/signup" className="text-[var(--primary)] font-medium hover:underline">
                        Sign up
                    </Link>
                </p>

                {/* Help Text */}
                <p className="mt-4 text-center text-xs text-gray-500">
                    Having trouble signing in? Make sure you've signed up first, or try{" "}
                    <Link href="/auth/forgot-password" className="text-[var(--primary)] hover:underline">
                        resetting your password
                    </Link>
                    .
                </p>
            </div>
        </div>
    );
}

export default function SigninPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--background)]">
                <div className="text-center">
                    <div className="w-8 h-8 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading...</p>
                </div>
            </div>
        }>
            <SigninContent />
        </Suspense>
    );
}

