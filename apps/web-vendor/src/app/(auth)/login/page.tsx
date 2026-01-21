/**
 * Vendor Login Page
 *
 * Supports login and forgot password flow with OTP verification
 */

"use client";

import * as React from "react";
import Image from "next/image";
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
    const [showPassword, setShowPassword] = React.useState(false);

    // Forgot password state
    const [forgotEmail, setForgotEmail] = React.useState("");
    const [otp, setOtp] = React.useState("");
    const [resetToken, setResetToken] = React.useState("");
    const [newPassword, setNewPassword] = React.useState("");
    const [showNewPassword, setShowNewPassword] = React.useState(false);
    const [confirmPassword, setConfirmPassword] = React.useState("");
    const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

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
            setShowNewPassword(false);
            setConfirmPassword("");
            setShowConfirmPassword(false);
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
        setShowNewPassword(false);
        setConfirmPassword("");
        setShowConfirmPassword(false);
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

    // Common input style - Shopify-like
    const inputStyle = {
        borderColor: "var(--admin-border)",
        backgroundColor: "var(--admin-bg-card)",
        color: "var(--admin-text)",
        "--tw-ring-color": "var(--admin-secondary)",
        "--tw-ring-offset-color": "var(--admin-bg-card)",
    } as React.CSSProperties;

    // Render different views (login + forgot flows)
    const renderContent = () => {
        switch (currentView) {
            case "forgot-email":
                return (
                    <>
                        {/* Header */}
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center mb-6">
                                <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: "var(--admin-secondary-light)" }}>
                                    <span className="text-2xl">🔐</span>
                                </div>
                            </div>
                            <h1 className="text-2xl font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                                Forgot password?
                            </h1>
                            <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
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
                                    placeholder="you@example.com"
                                    className="w-full px-4 py-3 rounded-lg border outline-none transition-all focus:ring-2 focus:border-transparent text-base"
                                    style={inputStyle}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full py-3.5 rounded-lg font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:shadow-lg active:scale-[0.99]"
                                style={{ 
                                    background: "var(--admin-secondary)",
                                    boxShadow: isLoading ? "none" : "0 1px 3px rgba(45, 51, 148, 0.2), 0 1px 2px rgba(45, 51, 148, 0.1)"
                                }}
                            >
                                {isLoading ? "Sending..." : "Send code"}
                            </button>
                        </form>

                        {/* Back link */}
                        <button
                            onClick={handleBackToLogin}
                            className="w-full mt-4 text-sm font-medium text-center hover:underline transition-all"
                            style={{ color: "var(--admin-secondary)" }}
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
                            <div className="inline-flex items-center justify-center mb-6">
                                <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: "var(--admin-secondary-light)" }}>
                                    <span className="text-2xl">✉️</span>
                                </div>
                            </div>
                            <h1 className="text-2xl font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                                Enter verification code
                            </h1>
                            <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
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
                                    placeholder="000000"
                                    className="w-full px-4 py-3 rounded-lg border outline-none transition-all focus:ring-2 focus:border-transparent text-center text-2xl tracking-widest font-semibold"
                                    style={inputStyle}
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading || otp.length !== 6}
                                className="w-full py-3.5 rounded-lg font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:shadow-lg active:scale-[0.99]"
                                style={{ 
                                    background: "var(--admin-secondary)",
                                    boxShadow: isLoading || otp.length !== 6 ? "none" : "0 1px 3px rgba(45, 51, 148, 0.2), 0 1px 2px rgba(45, 51, 148, 0.1)"
                                }}
                            >
                                {isLoading ? "Verifying..." : "Verify code"}
                            </button>
                        </form>

                        {/* Resend & Back links */}
                        <div className="mt-4 flex items-center justify-between text-sm">
                            <button
                                onClick={handleBackToLogin}
                                className="hover:underline font-medium transition-all"
                                style={{ color: "var(--admin-secondary)" }}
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
                            <div className="inline-flex items-center justify-center mb-6">
                                <div className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: "var(--admin-secondary-light)" }}>
                                    <span className="text-2xl">🔑</span>
                                </div>
                            </div>
                            <h1 className="text-2xl font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                                Reset your password
                            </h1>
                            <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Enter your new password</p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleResetPassword} className="space-y-6">
                            <div>
                                <label
                                    htmlFor="new-password"
                                    className="block text-sm font-medium mb-2"
                                    style={{ color: "var(--admin-text)" }}
                                >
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
                                        className="w-full px-4 py-3 pr-12 rounded-lg border outline-none transition-all focus:ring-2 focus:border-transparent text-base"
                                        style={inputStyle}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword(!showNewPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md hover:bg-[var(--admin-bg-hover)] transition-colors"
                                        style={{ color: "var(--admin-text-muted)" }}
                                        aria-label={showNewPassword ? "Hide password" : "Show password"}
                                    >
                                        {showNewPassword ? (
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                            </svg>
                                        ) : (
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="confirm-password"
                                    className="block text-sm font-medium mb-2"
                                    style={{ color: "var(--admin-text)" }}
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
                                        className="w-full px-4 py-3 pr-12 rounded-lg border outline-none transition-all focus:ring-2 focus:border-transparent text-base"
                                        style={inputStyle}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md hover:bg-[var(--admin-bg-hover)] transition-colors"
                                        style={{ color: "var(--admin-text-muted)" }}
                                        aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                    >
                                        {showConfirmPassword ? (
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                            </svg>
                                        ) : (
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full py-3.5 rounded-lg font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:shadow-lg active:scale-[0.99]"
                                style={{ 
                                    background: "var(--admin-secondary)",
                                    boxShadow: isLoading ? "none" : "0 1px 3px rgba(45, 51, 148, 0.2), 0 1px 2px rgba(45, 51, 148, 0.1)"
                                }}
                            >
                                {isLoading ? "Resetting..." : "Reset password"}
                            </button>
                        </form>

                        {/* Back link */}
                        <button
                            onClick={handleBackToLogin}
                            className="w-full mt-4 text-sm font-medium text-center hover:underline transition-all"
                            style={{ color: "var(--admin-secondary)" }}
                        >
                            ← Back to Login
                        </button>
                    </>
                );

            default: // login
                return (
                    <>
                        {/* Header */}
                        <div className="mb-7">
                            <div className="mb-4 flex flex-col items-center gap-2.5">
                                <Image
                                    src="https://dekelkpmdmskcewkwmqb.supabase.co/storage/v1/object/public/logo/glanzlogo.png"
                                    alt="Glanz Logo"
                                    width={104}
                                    height={28}
                                    className="h-7 w-auto"
                                    priority
                                />
                            </div>
                            <h1 className="text-2xl font-semibold text-center mb-1.5"
                                style={{ color: "var(--admin-text)" }}
                            >
                                Access your store dashboard
                            </h1>
                            <p className="text-[11px] text-center" style={{ color: "var(--admin-text-muted)" }}>
                                Vendor login for approved Glanz sellers
                            </p>
                        </div>

                        {/* Form */}
                        <form onSubmit={handleLogin} className="space-y-5">
                            <div>
                                <label
                                    htmlFor="email"
                                    className="block text-sm font-medium mb-2"
                                    style={{ color: "var(--admin-text)" }}
                                >
                                    Email address
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    disabled={isLoading}
                                    placeholder="you@store.com"
                                    className="w-full px-4 py-3 rounded-lg border outline-none transition-all focus:ring-2 focus:border-transparent text-base"
                                    style={inputStyle}
                                />
                            </div>

                            <div>
                                <div className="flex items-center justify-between mb-2">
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
                                        className="text-sm font-medium hover:underline transition-all"
                                        style={{ color: "var(--admin-secondary)" }}
                                    >
                                        Forgot password?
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
                                        placeholder="••••••••"
                                        className="w-full px-4 py-3 pr-12 rounded-lg border outline-none transition-all focus:ring-2 focus:border-transparent text-base"
                                        style={inputStyle}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-md hover:bg-[var(--admin-bg-hover)] transition-colors"
                                        style={{ color: "var(--admin-text-muted)" }}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                    >
                                        {showPassword ? (
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                            </svg>
                                        ) : (
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                            </svg>
                                        )}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading || isGoogleLoading}
                                className="w-full h-12 rounded-lg font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:shadow-lg active:scale-[0.99]"
                                style={{
                                    background: "var(--admin-secondary)",
                                    boxShadow:
                                        isLoading || isGoogleLoading
                                            ? "none"
                                            : "0 1px 3px rgba(45, 51, 148, 0.2), 0 1px 2px rgba(45, 51, 148, 0.1)",
                                }}
                            >
                                {isLoading ? "Signing you in…" : "Sign in to dashboard"}
                            </button>
                        </form>

                        {/* Divider */}
                        <div className="relative my-7">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t" style={{ borderColor: "var(--admin-border-light)" }} />
                            </div>
                            <div className="relative flex justify-center text-xs">
                                <span
                                    className="px-4"
                                    style={{ background: "var(--admin-bg-card)", color: "var(--admin-text-muted)" }}
                                >
                                    or
                                </span>
                            </div>
                        </div>

                        {/* Google Sign In Button */}
                        <div className="space-y-2.5">
                            <button
                                type="button"
                                onClick={handleGoogleSignIn}
                                disabled={isLoading || isGoogleLoading}
                                className="w-full h-10 rounded-md font-medium border flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:bg-[var(--admin-bg-hover)] active:scale-[0.99] text-[13px]"
                                style={{
                                    borderColor: "var(--admin-border)",
                                    color: "var(--admin-text)",
                                    background: "var(--admin-bg-card)",
                                }}
                            >
                                {/* Google Icon */}
                                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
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
                                {isGoogleLoading ? "Signing in with Google…" : "Sign in with Google"}
                            </button>
                            <p className="text-[11px] text-center" style={{ color: "var(--admin-text-muted)" }}>
                                Use Google only if your vendor account has been provisioned for it
                            </p>

                            <p className="mt-1.5 text-[11px] text-center" style={{ color: "var(--admin-text-muted)" }}>
                                🔒 Secure vendor-only access
                            </p>
                        </div>
                    </>
                );
        }
    };

    return (
        <div
            className="min-h-screen flex items-center justify-center px-4 py-8"
            style={{ background: "var(--admin-bg)" }}
        >
            <div className="w-full max-w-sm md:max-w-md lg:max-w-lg mx-auto">
                <div
                    className="rounded-lg border px-6 py-7 sm:px-8 sm:py-8"
                    style={{
                        background: "var(--admin-bg-card)",
                        borderColor: "var(--admin-border-light)",
                        boxShadow: "var(--admin-shadow-md)",
                    }}
                >
                    {renderContent()}
                </div>

                <p
                    className="mt-4 text-center text-xs leading-relaxed"
                    style={{ color: "var(--admin-text-muted)" }}
                >
                    Having trouble logging in?{" "}
                    <span className="font-medium" style={{ color: "var(--admin-secondary)" }}>
                        Contact Glanz support
                    </span>
                    .{" "}
                    <span className="mx-1 text-[10px]" style={{ color: "var(--admin-text-muted)" }}>
                        |
                    </span>
                    <span className="text-[10px]" style={{ color: "var(--admin-text-muted)" }}>
                        © {new Date().getFullYear()} Glanz Costumes
                    </span>
                </p>
            </div>
        </div>
    );
}

