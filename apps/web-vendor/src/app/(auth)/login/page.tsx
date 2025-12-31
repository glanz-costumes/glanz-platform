/**
 * Vendor Login Page
 *
 * Supports login and forgot password flow with OTP verification
 */

"use client";

import * as React from "react";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "@/stores/use-toast-store";

type View = "login" | "forgot-email" | "forgot-otp" | "forgot-reset";

export default function LoginPage() {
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

            const { data: userData, error: userError } = await supabase
                .from("users")
                .select("id, role")
                .eq("id", authData.user.id)
                .single();

            if (userError || !userData) {
                await supabase.auth.signOut();
                toast.error("Invalid login credentials");
                return;
            }

            if (userData.role !== "vendor") {
                await supabase.auth.signOut();
                toast.error("Invalid login credentials");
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
                                        className="text-sm hover:underline"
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
                                disabled={isLoading}
                                className="w-full py-3 rounded-lg font-medium text-white disabled:opacity-60 transition-colors hover:opacity-90"
                                style={{ background: "var(--admin-primary)" }}
                            >
                                {isLoading ? "Signing in..." : "Sign In"}
                            </button>
                        </form>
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
