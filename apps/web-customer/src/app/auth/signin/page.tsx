/**
 * Customer Signin Page
 * 
 * MNC-level signin page with:
 * - Email/password authentication
 * - Google OAuth authentication
 * - Proper error handling
 * - Loading states
 * - Type safety
 */

"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useSignIn, useGoogleSignIn, useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

function SigninContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectTo = searchParams.get("redirect") || "/account";
    const errorParam = searchParams.get("error");

    const { isAuthenticated, isLoading: authLoading } = useAuth();
    const signInMutation = useSignIn();
    const googleSignInMutation = useGoogleSignIn();

    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [rememberMe, setRememberMe] = React.useState(false);
    const [error, setError] = React.useState<string | null>(
        errorParam ? decodeURIComponent(errorParam) : null
    );

    // Clear error from URL
    useEffect(() => {
        if (errorParam) {
            window.history.replaceState({}, "", "/auth/signin");
        }
    }, [errorParam]);

    // Redirect if already authenticated
    useEffect(() => {
        if (!authLoading && isAuthenticated) {
            router.push(redirectTo);
        }
    }, [authLoading, isAuthenticated, redirectTo, router]);

    const handleEmailSignin = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Prevent double submission
        if (signInMutation.isPending || isLoading) {
            return;
        }
        
        setError(null);

        // Validation
        if (!email || !password) {
            setError("Email and password are required");
            return;
        }

        // Trim and normalize email
        const trimmedEmail = email.trim().toLowerCase();
        if (!trimmedEmail) {
            setError("Please enter a valid email address");
            return;
        }

        signInMutation.mutate(
            { email: trimmedEmail, password },
            {
                onSuccess: () => {
                    toast.success("Login successful!");
                    // Wait a moment for state to sync
                    setTimeout(() => {
                        router.push(redirectTo);
                    }, 100);
                },
                onError: (error: unknown) => {
                    const err = error as { message?: string; status?: number };
                    let errorMessage = err.message || "Invalid email or password";

                    // Provide more specific error messages
                    if (err.message?.includes("Invalid login credentials") || 
                        err.message?.includes("Invalid email or password")) {
                        errorMessage =
                            "Invalid email or password. Please check your credentials. If you don't have an account, please sign up first.";
                    } else if (err.message?.includes("Email not confirmed") ||
                               err.message?.includes("email_not_confirmed")) {
                        errorMessage =
                            "Please verify your email address before signing in. Check your inbox for the verification email.";
                    } else if (err.message?.includes("Too many requests") ||
                               err.message?.includes("rate_limit")) {
                        errorMessage =
                            "Too many login attempts. Please wait a few minutes and try again.";
                    } else if (err.message?.includes("network") ||
                               err.message?.includes("NetworkError")) {
                        errorMessage =
                            "Network error. Please check your internet connection and try again.";
                    } else if (err.status === 401 || err.status === 403) {
                        errorMessage = "Invalid email or password. Please check your credentials.";
                    }

                    setError(errorMessage);
                    toast.error(errorMessage);
                },
            }
        );
    };

    const handleGoogleSignin = () => {
        googleSignInMutation.mutate(
            { redirectTo },
            {
                onError: (error: unknown) => {
                    const err = error as { message?: string };
                    const errorMessage =
                        err.message || "Failed to sign in with Google";
                    setError(errorMessage);
                    toast.error(errorMessage);
                },
            }
        );
    };

    const isLoading = signInMutation.isPending || googleSignInMutation.isPending || authLoading;

    return (
        <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--background)]">
            <div className="w-full max-w-md">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-[var(--foreground)] mb-2">
                        Welcome Back
                    </h1>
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
                    disabled={isLoading}
                    className="w-full py-3 px-4 rounded-lg font-medium border-2 border-gray-300 bg-white hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-3 mb-4"
                >
                    {googleSignInMutation.isPending ? (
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
                        <label
                            htmlFor="email"
                            className="block text-sm font-medium text-gray-700 mb-1"
                        >
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            disabled={isLoading}
                            placeholder="Enter your email"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                    </div>

                    <div>
                        <div className="flex items-center justify-between mb-1">
                            <label
                                htmlFor="password"
                                className="block text-sm font-medium text-gray-700"
                            >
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
                            disabled={isLoading}
                            placeholder="Enter your password"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                    </div>

                    <div className="flex items-center">
                        <input
                            id="rememberMe"
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            disabled={isLoading}
                            className="h-4 w-4 text-[var(--primary)] focus:ring-[var(--primary)] border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                        <label htmlFor="rememberMe" className="ml-2 text-sm text-gray-600">
                            Remember me
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full py-3 px-4 rounded-lg font-medium text-white bg-[var(--primary)] hover:bg-[#0320a0] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                        aria-label={signInMutation.isPending ? "Signing in..." : "Sign In"}
                    >
                        {signInMutation.isPending ? (
                            <>
                                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></span>
                                Signing in...
                            </>
                        ) : (
                            "Sign In"
                        )}
                    </button>
                </form>

                {/* Sign Up Link */}
                <p className="mt-6 text-center text-sm text-gray-600">
                    Don&apos;t have an account?{" "}
                    <Link
                        href="/auth/signup"
                        className="text-[var(--primary)] font-medium hover:underline"
                    >
                        Sign up
                    </Link>
                </p>

                {/* Help Text */}
                <p className="mt-4 text-center text-xs text-gray-500">
                    Having trouble signing in? Make sure you&apos;ve signed up first, or try{" "}
                    <Link
                        href="/auth/forgot-password"
                        className="text-[var(--primary)] hover:underline"
                    >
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
        <Suspense
            fallback={
                <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--background)]">
                    <div className="text-center">
                        <div className="w-8 h-8 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                        <p className="text-gray-600">Loading...</p>
                    </div>
                </div>
            }
        >
            <SigninContent />
        </Suspense>
    );
}
