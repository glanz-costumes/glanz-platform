/**
 * Customer Signup Page
 *
 * MNC-level signup page with:
 * - Email/password registration
 * - Google OAuth registration
 * - Password validation
 * - Proper error handling
 * - Loading states
 * - Type safety
 */

"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useSignUp, useGoogleSignIn, useAuth } from "@/hooks/use-auth";
import { validatePassword } from "@/lib/auth-utils";
import { toast } from "sonner";

function SignupContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const redirectTo = searchParams.get("redirect") || "/account";

    const { isAuthenticated, isLoading: authLoading } = useAuth();
    const signUpMutation = useSignUp();
    const googleSignInMutation = useGoogleSignIn();

    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [confirmPassword, setConfirmPassword] = React.useState("");
    const [fullName, setFullName] = React.useState("");
    const [acceptTerms, setAcceptTerms] = React.useState(false);

    // Redirect if already authenticated
    useEffect(() => {
        if (!authLoading && isAuthenticated) {
            router.push(redirectTo);
        }
    }, [authLoading, isAuthenticated, redirectTo, router]);

    const handleEmailSignup = async (e: React.FormEvent) => {
        e.preventDefault();

        // Prevent double submission
        if (signUpMutation.isPending || isLoading) {
            return;
        }

        // Validation
        if (!email || !password || !confirmPassword || !fullName) {
            const msg = "All fields are required";
            toast.error(msg);
            return;
        }

        if (!acceptTerms) {
            const msg = "Please accept the terms and conditions";
            toast.error(msg);
            return;
        }

        // Trim and normalize email
        const trimmedEmail = email.trim().toLowerCase();
        if (!trimmedEmail) {
            const msg = "Please enter a valid email address";
            toast.error(msg);
            return;
        }

        // Basic email format validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(trimmedEmail)) {
            const msg = "Please enter a valid email address";
            toast.error(msg);
            return;
        }

        // Trim full name
        const trimmedFullName = fullName.trim();
        if (!trimmedFullName || trimmedFullName.length < 2) {
            const msg = "Please enter your full name (at least 2 characters)";
            toast.error(msg);
            return;
        }

        const passwordValidation = validatePassword(password);
        if (!passwordValidation.valid) {
            const msg = passwordValidation.errors[0] || "Invalid password";
            toast.error(msg);
            return;
        }

        if (password !== confirmPassword) {
            const msg = "Passwords do not match";
            toast.error(msg);
            return;
        }

        signUpMutation.mutate(
            { email: trimmedEmail, password, fullName: trimmedFullName },
            {
                onSuccess: (data) => {
                    // Handle email confirmation requirement
                    if (data.requiresEmailVerification || (!data.session && !data.user)) {
                        toast.success(
                            "Account created successfully! Please check your email to verify your account before signing in.",
                        );
                        router.push("/auth/verify-email?email=" + encodeURIComponent(trimmedEmail));
                    } else if (data.session && data.user) {
                        // User is immediately logged in
                        toast.success("Account created successfully!");
                        // Wait a moment for state to sync
                        setTimeout(() => {
                            router.push(redirectTo);
                        }, 100);
                    } else {
                        // Fallback to verification page
                        toast.success("Account created successfully! Please check your email to verify your account.");
                        router.push("/auth/verify-email?email=" + encodeURIComponent(trimmedEmail));
                    }
                },
                onError: (error: unknown) => {
                    const err = error as { message?: string; status?: number };
                    let errorMessage = err.message || "Failed to create account";

                    // Provide more helpful error messages
                    if (
                        err.message?.includes("User already registered") ||
                        err.message?.includes("already registered") ||
                        err.message?.includes("Email already in use")
                    ) {
                        errorMessage = "An account with this email already exists. Please sign in instead.";
                        // Clear password fields on existing account error
                        setPassword("");
                        setConfirmPassword("");
                    } else if (err.message?.includes("Password") || err.message?.includes("password")) {
                        errorMessage = err.message;
                    } else if (err.message?.includes("Email rate limit") || err.message?.includes("rate_limit")) {
                        errorMessage = "Too many signup attempts. Please wait a few minutes and try again.";
                    } else if (err.message?.includes("network") || err.message?.includes("NetworkError")) {
                        errorMessage = "Network error. Please check your internet connection and try again.";
                    } else if (err.status === 400) {
                        errorMessage = "Invalid input. Please check all fields and try again.";
                    }

                    toast.error(errorMessage);
                },
            },
        );
    };

    const handleGoogleSignup = () => {
        googleSignInMutation.mutate(
            { redirectTo },
            {
                onError: (error: unknown) => {
                    const err = error as { message?: string };
                    const errorMessage = err.message || "Failed to sign in with Google";
                    toast.error(errorMessage);
                },
            },
        );
    };

    const isLoading = signUpMutation.isPending || googleSignInMutation.isPending || authLoading;

    return (
        <div className="min-h-screen flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12 bg-(--background)">
            <div className="w-full max-w-md">
                {/* Header */}
                <div className="text-center mb-6 sm:mb-8">
                    <h1 className="text-2xl sm:text-3xl font-bold text-(--foreground) mb-1.5 sm:mb-2">Create Account</h1>
                    <p className="text-sm sm:text-base text-gray-600">Sign up to start shopping</p>
                </div>

                {/* Email/Password Form */}
                <form onSubmit={handleEmailSignup} className="space-y-3 sm:space-y-4">
                    <div>
                        <label htmlFor="fullName" className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                            Full Name
                        </label>
                        <input
                            id="fullName"
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            disabled={isLoading}
                            placeholder="Enter your full name"
                            className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg border border-gray-300 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-(--primary) focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                    </div>

                    <div>
                        <label htmlFor="email" className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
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
                            className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg border border-gray-300 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-(--primary) focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                    </div>

                    <div>
                        <label htmlFor="password" className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={isLoading}
                            placeholder="Create a password"
                            className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg border border-gray-300 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-(--primary) focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                        <p className="mt-1 text-[10px] sm:text-xs text-gray-500">
                            Must be at least 8 characters with uppercase, lowercase, number, and special character
                        </p>
                    </div>

                    <div>
                        <label
                            htmlFor="confirmPassword"
                            className="block text-xs sm:text-sm font-medium text-gray-700 mb-1"
                        >
                            Confirm Password
                        </label>
                        <input
                            id="confirmPassword"
                            type="password"
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            disabled={isLoading}
                            placeholder="Confirm your password"
                            className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg border border-gray-300 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-(--primary) focus:border-transparent disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                    </div>

                    <div className="flex items-start">
                        <input
                            id="terms"
                            type="checkbox"
                            required
                            checked={acceptTerms}
                            onChange={(e) => setAcceptTerms(e.target.checked)}
                            disabled={isLoading}
                            className="mt-0.5 sm:mt-1 h-3.5 w-3.5 sm:h-4 sm:w-4 text-(--primary) focus:ring-(--primary) border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                        <label htmlFor="terms" className="ml-2 text-xs sm:text-sm text-gray-600">
                            I agree to the{" "}
                            <Link href="/terms" className="text-(--primary) hover:underline">
                                Terms and Conditions
                            </Link>{" "}
                            and{" "}
                            <Link href="/privacy" className="text-(--primary) hover:underline">
                                Privacy Policy
                            </Link>
                        </label>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="cursor-pointer w-full py-2.5 sm:py-3 px-4 rounded-lg font-medium text-sm sm:text-base text-white bg-(--primary) hover:bg-[#0320a0] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
                        aria-label={signUpMutation.isPending ? "Creating Account..." : "Create Account"}
                    >
                        {signUpMutation.isPending ? (
                            <div className="flex items-center justify-center gap-2">
                                <div className="w-4 h-4 bg-white/40 rounded-full animate-pulse"></div>
                                <div className="w-4 h-4 bg-white/60 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                                <div className="w-4 h-4 bg-white/40 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                            </div>
                        ) : (
                            "Create Account"
                        )}
                    </button>
                </form>

                {/* Divider */}
                <div className="relative my-4 sm:my-6">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-300"></div>
                    </div>
                    <div className="relative flex justify-center text-xs sm:text-sm">
                        <span className="px-3 bg-(--background) text-gray-500">or</span>
                    </div>
                </div>

                {/* Google Sign Up Button (Secondary) */}
                <button
                    type="button"
                    onClick={handleGoogleSignup}
                    disabled={isLoading}
                    className="cursor-pointer w-full py-2.5 sm:py-3 px-4 rounded-lg font-medium text-sm sm:text-base border-2 border-gray-300 disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2 sm:gap-3 mb-4"
                >
                    {googleSignInMutation.isPending ? (
                        <div className="flex gap-2">
                            <div className="w-2 h-2 bg-primary/40 rounded-full animate-pulse"></div>
                            <div className="w-2 h-2 bg-primary/60 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                            <div className="w-2 h-2 bg-primary/40 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                        </div>
                    ) : (
                        <>
                            <svg width="18" height="18" viewBox="0 0 24 24" className="sm:w-5 sm:h-5">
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

                {/* Sign In Link */}
                <p className="mt-4 sm:mt-6 text-center text-xs sm:text-sm text-gray-600">
                    Already have an account?{" "}
                    <Link href="/login" className="text-(--primary) font-medium hover:underline">
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    );
}

export default function SignupPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12 bg-(--background)">
                    <div className="w-full max-w-md space-y-8 animate-pulse">
                        <div className="h-8 bg-gray-200 rounded w-1/2 mx-auto"></div>
                        <div className="space-y-4">
                            <div className="h-10 bg-gray-100 rounded"></div>
                            <div className="h-10 bg-gray-100 rounded"></div>
                            <div className="h-10 bg-gray-100 rounded"></div>
                            <div className="h-12 bg-gray-200 rounded mt-8"></div>
                        </div>
                    </div>
                </div>
            }
        >
            <SignupContent />
        </Suspense>
    );
}
