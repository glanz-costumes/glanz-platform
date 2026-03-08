/**
 * Profile Page
 * Edit customer profile information
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/components/protected-route";
import { createBrowserClient } from "@glanz/supabase-client";

function ProfileContent() {
    const router = useRouter();
    const { user, signOut } = useAuth();
    const [fullName, setFullName] = React.useState("");
    const [phone, setPhone] = React.useState("");
    const [avatarFile, setAvatarFile] = React.useState<File | null>(null);
    const [avatarPreview, setAvatarPreview] = React.useState<string | null>(null);
    const [isSaving, setIsSaving] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [success, setSuccess] = React.useState(false);

    React.useEffect(() => {
        if (user) {
            setFullName(user.fullName || "");
            setPhone(user.phone || "");
            setAvatarPreview(user.avatarUrl || null);
        }
    }, [user]);

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setAvatarFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setAvatarPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(false);

        if (!fullName.trim()) {
            setError("Full name is required");
            return;
        }

        try {
            setIsSaving(true);
            const supabase = createBrowserClient();

            let avatarUrl = user?.avatarUrl || null;

            // Upload avatar if selected
            if (avatarFile) {
                const fileExt = avatarFile.name.split(".").pop();
                const fileName = `${user?.id}-${Date.now()}.${fileExt}`;
                const filePath = `avatars/${fileName}`;

                const { error: uploadError } = await supabase.storage.from("public").upload(filePath, avatarFile, {
                    upsert: true,
                });

                if (uploadError) {
                    setError("Failed to upload avatar");
                    return;
                }

                const {
                    data: { publicUrl },
                } = supabase.storage.from("public").getPublicUrl(filePath);
                avatarUrl = publicUrl;
            }

            // Update user profile
            const { error: updateError } = await supabase
                .from("users")
                .update({
                    full_name: fullName.trim(),
                    phone: phone.trim() || null,
                    avatar_url: avatarUrl,
                })
                .eq("id", user?.id);

            if (updateError) {
                setError(updateError.message || "Failed to update profile");
                return;
            }

            setSuccess(true);
            setTimeout(() => {
                router.refresh();
                window.location.reload();
            }, 1000);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            setError(message);
        } finally {
            setIsSaving(false);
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
                        Profile
                    </h1>
                    <p className="text-gray-600 mt-2">Manage your personal information</p>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>
                )}

                {success && (
                    <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
                        Profile updated successfully!
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6"
                >
                    {/* Avatar Upload */}
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Profile Picture</label>
                        <div className="flex items-center gap-4">
                            <div className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                                {avatarPreview ? (
                                    <img src={avatarPreview} alt="Avatar" className="w-full h-full object-cover" />
                                ) : (
                                    <svg className="w-10 h-10 text-gray-400" fill="currentColor" viewBox="0 0 20 20">
                                        <path
                                            fillRule="evenodd"
                                            d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                )}
                            </div>
                            <div>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleAvatarChange}
                                    disabled={isSaving}
                                    className="block text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[var(--primary)] file:text-white hover:file:bg-[#0320a0] disabled:opacity-50"
                                />
                                <p className="text-xs text-gray-500 mt-1">JPG, PNG or GIF. Max size 2MB</p>
                            </div>
                        </div>
                    </div>

                    {/* Full Name */}
                    <div>
                        <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-1">
                            Full Name *
                        </label>
                        <input
                            id="fullName"
                            type="text"
                            required
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            disabled={isSaving}
                            placeholder="Enter your full name"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-background focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                        />
                    </div>

                    {/* Email (Read-only) */}
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                            Email
                        </label>
                        <input
                            id="email"
                            type="email"
                            value={user?.email || ""}
                            disabled
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-gray-50 text-gray-500 cursor-not-allowed"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            {user?.isEmailVerified ? (
                                <span className="text-green-600">✓ Email verified</span>
                            ) : (
                                <span className="text-yellow-600">⚠ Email not verified</span>
                            )}
                        </p>
                    </div>

                    {/* Phone */}
                    <div>
                        <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                            Phone Number
                        </label>
                        <input
                            id="phone"
                            type="tel"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            disabled={isSaving}
                            placeholder="Enter your phone number"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-background focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                        />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-4 pt-4">
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="px-6 py-2.5 rounded-lg font-medium text-white bg-[var(--primary)] hover:bg-[#0320a0] disabled:opacity-60 transition-colors"
                        >
                            {isSaving ? "Saving..." : "Save Changes"}
                        </button>
                        <button
                            type="button"
                            onClick={() => router.back()}
                            disabled={isSaving}
                            className="px-6 py-2.5 rounded-lg font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-60 transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function ProfilePage() {
    return (
        <ProtectedRoute>
            <ProfileContent />
        </ProtectedRoute>
    );
}
