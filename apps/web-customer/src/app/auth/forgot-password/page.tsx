/**
 * Forgot Password Page
 * Sends password reset email to user
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { resetPassword } from "@glanz/supabase-client";
import { createBrowserClient } from "@glanz/supabase-client";

export default function ForgotPasswordPage() {
    const [email, setEmail] = React.useState("");
    const [isLoading, setIsLoading] = React.useState(false);
    const [isSuccess, setIsSuccess] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!email) {
            setError("Email is required");
            return;
        }

        try {
            setIsLoading(true);

            const supabase = createBrowserClient();
            const redirectUrl = `${window.location.origin}/auth/reset-password`;

            const { error: resetError } = await resetPassword(supabase, email, redirectUrl);

            if (resetError) {
                setError((resetError as { message?: string }).message || "Failed to send password reset email");
                return;
            }

            setIsSuccess(true);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    if (isSuccess) {
        return (
            <div className="min-h-screen flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12 bg-(--background)">
                <div className="w-full max-w-md text-center">
                    <div className="w-12 h-12 sm:w-16 sm:h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
                        <svg
                            className="w-6 h-6 sm:w-8 sm:h-8 text-green-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-bold text-(--foreground) mb-1.5 sm:mb-2">Check Your Email</h1>
                    <p className="text-sm sm:text-base text-gray-600 mb-3 sm:mb-4">
                        We&apos;ve sent a password reset link to <strong>{email}</strong>
                    </p>
                    <p className="text-xs sm:text-sm text-gray-500 mb-4 sm:mb-6">
                        Please check your inbox and click the link to reset your password. The link will expire in 1 hour.
                    </p>
                    <Link
                        href="/auth/signin"
                        className="inline-block py-2.5 sm:py-3 px-4 sm:px-6 rounded-lg font-medium text-sm sm:text-base text-white bg-(--primary) hover:bg-[#0320a0] transition-colors"
                    >
                        Back to Sign In
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12 bg-(--background)">
            <div className="w-full max-w-md">
                {/* Header */}
                <div className="text-center mb-6 sm:mb-8">
                    <h1 className="text-2xl sm:text-3xl font-bold text-(--foreground) mb-1.5 sm:mb-2">Forgot Password?</h1>
                    <p className="text-sm sm:text-base text-gray-600">Enter your email to receive a password reset link</p>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mb-3 sm:mb-4 p-2.5 sm:p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs sm:text-sm">
                        {error}
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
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
                            className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg border border-gray-300 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-(--primary) focus:border-transparent disabled:opacity-50"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="cursor-pointer w-full py-2.5 sm:py-3 px-4 rounded-lg font-medium text-sm sm:text-base text-white bg-(--primary) hover:bg-[#0320a0] disabled:opacity-60 transition-colors"
                    >
                        {isLoading ? "Sending..." : "Send Reset Link"}
                    </button>
                </form>

                {/* Back to Sign In Link */}
                <p className="mt-4 sm:mt-6 text-center text-xs sm:text-sm text-gray-600">
                    Remember your password?{" "}
                    <Link href="/auth/signin" className="text-(--primary) font-medium hover:underline">
                        Sign in
                    </Link>
                </p>
            </div>
        </div>
    );
}