// Loading fallback
function LoginSkeleton() {
    return (
        <div
            className="min-h-screen flex items-center justify-center px-4 py-8"
            style={{ background: "var(--admin-bg)" }}
        >
            <div className="w-full max-w-sm md:max-w-md lg:max-w-lg mx-auto animate-pulse">
                <div
                    className="rounded-lg border px-6 py-7 sm:px-8 sm:py-8"
                    style={{
                        background: "var(--admin-bg-card)",
                        borderColor: "var(--admin-border-light)",
                        boxShadow: "var(--admin-shadow-md)",
                    }}
                >
                    <div className="space-y-5 sm:space-y-6">
                        <div className="mb-2 space-y-3 text-center">
                            <div className="h-7 w-28 rounded bg-gray-800/20 mx-auto" />
                            <div className="h-5 w-40 rounded bg-gray-800/10 mx-auto" />
                        </div>
                        <div>
                            <div className="h-4 bg-gray-800/20 rounded w-24 mb-2" />
                            <div className="h-10 bg-gray-800/10 rounded" />
                        </div>
                        <div>
                            <div className="h-4 bg-gray-800/20 rounded w-20 mb-2" />
                            <div className="h-10 bg-gray-800/10 rounded" />
                        </div>
                        <div className="h-10 bg-gray-800/10 rounded" />
                    </div>
                </div>
                <div className="mt-4 h-3 bg-gray-800/10 rounded w-48 mx-auto" />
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

