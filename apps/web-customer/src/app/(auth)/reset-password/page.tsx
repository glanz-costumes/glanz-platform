/**
 * Reset Password Page
 * Allows user to set new password using token from email
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";
import { Eye, EyeOff } from "lucide-react";
import { createBrowserClient } from "@glanz/supabase-client";

function ResetPasswordContent() {
    const router = useRouter();
    const [newPassword, setNewPassword] = React.useState("");
    const [confirmPassword, setConfirmPassword] = React.useState("");
    const [isLoading, setIsLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [isSuccess, setIsSuccess] = React.useState(false);

    // Password visibility state
    const [showNewPassword, setShowNewPassword] = React.useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

    const validatePassword = (pwd: string): string | null => {
        if (pwd.length < 8) {
            return "Password must be at least 8 characters";
        }
        if (!/[A-Z]/.test(pwd)) {
            return "Password must contain at least one uppercase letter";
        }
        if (!/[a-z]/.test(pwd)) {
            return "Password must contain at least one lowercase letter";
        }
        if (!/[0-9]/.test(pwd)) {
            return "Password must contain at least one number";
        }
        if (!/[^A-Za-z0-9]/.test(pwd)) {
            return "Password must contain at least one special character";
        }
        return null;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        if (!newPassword || !confirmPassword) {
            setError("Both password fields are required");
            return;
        }

        const passwordError = validatePassword(newPassword);
        if (passwordError) {
            setError(passwordError);
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match");
            return;
        }

        try {
            setIsLoading(true);

            const supabase = createBrowserClient();

            // Update password using the token from URL (Supabase handles this automatically)
            const { error: updateError } = await supabase.auth.updateUser({
                password: newPassword,
            });

            if (updateError) {
                setError(updateError.message || "Failed to reset password");
                return;
            }

            setIsSuccess(true);

            // Redirect to signin after 2 seconds
            setTimeout(() => {
                router.push("/login");
            }, 2000);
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
                    <h1 className="text-xl sm:text-2xl font-bold text-(--foreground) mb-1.5 sm:mb-2">Password Reset!</h1>
                    <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
                        Your password has been successfully reset.
                    </p>
                    <p className="text-xs sm:text-sm text-gray-500">Redirecting to sign in...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12 bg-(--background)">
            <div className="w-full max-w-md">
                {/* Header */}
                <div className="text-center mb-6 sm:mb-8">
                    <h1 className="text-2xl sm:text-3xl font-bold text-(--foreground) mb-1.5 sm:mb-2">Reset Password</h1>
                    <p className="text-sm sm:text-base text-gray-600">Enter your new password</p>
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
                        <label htmlFor="newPassword" className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">
                            New Password
                        </label>
                        <div className="relative">
                            <input
                                id="newPassword"
                                type={showNewPassword ? "text" : "password"}
                                required
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                disabled={isLoading}
                                placeholder="Enter new password"
                                className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg border border-gray-300 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-(--primary) focus:border-transparent disabled:opacity-50 pr-10"
                            />
                            <button
                                type="button"
                                onClick={() => setShowNewPassword(!showNewPassword)}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                            >
                                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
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
                        <div className="relative">
                            <input
                                id="confirmPassword"
                                type={showConfirmPassword ? "text" : "password"}
                                required
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                disabled={isLoading}
                                placeholder="Confirm new password"
                                className="w-full px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg border border-gray-300 bg-background text-sm focus:outline-none focus:ring-2 focus:ring-(--primary) focus:border-transparent disabled:opacity-50 pr-10"
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                            >
                                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="cursor-pointer w-full py-2.5 sm:py-3 px-4 rounded-lg font-medium text-sm sm:text-base text-white bg-(--primary) hover:bg-[#0320a0] disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
                    >
                        {isLoading ? (
                            <div className="flex gap-1.5">
                                <div className="w-2 h-2 bg-white/40 rounded-full animate-pulse"></div>
                                <div className="w-2 h-2 bg-white/60 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                                <div className="w-2 h-2 bg-white/40 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                            </div>
                        ) : (
                            "Reset Password"
                        )}
                    </button>
                </form>

                {/* Back to Sign In Link */}
                <p className="mt-4 sm:mt-6 text-center text-xs sm:text-sm text-gray-600">
                    <Link href="/login" className="text-(--primary) font-medium hover:underline">
                        Back to Sign In
                    </Link>
                </p>
            </div>
        </div>
    );
}

export default function ResetPasswordPage() {
    return (
        <Suspense
            fallback={
                <div className="min-h-screen flex items-center justify-center px-3 sm:px-4 py-8 sm:py-12 bg-(--background) animate-pulse">
                    <div className="text-center">
                        <div className="w-12 h-12 bg-gray-100 rounded-full mx-auto mb-4"></div>
                        <p className="text-sm sm:text-base text-gray-500 font-medium">Loading...</p>
                    </div>
                </div>
            }
        >
            <ResetPasswordContent />
        </Suspense>
    );
}
