/**
 * Customer Login Page
 *
 * Supports login and forgot password flow with OTP verification
 */

"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { createBrowserClient, signInWithOAuth } from "@glanz/supabase-client";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";
import { pollForUserRecord } from "@/lib/auth-utils";

type View = "login" | "forgot-email" | "forgot-otp" | "forgot-reset";

function LoginContent() {
    const router = useRouter();
    // View state
    const [currentView, setCurrentView] = React.useState<View>("login");

    // Login form state
    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");

    // Forgot password state
    const [forgotEmail, setForgotEmail] = React.useState("");
    const [otp, setOtp] = React.useState("");
    const [resetToken, setResetToken] = React.useState("");
    const [newPassword, setNewPassword] = React.useState("");
    const [confirmPassword, setConfirmPassword] = React.useState("");

    // Loading state
    const [isLoading, setIsLoading] = React.useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = React.useState(false);

    // Password visibility state
    const [showPassword, setShowPassword] = React.useState(false);
    const [showNewPassword, setShowNewPassword] = React.useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

    // URL params (for OAuth error messages and redirect)
    const searchParams = useSearchParams();
    const returnTo = searchParams.get("returnTo") || searchParams.get("redirect") || "/";
    const viewParam = searchParams.get("view");

    // Handle view param from URL
    React.useEffect(() => {
        if (viewParam === "forgot") {
            setCurrentView("forgot-email");
        }
    }, [viewParam]);

    // Show error from URL params (OAuth callback errors)
    React.useEffect(() => {
        const error = searchParams.get("error");
        if (error) {
            toast.error(decodeURIComponent(error));
            // Clean up URL
            window.history.replaceState({}, "", "/login");
        }
    }, [searchParams]);

    // Login handler
    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setIsLoading(true);

            const supabase = createBrowserClient();

            const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (signInError) {
                toast.error(signInError.message || "Invalid email or password");
                setIsLoading(false);
                return;
            }

            if (!authData?.user) {
                toast.error("Authentication failed");
                setIsLoading(false);
                return;
            }

            // Check if user exists in users table (login should NOT create users)
            // Use professional polling utility to wait for database trigger
            const userData = await pollForUserRecord(supabase, authData.user.id, {
                maxWait: 3000, // Wait up to 3 seconds for trigger
                interval: 200,
                exponentialBackoff: true,
            });

            if (!userData) {
                // User record doesn't exist - this is a signup issue, not a login issue
                await supabase.auth.signOut();
                toast.error("Account not found. Please sign up first.");
                setIsLoading(false);
                return;
            }

            toast.success("Login successful!");
            
            // Sync server state before navigation
            router.refresh();

            // Use router.push for faster, SPA-style navigation
            router.push(returnTo);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
            setIsLoading(false);
        }
    };

    // Send OTP handler
    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            // console.log("[Login] handleSendOtp called for:", forgotEmail);
            
            // Basic validation before calling API
            if (!forgotEmail || forgotEmail.trim() === "") {
                console.warn("[Login] handleSendOtp: Empty email provided");
                toast.error("Please enter your email address first");
                return;
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(forgotEmail)) {
                console.warn("[Login] handleSendOtp: Invalid email format:", forgotEmail);
                toast.error("Please enter a valid email address");
                return;
            }

            setIsLoading(true);

            // console.log("[Login] Sending OTP request to /api/auth/forgot-password...");
            const response = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: forgotEmail }),
            });

            const data = await response.json();
            // console.log("[Login] OTP API response status:", response.status);
            // console.log("[Login] OTP API response data:", data);

            if (!response.ok) {
                console.error("[Login] OTP request failed:", data.error);
                toast.error(data.error || "Failed to send OTP");
                return;
            }

            // console.log("[Login] OTP sent successfully. Transitioning to OTP verification view.");
            toast.success("OTP sent! Please check your email.");
            setCurrentView("forgot-otp");
        } catch (err: unknown) {
            console.error("[Login] Unexpected error in handleSendOtp:", err);
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    // Verify OTP handler
    const handleVerifyOtp = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setIsLoading(true);

            const response = await fetch("/api/auth/verify-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: forgotEmail, otp }),
            });

            const data = await response.json();

            if (!response.ok) {
                toast.error(data.error || "Invalid OTP");
                return;
            }

            toast.success("OTP verified!");
            setResetToken(data.resetToken);
            setCurrentView("forgot-reset");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    // Reset password handler
    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }

        if (newPassword.length < 8) {
            toast.error("Password must be at least 8 characters");
            return;
        }

        try {
            setIsLoading(true);

            const response = await fetch("/api/auth/reset-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    resetToken,
                    password: newPassword,
                    confirmPassword,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                toast.error(data.error || "Failed to reset password");
                return;
            }

            toast.success("Password reset successfully! Please login.");
            // Reset all state
            setForgotEmail("");
            setOtp("");
            setResetToken("");
            setNewPassword("");
            setConfirmPassword("");
            setCurrentView("login");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    // Back to login handler
    const handleBackToLogin = () => {
        setForgotEmail("");
        setOtp("");
        setResetToken("");
        setNewPassword("");
        setConfirmPassword("");
        setCurrentView("login");
    };

    // Google sign-in handler
    const handleGoogleSignIn = async () => {
        try {
            // console.log("[Login] Initiating Google Sign-In...");
            setIsGoogleLoading(true);
            const supabase = createBrowserClient();
            
            // Generate redirect URL with proper callback path
            const redirectUrl = `${window.location.origin}/auth/callback?returnTo=${encodeURIComponent(returnTo)}`;
            // console.log("[Login] Google Redirect URL:", redirectUrl);

            const { data, error } = await signInWithOAuth(supabase, "google", redirectUrl);

            if (error) {
                console.error("[Login] Google Sign-In error:", error);
                toast.error((error as { message?: string }).message || "Failed to sign in with Google");
                setIsGoogleLoading(false);
            } else if (data?.url) {
                // console.log("[Login] Redirecting to Google OAuth URL...");
                window.location.href = data.url;
            }
        } catch (err: unknown) {
            console.error("[Login] Unexpected Google Sign-In error:", err);
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
            setIsGoogleLoading(false);
        }
    };

    // View transition handlers
    const goToForgotPassword = () => {
        // console.log("[Login] Transitioning to Forgot Password view. Email preserved:", email);
        setForgotEmail(email); // Carry over typed email
        setCurrentView("forgot-email");
    };

    // Resend OTP handler
    const handleResendOtp = async () => {
        try {
            setIsLoading(true);

            const response = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: forgotEmail }),
            });

            const data = await response.json();

            if (!response.ok) {
                toast.error(data.error || "Failed to resend OTP");
                return;
            }

            toast.success("New OTP sent! Please check your email.");
            setOtp("");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    // Render different views
    const renderContent = () => {
        switch (currentView) {
            case "forgot-email":
                return (
                    <>
                        {/* Header */}
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 bg-(--primary)">
                                <span className="text-white text-2xl">🔒</span>
                            </div>
                            <h1 className="text-2xl font-bold text-gray-900">Forgot Password</h1>
                            <p className="text-gray-500 mt-2">Enter your email to receive a verification code</p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSendOtp} className="space-y-5">
                            <div>
                                <label htmlFor="forgot-email" className="block text-sm font-medium mb-1.5 text-gray-700">
                                    Email Address
                                </label>
                                <input
                                    id="forgot-email"
                                    type="email"
                                    required
                                    value={forgotEmail}
                                    onChange={(e) => setForgotEmail(e.target.value)}
                                    disabled={isLoading}
                                    placeholder="Enter your email"
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-(--primary)/20 focus:border-(--primary) text-base sm:text-sm"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-60 transition-all bg-(--primary) hover:bg-(--primary)/90 cursor-pointer"
                            >
                                {isLoading ? "Sending..." : "Send OTP"}
                            </button>
                        </form>

                        {/* Back link */}
                        <button
                            onClick={handleBackToLogin}
                            className="w-full mt-4 text-sm text-center text-(--primary) hover:underline cursor-pointer"
                        >
                            ← Back to Login
                        </button>
                    </>
                );

            case "forgot-otp":
                return (
                    <>
                        {/* Header */}
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 bg-(--primary)">
                                <span className="text-white text-2xl">📧</span>
                            </div>
                            <h1 className="text-2xl font-bold text-gray-900">Enter OTP</h1>
                            <p className="text-gray-500 mt-2">
                                We sent a code to <strong>{forgotEmail}</strong>
                            </p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleVerifyOtp} className="space-y-5">
                            <div>
                                <label htmlFor="otp" className="block text-sm font-medium mb-1.5 text-gray-700">
                                    Verification Code
                                </label>
                                <input
                                    id="otp"
                                    type="text"
                                    required
                                    maxLength={6}
                                    value={otp}
                                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                                    disabled={isLoading}
                                    placeholder="Enter 6-digit code"
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-(--primary)/20 focus:border-(--primary) text-center text-xl tracking-widest"
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading || otp.length !== 6}
                                className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-60 transition-all bg-(--primary) hover:bg-(--primary)/90 cursor-pointer"
                            >
                                {isLoading ? "Verifying..." : "Verify OTP"}
                            </button>
                        </form>

                        {/* Resend & Back links */}
                        <div className="mt-4 flex items-center justify-between text-sm">
                            <button
                                onClick={handleBackToLogin}
                                className="text-(--primary) hover:underline cursor-pointer"
                            >
                                ← Back to Login
                            </button>
                            <button
                                onClick={handleResendOtp}
                                disabled={isLoading}
                                className="text-gray-500 hover:underline disabled:opacity-50 cursor-pointer"
                            >
                                Resend OTP
                            </button>
                        </div>
                    </>
                );

            case "forgot-reset":
                return (
                    <>
                        {/* Header */}
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 bg-(--primary)">
                                <span className="text-white text-2xl">🔑</span>
                            </div>
                            <h1 className="text-2xl font-bold text-gray-900">Reset Password</h1>
                            <p className="text-gray-500 mt-2">Enter your new password</p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleResetPassword} className="space-y-5">
                            <div>
                                <label htmlFor="new-password" className="block text-sm font-medium mb-1.5 text-gray-700">
                                    New Password
                                </label>
                                <div className="relative">
                                    <input
                                        id="new-password"
                                        type={showNewPassword ? "text" : "password"}
                                        required
                                        minLength={8}
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        disabled={isLoading}
                                        placeholder="Enter new password"
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-(--primary)/20 focus:border-(--primary) pr-11"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword(!showNewPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                                    >
                                        {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="confirm-password"
                                    className="block text-sm font-medium mb-1.5 text-gray-700"
                                >
                                    Confirm Password
                                </label>
                                <div className="relative">
                                    <input
                                        id="confirm-password"
                                        type={showConfirmPassword ? "text" : "password"}
                                        required
                                        minLength={8}
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        disabled={isLoading}
                                        placeholder="Confirm new password"
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-(--primary)/20 focus:border-(--primary) pr-11"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                                    >
                                        {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full py-3 rounded-xl font-semibold text-white disabled:opacity-60 transition-all bg-(--primary) hover:bg-(--primary)/90 cursor-pointer"
                            >
                                {isLoading ? "Resetting..." : "Reset Password"}
                            </button>
                        </form>

                        {/* Back link */}
                        <button
                            onClick={handleBackToLogin}
                            className="w-full mt-4 text-sm text-center text-(--primary) hover:underline cursor-pointer"
                        >
                            ← Back to Login
                        </button>
                    </>
                );

            default: // login
                return (
                    <>
                        {/* Header */}
                        <div className="text-center mb-8">
                            <Link href="/" className="flex flex-col items-center gap-2 mb-6 group">
                                <div className="relative w-12 h-12 sm:w-16 sm:h-16 shrink-0">
                                    <Image
                                        src="/logo.png"
                                        alt="Glanz"
                                        fill
                                        className="bg-transparent object-contain transition-transform group-hover:scale-110"
                                        sizes="(max-width: 640px) 48px, 64px"
                                        priority
                                    />
                                </div>
                                <span className="font-bold font-playfair-custom text-3xl sm:text-4xl tracking-tight text-secondary">
                                    GLANZ
                                </span>
                            </Link>
                            <h1 className="text-2xl font-bold text-gray-900">Welcome Back</h1>
                            <p className="text-gray-500 mt-2">Sign in to your account</p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleLogin} className="space-y-5">
                            <div>
                                <label htmlFor="email" className="block text-sm font-medium mb-1.5 text-gray-700">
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
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-(--primary)/20 focus:border-(--primary) text-base sm:text-sm"
                                />
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                                        Password
                                    </label>
                                    <button
                                        type="button"
                                        onClick={goToForgotPassword}
                                        className="text-sm text-(--primary) hover:underline cursor-pointer"
                                    >
                                        Forgot Password?
                                    </button>
                                </div>
                                <div className="relative">
                                    <input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        disabled={isLoading}
                                        placeholder="Enter your password"
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-(--primary)/20 focus:border-(--primary) pr-11"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                                    >
                                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading || isGoogleLoading}
                                className="w-full py-3 cursor-pointer rounded-xl font-semibold text-white disabled:opacity-60 transition-all bg-(--primary) hover:bg-(--primary)/90"
                            >
                                {isLoading ? "Signing in..." : "Sign In"}
                            </button>
                        </form>

                        {/* Divider */}
                        <div className="relative my-6">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-200" />
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span className="px-3 bg-white text-gray-500">or continue with</span>
                            </div>
                        </div>

                        {/* Google Sign In Button */}
                        <button
                            type="button"
                            onClick={handleGoogleSignIn}
                            disabled={isLoading || isGoogleLoading}
                            className="w-full py-3 rounded-xl font-medium border border-gray-200 flex items-center justify-center gap-3 disabled:opacity-60 transition-all hover:bg-gray-50 cursor-pointer"
                        >
                            {/* Google Icon */}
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
                            {isGoogleLoading ? "Signing in..." : "Google"}
                        </button>

                        {/* Sign up link */}
                        <p className="mt-6 text-center text-sm text-gray-500">
                            Don&apos;t have an account?{" "}
                            <Link href="/signup" className="font-semibold text-(--primary) hover:underline">
                                Sign up
                            </Link>
                        </p>
                    </>
                );
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4 bg-background py-12">
            <div className="w-full max-w-md p-8 rounded-2xl bg-background shadow-xl">{renderContent()}</div>
        </div>
    );
}

// Loading fallback
function LoginSkeleton() {
    return (
        <div className="min-h-screen flex items-center justify-center px-4 bg-gray-50">
            <div className="w-full max-w-md p-8 rounded-2xl bg-white shadow-xl animate-pulse">
                <div className="text-center mb-8">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-gray-200 mb-4" />
                    <div className="h-6 bg-gray-200 rounded w-32 mx-auto mb-2" />
                    <div className="h-4 bg-gray-200 rounded w-48 mx-auto" />
                </div>
                <div className="space-y-5">
                    <div className="h-12 bg-gray-200 rounded-xl" />
                    <div className="h-12 bg-gray-200 rounded-xl" />
                    <div className="h-12 bg-gray-200 rounded-xl" />
                </div>
            </div>
        </div>
    );
}

export default function LoginPage() {
    return (
        <React.Suspense fallback={<LoginSkeleton />}>
            <LoginContent />
        </React.Suspense>
    );
}
