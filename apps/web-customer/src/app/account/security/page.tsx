/**
 * Security Page
 * Change password, manage email/phone verification, connected accounts
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/components/protected-route";
import { Eye, EyeOff } from "lucide-react";
import { createBrowserClient } from "@glanz/supabase-client";

function SecurityContent() {
    const router = useRouter();
    const { user } = useAuth();
    const [currentPassword, setCurrentPassword] = React.useState("");
    const [newPassword, setNewPassword] = React.useState("");
    const [confirmPassword, setConfirmPassword] = React.useState("");
    const [isChangingPassword, setIsChangingPassword] = React.useState(false);
    const [isResendingEmail, setIsResendingEmail] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [success, setSuccess] = React.useState(false);

    // Password visibility state
    const [showCurrentPassword, setShowCurrentPassword] = React.useState(false);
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

    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(false);

        if (!currentPassword || !newPassword || !confirmPassword) {
            setError("All password fields are required");
            return;
        }

        const passwordError = validatePassword(newPassword);
        if (passwordError) {
            setError(passwordError);
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("New passwords do not match");
            return;
        }

        try {
            setIsChangingPassword(true);

            const supabase = createBrowserClient();

            // Verify current password by attempting to sign in
            const { error: signInError } = await supabase.auth.signInWithPassword({
                email: user?.email || "",
                password: currentPassword,
            });

            if (signInError) {
                setError("Current password is incorrect");
                return;
            }

            // Update password
            const { error: updateError } = await supabase.auth.updateUser({
                password: newPassword,
            });

            if (updateError) {
                setError(updateError.message || "Failed to change password");
                return;
            }

            setSuccess(true);
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setTimeout(() => setSuccess(false), 3000);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            setError(message);
        } finally {
            setIsChangingPassword(false);
        }
    };

    const handleResendVerificationEmail = async () => {
        try {
            setIsResendingEmail(true);
            const supabase = createBrowserClient();

            if (!user?.email) {
                setError("Email not found");
                return;
            }

            const { error } = await supabase.auth.resend({
                type: "signup",
                email: user.email,
            });

            if (error) {
                setError("Failed to resend verification email");
                return;
            }

            setSuccess(true);
            setTimeout(() => setSuccess(false), 3000);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            setError(message);
        } finally {
            setIsResendingEmail(false);
        }
    };

    return (
        <div className="min-h-screen bg-[var(--background)] py-8">
            <div className="container mx-auto px-4 max-w-3xl">
                <div className="mb-6">
                    <button
                        onClick={() => router.back()}
                        className="text-sm text-gray-600 hover:text-[var(--primary)] mb-4"
                    >
                        ← Back
                    </button>
                    <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-semibold text-[var(--foreground)]">
                        Security
                    </h1>
                    <p className="text-gray-600 mt-2">Manage your account security settings</p>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>
                )}

                {success && (
                    <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
                        {isChangingPassword ? "Password changed successfully!" : "Verification email sent!"}
                    </div>
                )}

                <div className="space-y-6">
                    {/* Change Password */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <h2 className="text-lg font-semibold text-[var(--foreground)] mb-4">Change Password</h2>
                        <form onSubmit={handleChangePassword} className="space-y-4">
                            <div>
                                <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700 mb-1">
                                    Current Password
                                </label>
                                <div className="relative">
                                    <input
                                        id="currentPassword"
                                        type={showCurrentPassword ? "text" : "password"}
                                        required
                                        value={currentPassword}
                                        onChange={(e) => setCurrentPassword(e.target.value)}
                                        disabled={isChangingPassword}
                                        placeholder="Enter current password"
                                        className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-background focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50 pr-10"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                                    >
                                        {showCurrentPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                            </div>

                            <div>
                                <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1">
                                    New Password
                                </label>
                                <div className="relative">
                                    <input
                                        id="newPassword"
                                        type={showNewPassword ? "text" : "password"}
                                        required
                                        value={newPassword}
                                        onChange={(e) => setNewPassword(e.target.value)}
                                        disabled={isChangingPassword}
                                        placeholder="Enter new password"
                                        className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-background focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50 pr-10"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowNewPassword(!showNewPassword)}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
                                    >
                                        {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                                    </button>
                                </div>
                                <p className="text-xs text-gray-500 mt-1">
                                    Must be at least 8 characters with uppercase, lowercase, number, and special character
                                </p>
                            </div>

                            <div>
                                <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
                                    Confirm New Password
                                </label>
                                <div className="relative">
                                    <input
                                        id="confirmPassword"
                                        type={showConfirmPassword ? "text" : "password"}
                                        required
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                        disabled={isChangingPassword}
                                        placeholder="Confirm new password"
                                        className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-background focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50 pr-10"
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
                                disabled={isChangingPassword}
                                className="px-6 py-2.5 rounded-lg font-medium text-white bg-[var(--primary)] hover:bg-[#0320a0] disabled:opacity-60 transition-colors"
                            >
                                {isChangingPassword ? "Changing..." : "Change Password"}
                            </button>
                        </form>
                    </div>

                    {/* Email Verification */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <h2 className="text-lg font-semibold text-[var(--foreground)] mb-4">Email Verification</h2>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-medium text-gray-700">
                                    {user?.isEmailVerified ? "Email Verified" : "Email Not Verified"}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">{user?.email}</p>
                            </div>
                            {!user?.isEmailVerified && (
                                <button
                                    onClick={handleResendVerificationEmail}
                                    disabled={isResendingEmail}
                                    className="px-4 py-2 rounded-lg font-medium text-[var(--primary)] border border-[var(--primary)] hover:bg-[var(--primary)] hover:text-white disabled:opacity-60 transition-colors"
                                >
                                    {isResendingEmail ? "Sending..." : "Resend Email"}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Phone Verification */}
                    {user?.phone && (
                        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                            <h2 className="text-lg font-semibold text-[var(--foreground)] mb-4">Phone Verification</h2>
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-gray-700">
                                        {user.isPhoneVerified ? "Phone Verified" : "Phone Not Verified"}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-1">{user.phone}</p>
                                </div>
                                {!user.isPhoneVerified && (
                                    <button
                                        disabled
                                        className="px-4 py-2 rounded-lg font-medium text-gray-400 border border-gray-300 cursor-not-allowed"
                                    >
                                        Verify Phone
                                    </button>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Connected Accounts */}
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                        <h2 className="text-lg font-semibold text-[var(--foreground)] mb-4">Connected Accounts</h2>
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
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
                                <span className="text-sm font-medium text-gray-700">Google</span>
                            </div>
                            <span className="text-xs text-green-600">Connected</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function SecurityPage() {
    return (
        <ProtectedRoute>
            <SecurityContent />
        </ProtectedRoute>
    );
}
