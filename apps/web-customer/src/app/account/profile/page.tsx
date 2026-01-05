/**
 * Customer Profile Settings Page
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/use-auth-store";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";

export default function ProfilePage() {
    const router = useRouter();
    const { user, isLoading, isAuthenticated, checkUser } = useAuthStore();

    // Form state
    const [fullName, setFullName] = React.useState("");
    const [email, setEmail] = React.useState("");
    const [phone, setPhone] = React.useState("");

    // Password change state
    const [currentPassword, setCurrentPassword] = React.useState("");
    const [newPassword, setNewPassword] = React.useState("");
    const [confirmPassword, setConfirmPassword] = React.useState("");

    // Loading states
    const [isSaving, setIsSaving] = React.useState(false);
    const [isChangingPassword, setIsChangingPassword] = React.useState(false);

    // Check auth on mount
    React.useEffect(() => {
        checkUser();
    }, [checkUser]);

    // Redirect to login if not authenticated
    React.useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            router.push("/login");
        }
    }, [isLoading, isAuthenticated, router]);

    // Populate form with user data
    React.useEffect(() => {
        if (user) {
            setFullName(user.fullName || "");
            setEmail(user.email || "");
            setPhone(user.phone || "");
        }
    }, [user]);

    // Save profile handler
    const handleSaveProfile = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setIsSaving(true);

            const supabase = createBrowserClient();

            const { error } = await supabase
                .from("users")
                .update({
                    full_name: fullName,
                    phone: phone || null,
                    updated_at: new Date().toISOString(),
                })
                .eq("id", user?.id);

            if (error) {
                toast.error(error.message || "Failed to update profile");
                return;
            }

            // Refresh user data
            await checkUser();
            toast.success("Profile updated successfully!");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsSaving(false);
        }
    };

    // Change password handler
    const handleChangePassword = async (e: React.FormEvent) => {
        e.preventDefault();

        if (newPassword !== confirmPassword) {
            toast.error("New passwords do not match");
            return;
        }

        if (newPassword.length < 8) {
            toast.error("Password must be at least 8 characters");
            return;
        }

        try {
            setIsChangingPassword(true);

            const supabase = createBrowserClient();

            // First verify current password by attempting to sign in
            const { error: signInError } = await supabase.auth.signInWithPassword({
                email: user?.email || "",
                password: currentPassword,
            });

            if (signInError) {
                toast.error("Current password is incorrect");
                return;
            }

            // Update password
            const { error: updateError } = await supabase.auth.updateUser({
                password: newPassword,
            });

            if (updateError) {
                toast.error(updateError.message || "Failed to update password");
                return;
            }

            toast.success("Password changed successfully!");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsChangingPassword(false);
        }
    };

    // Loading state
    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 py-12">
                <div className="container mx-auto px-6 max-w-2xl">
                    <div className="animate-pulse">
                        <div className="h-8 bg-gray-200 rounded w-48 mb-8" />
                        <div className="space-y-4">
                            <div className="h-12 bg-gray-200 rounded-xl" />
                            <div className="h-12 bg-gray-200 rounded-xl" />
                            <div className="h-12 bg-gray-200 rounded-xl" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!isAuthenticated || !user) {
        return null;
    }

    return (
        <div className="min-h-screen bg-gray-50 py-12">
            <div className="container mx-auto px-6 max-w-2xl">
                {/* Breadcrumb */}
                <div className="mb-8">
                    <Link href="/account" className="text-[var(--primary)] hover:underline text-sm">
                        ← Back to Account
                    </Link>
                </div>

                {/* Header */}
                <h1 className="text-3xl font-bold text-gray-900 mb-8">Profile Settings</h1>

                {/* Profile Form */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Personal Information</h2>

                    <form onSubmit={handleSaveProfile} className="space-y-4">
                        <div>
                            <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-1.5">
                                Full Name
                            </label>
                            <input
                                id="fullName"
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                disabled={isSaving}
                                placeholder="Enter your full name"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                            />
                        </div>

                        <div>
                            <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                                Email
                            </label>
                            <input
                                id="email"
                                type="email"
                                value={email}
                                disabled
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-500 cursor-not-allowed"
                            />
                            <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
                        </div>

                        <div>
                            <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1.5">
                                Phone Number
                            </label>
                            <input
                                id="phone"
                                type="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                disabled={isSaving}
                                placeholder="Enter your phone number"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={isSaving}
                            className="px-6 py-3 rounded-xl font-semibold text-white bg-[var(--primary)] hover:bg-[var(--primary)]/90 disabled:opacity-60 transition-all cursor-pointer"
                        >
                            {isSaving ? "Saving..." : "Save Changes"}
                        </button>
                    </form>
                </div>

                {/* Change Password */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Change Password</h2>

                    <form onSubmit={handleChangePassword} className="space-y-4">
                        <div>
                            <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700 mb-1.5">
                                Current Password
                            </label>
                            <input
                                id="currentPassword"
                                type="password"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                disabled={isChangingPassword}
                                placeholder="Enter current password"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                            />
                        </div>

                        <div>
                            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 mb-1.5">
                                New Password
                            </label>
                            <input
                                id="newPassword"
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                disabled={isChangingPassword}
                                placeholder="Enter new password (min 8 characters)"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                            />
                        </div>

                        <div>
                            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1.5">
                                Confirm New Password
                            </label>
                            <input
                                id="confirmPassword"
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                disabled={isChangingPassword}
                                placeholder="Confirm new password"
                                className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none transition-all focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={isChangingPassword || !currentPassword || !newPassword || !confirmPassword}
                            className="px-6 py-3 rounded-xl font-semibold text-white bg-[var(--primary)] hover:bg-[var(--primary)]/90 disabled:opacity-60 transition-all cursor-pointer"
                        >
                            {isChangingPassword ? "Changing..." : "Change Password"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
