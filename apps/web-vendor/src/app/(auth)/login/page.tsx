/**
 * Vendor Login Page
 *
 * Supports login and forgot password flow with OTP verification
 */

"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { createBrowserClient, signInWithOAuth } from "@glanz/supabase-client";
import { toast } from "@/stores/use-toast-store";

type View = "login" | "forgot-email" | "forgot-otp" | "forgot-reset";

function LoginContent() {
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

    // URL params (for OAuth error messages)
    const searchParams = useSearchParams();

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
                return;
            }

            if (!authData?.user) {
                toast.error("Authentication failed");
                return;
            }

            // Check if user exists in users table
            const { data: userData, error: userError } = await supabase
                .from("users")
                .select("id, email, full_name")
                .eq("id", authData.user.id)
                .single();

            if (userError || !userData) {
                await supabase.auth.signOut();
                toast.error("Account not found. Please contact support.");
                return;
            }

            // Check if user is a member of any vendor (vendor_members for portal access)
            const { data: vendorMembership, error: membershipError } = await supabase
                .from("vendor_members")
                .select("id, vendor_id, role")
                .eq("user_id", authData.user.id)
                .single();

            if (membershipError || !vendorMembership) {
                await supabase.auth.signOut();
                toast.error("Access denied. You are not a member of any vendor.");
                return;
            }

            toast.success("Login successful!");
            window.location.href = "/dashboard";
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsLoading(false);
        }
    };

    // Send OTP handler
    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setIsLoading(true);

            const response = await fetch("/api/auth/forgot-password", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: forgotEmail }),
            });

            const data = await response.json();

            if (!response.ok) {
                toast.error(data.error || "Failed to send OTP");
                return;
            }

            toast.success("OTP sent! Please check your email.");
            setCurrentView("forgot-otp");
        } catch (err: unknown) {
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
            setIsGoogleLoading(true);
            const supabase = createBrowserClient();
            const { error } = await signInWithOAuth(supabase, "google");

            if (error) {
                toast.error((error as { message?: string }).message || "Failed to sign in with Google");
            }
            // If successful, the browser will redirect to Google OAuth
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsGoogleLoading(false);
        }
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

    // Common input style
    const inputStyle = {
        borderColor: "var(--admin-border)",
        "--tw-ring-color": "var(--admin-primary-light)",
    } as React.CSSProperties;

    // Render different views
    const renderContent = () => {
        switch (currentView) {
            case "forgot-email":
                return (
                    <>
                        {/* Header */}
                        <div className="text-center mb-8">
                            <div
                                className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
                                style={{ background: "var(--admin-primary)" }}
                            >
                                <span className="text-white text-2xl">🔐</span>
                            </div>
                            <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                                Forgot Password
                            </h1>
                            <p style={{ color: "var(--admin-text-muted)" }}>
                                Enter your email to receive a verification code
                            </p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleSendOtp} className="space-y-5">
                            <div>
                                <label
                                    htmlFor="forgot-email"
                                    className="block text-sm font-medium mb-1.5"
                                    style={{ color: "var(--admin-text)" }}
                                >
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
                                    className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                                    style={inputStyle}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full py-3 rounded-lg font-medium text-white disabled:opacity-60 transition-colors hover:opacity-90"
                                style={{ background: "var(--admin-primary)" }}
                            >
                                {isLoading ? "Sending..." : "Send OTP"}
                            </button>
                        </form>

                        {/* Back link */}
                        <button
                            onClick={handleBackToLogin}
                            className="w-full mt-4 text-sm text-center hover:underline"
                            style={{ color: "var(--admin-primary)" }}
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
                            <div
                                className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
                                style={{ background: "var(--admin-primary)" }}
                            >
                                <span className="text-white text-2xl">✉️</span>
                            </div>
                            <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                                Enter OTP
                            </h1>
                            <p style={{ color: "var(--admin-text-muted)" }}>
                                We sent a code to <strong>{forgotEmail}</strong>
                            </p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleVerifyOtp} className="space-y-5">
                            <div>
                                <label
                                    htmlFor="otp"
                                    className="block text-sm font-medium mb-1.5"
                                    style={{ color: "var(--admin-text)" }}
                                >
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
                                    className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2 text-center text-xl tracking-widest"
                                    style={inputStyle}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading || otp.length !== 6}
                                className="w-full py-3 rounded-lg font-medium text-white disabled:opacity-60 transition-colors hover:opacity-90"
                                style={{ background: "var(--admin-primary)" }}
                            >
                                {isLoading ? "Verifying..." : "Verify OTP"}
                            </button>
                        </form>

                        {/* Resend & Back links */}
                        <div className="mt-4 flex items-center justify-between text-sm">
                            <button
                                onClick={handleBackToLogin}
                                className="hover:underline"
                                style={{ color: "var(--admin-primary)" }}
                            >
                                ← Back to Login
                            </button>
                            <button
                                onClick={handleResendOtp}
                                disabled={isLoading}
                                className="hover:underline disabled:opacity-50"
                                style={{ color: "var(--admin-text-muted)" }}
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
                            <div
                                className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
                                style={{ background: "var(--admin-primary)" }}
                            >
                                <span className="text-white text-2xl">🔑</span>
                            </div>
                            <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                                Reset Password
                            </h1>
                            <p style={{ color: "var(--admin-text-muted)" }}>Enter your new password</p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleResetPassword} className="space-y-5">
                            <div>
                                <label
                                    htmlFor="new-password"
                                    className="block text-sm font-medium mb-1.5"
                                    style={{ color: "var(--admin-text)" }}
                                >
                                    New Password
                                </label>
                                <input
                                    id="new-password"
                                    type="password"
                                    required
                                    minLength={8}
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    disabled={isLoading}
                                    placeholder="Enter new password"
                                    className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                                    style={inputStyle}
                                />
                            </div>

                            <div>
                                <label
                                    htmlFor="confirm-password"
                                    className="block text-sm font-medium mb-1.5"
                                    style={{ color: "var(--admin-text)" }}
                                >
                                    Confirm Password
                                </label>
                                <input
                                    id="confirm-password"
                                    type="password"
                                    required
                                    minLength={8}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    disabled={isLoading}
                                    placeholder="Confirm new password"
                                    className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                                    style={inputStyle}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full py-3 rounded-lg font-medium text-white disabled:opacity-60 transition-colors hover:opacity-90"
                                style={{ background: "var(--admin-primary)" }}
                            >
                                {isLoading ? "Resetting..." : "Reset Password"}
                            </button>
                        </form>

                        {/* Back link */}
                        <button
                            onClick={handleBackToLogin}
                            className="w-full mt-4 text-sm text-center hover:underline"
                            style={{ color: "var(--admin-primary)" }}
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
                            <div
                                className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4"
                                style={{ background: "var(--admin-primary)" }}
                            >
                                <span className="text-white font-bold text-2xl">G</span>
                            </div>
                            <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                                Vendor Portal
                            </h1>
                            <p style={{ color: "var(--admin-text-muted)" }}>Sign in to manage your store</p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleLogin} className="space-y-5">
                            <div>
                                <label
                                    htmlFor="email"
                                    className="block text-sm font-medium mb-1.5"
                                    style={{ color: "var(--admin-text)" }}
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
                                    className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                                    style={inputStyle}
                                />
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label
                                        htmlFor="password"
                                        className="block text-sm font-medium"
                                        style={{ color: "var(--admin-text)" }}
                                    >
                                        Password
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => setCurrentView("forgot-email")}
                                        className="text-sm hover:underline cursor-pointer"
                                        style={{ color: "var(--admin-primary)" }}
                                    >
                                        Forgot Password?
                                    </button>
                                </div>
                                <input
                                    id="password"
                                    type="password"
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    disabled={isLoading}
                                    placeholder="Enter your password"
                                    className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                                    style={inputStyle}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading || isGoogleLoading}
                                className="w-full py-3 cursor-pointer rounded-lg font-medium text-white disabled:opacity-60 transition-colors hover:opacity-90"
                                style={{ background: "var(--admin-primary)" }}
                            >
                                {isLoading ? "Signing in..." : "Sign In"}
                            </button>
                        </form>

                        {/* Divider */}
                        <div className="relative my-6">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t" style={{ borderColor: "var(--admin-border)" }} />
                            </div>
                            <div className="relative flex justify-center text-sm">
                                <span
                                    className="px-3"
                                    style={{ background: "var(--admin-bg-card)", color: "var(--admin-text-muted)" }}
                                >
                                    or continue with
                                </span>
                            </div>
                        </div>

                        {/* Google Sign In Button */}
                        <button
                            type="button"
                            onClick={handleGoogleSignIn}
                            disabled={isLoading || isGoogleLoading}
                            className="w-full py-3 rounded-lg font-medium border flex items-center justify-center gap-3 disabled:opacity-60 transition-colors hover:opacity-90 cursor-pointer"
                            style={{
                                borderColor: "var(--admin-border)",
                                color: "var(--admin-text)",
                                background: "var(--admin-bg)",
                            }}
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
                    </>
                );
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--admin-bg)" }}>
            <div
                className="w-full max-w-md p-8 rounded-2xl"
                style={{
                    background: "var(--admin-bg-card)",
                    boxShadow: "var(--admin-shadow-lg)",
                }}
            >
                {renderContent()}
            </div>
        </div>
    );
}

// Loading fallback
function LoginSkeleton() {
    return (
        <div className="min-h-screen flex items-center justify-center px-4" style={{ background: "var(--admin-bg)" }}>
            <div
                className="w-full max-w-md p-8 rounded-2xl animate-pulse"
                style={{
                    background: "var(--admin-bg-card)",
                    boxShadow: "var(--admin-shadow-lg)",
                }}
            >
                <div className="text-center mb-8">
                    <div className="w-16 h-16 mx-auto rounded-2xl bg-gray-200 mb-4" />
                    <div className="h-6 bg-gray-200 rounded w-32 mx-auto mb-2" />
                    <div className="h-4 bg-gray-200 rounded w-48 mx-auto" />
                </div>
                <div className="space-y-5">
                    <div className="h-10 bg-gray-200 rounded" />
                    <div className="h-10 bg-gray-200 rounded" />
                    <div className="h-10 bg-gray-200 rounded" />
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

