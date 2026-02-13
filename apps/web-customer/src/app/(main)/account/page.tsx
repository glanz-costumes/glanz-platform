/**
 * Customer Profile Page (Account Home)
 */

"use client";

import * as React from "react";
import { useAuth } from "@/hooks/use-auth";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";
import { Eye, EyeOff } from "lucide-react";

export default function ProfilePage() {
    const { user, isLoading } = useAuth();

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

    // Password visibility state
    const [showCurrentPassword, setShowCurrentPassword] = React.useState(false);
    const [showNewPassword, setShowNewPassword] = React.useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = React.useState(false);

    // Populate form with user data
    React.useEffect(() => {
        if (user) {
            setFullName(user.fullName || "");
            setEmail(user.email || "");
            setPhone(user.phone || "");
        }
    }, [user]);

    // Show loading if auth is still loading
    if (isLoading || !user) {
        return (
            <div className="rounded-xl sm:rounded-2xl shadow-sm border border-gray-100 p-4 sm:p-6">
                <div className="space-y-3 sm:space-y-4">
                    <div className="h-5 sm:h-6 bg-gray-200 rounded w-36 sm:w-48 animate-pulse" />
                    <div className="h-9 sm:h-10 bg-gray-200 rounded animate-pulse" />
                    <div className="h-9 sm:h-10 bg-gray-200 rounded animate-pulse" />
                    <div className="h-9 sm:h-10 bg-gray-200 rounded animate-pulse" />
                </div>
            </div>
        );
    }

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

            toast.success("Profile updated successfully!");
            // Reload page to refresh user data
            window.location.reload();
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

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* Profile Form */}
            <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-4 sm:p-6 lg:p-8">
                <h2 className="text-xl sm:text-2xl font-black font-playfair-custom text-gray-900 tracking-tight mb-4 sm:mb-6 border-b border-gray-100 pb-4">Personal Information</h2>

                <form onSubmit={handleSaveProfile} className="space-y-3 sm:space-y-4">
                    <div>
                        <label
                            htmlFor="fullName"
                            className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none"
                        >
                            Full Name
                        </label>
                        <input
                            id="fullName"
                            type="text"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            disabled={isSaving}
                            placeholder="Enter your full name"
                            className="w-full px-4 sm:px-5 py-3 sm:py-4 rounded-xl sm:rounded-2xl border border-gray-200 bg-white outline-none transition-all text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="email"
                            className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none"
                        >
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={email}
                            disabled
                            className="w-full px-4 sm:px-5 py-3 sm:py-4 rounded-xl sm:rounded-2xl border border-gray-200 bg-gray-50 text-gray-500 text-sm sm:text-base cursor-not-allowed font-medium"
                        />
                        <p className="text-[10px] sm:text-xs text-gray-400 mt-1.5 font-medium">Email cannot be changed</p>
                    </div>

                    <div>
                        <label
                            htmlFor="phone"
                            className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none"
                        >
                            Phone Number
                        </label>
                        <input
                            id="phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            disabled={isSaving}
                            placeholder="Enter your phone number"
                            className="w-full px-4 sm:px-5 py-3 sm:py-4 rounded-xl sm:rounded-2xl border border-gray-200 bg-white outline-none transition-all text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isSaving}
                        className="px-6 sm:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm uppercase tracking-widest text-white bg-primary hover:bg-primary/90 disabled:opacity-60 transition-all cursor-pointer shadow-lg shadow-primary/20"
                    >
                        {isSaving ? "Saving..." : "Save Changes"}
                    </button>
                </form>
            </div>

            {/* Change Password */}
            <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-4 sm:p-6 lg:p-8">
                <h2 className="text-xl sm:text-2xl font-black font-playfair-custom text-gray-900 tracking-tight mb-4 sm:mb-6 border-b border-gray-100 pb-4">Change Password</h2>

                <form onSubmit={handleChangePassword} className="space-y-3 sm:space-y-4">
                    <div>
                        <label
                            htmlFor="currentPassword"
                            className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none"
                        >
                            Current Password
                        </label>
                        <div className="relative">
                            <input
                                id="currentPassword"
                                type={showCurrentPassword ? "text" : "password"}
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                disabled={isChangingPassword}
                                placeholder="Enter current password"
                                className="w-full px-4 sm:px-5 py-3 sm:py-4 rounded-xl sm:rounded-2xl border border-gray-200 bg-white outline-none transition-all text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary pr-12"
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
                        <label
                            htmlFor="newPassword"
                            className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none"
                        >
                            New Password
                        </label>
                        <div className="relative">
                            <input
                                id="newPassword"
                                type={showNewPassword ? "text" : "password"}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                disabled={isChangingPassword}
                                placeholder="Enter new password (min 8 characters)"
                                className="w-full px-4 sm:px-5 py-3 sm:py-4 rounded-xl sm:rounded-2xl border border-gray-200 bg-white outline-none transition-all text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary pr-12"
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
                            htmlFor="confirmPassword"
                            className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none"
                        >
                            Confirm New Password
                        </label>
                        <div className="relative">
                            <input
                                id="confirmPassword"
                                type={showConfirmPassword ? "text" : "password"}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                disabled={isChangingPassword}
                                placeholder="Confirm new password"
                                className="w-full px-4 sm:px-5 py-3 sm:py-4 rounded-xl sm:rounded-2xl border border-gray-200 bg-white outline-none transition-all text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary pr-12"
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
                        disabled={isChangingPassword || !currentPassword || !newPassword || !confirmPassword}
                        className="px-6 sm:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm uppercase tracking-widest text-white bg-primary hover:bg-primary/90 disabled:opacity-60 transition-all cursor-pointer shadow-lg shadow-primary/20"
                    >
                        {isChangingPassword ? "Changing..." : "Change Password"}
                    </button>
                </form>
            </div>
        </div>
    );
}
