/**
 * Settings Page
 * Manage notification preferences and privacy settings
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ProtectedRoute } from "@/components/protected-route";
import { createBrowserClient } from "@glanz/supabase-client";
import { secureStorage } from "@/lib/secure-storage";

function SettingsContent() {
    const router = useRouter();
    const [emailNotifications, setEmailNotifications] = React.useState(true);
    const [smsNotifications, setSmsNotifications] = React.useState(false);
    const [promotionalEmails, setPromotionalEmails] = React.useState(true);
    const [isSaving, setIsSaving] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [success, setSuccess] = React.useState(false);

    React.useEffect(() => {
        const fetchSettings = async () => {
            try {
                const response = await fetch("/api/account/settings");
                if (response.ok) {
                    const settings = await response.json();
                    setEmailNotifications(settings.email_notifications ?? true);
                    setSmsNotifications(settings.sms_notifications ?? false);
                    setPromotionalEmails(settings.promotional_emails ?? true);
                } else {
                    // Fallback to localStorage if API fails (optional)
                    const savedSettings = secureStorage.getItem("user_settings");
                    if (savedSettings) {
                        const settings = JSON.parse(savedSettings);
                        setEmailNotifications(settings.emailNotifications ?? true);
                        setSmsNotifications(settings.smsNotifications ?? false);
                        setPromotionalEmails(settings.promotionalEmails ?? true);
                    }
                }
            } catch (e) {
                console.error("Error loading settings:", e);
            }
        };

        fetchSettings();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(false);

        try {
            setIsSaving(true);

            const settings = {
                email_notifications: emailNotifications,
                sms_notifications: smsNotifications,
                promotional_emails: promotionalEmails,
            };

            const response = await fetch("/api/account/settings", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(settings),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to save settings");
            }

            // Also keep localStorage updated for offline/redundancy (optional)
            secureStorage.setItem("user_settings", JSON.stringify({
                emailNotifications,
                smsNotifications,
                promotionalEmails,
            }));

            setSuccess(true);
            setTimeout(() => setSuccess(false), 3000);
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
                        Settings
                    </h1>
                    <p className="text-gray-600 mt-2">Manage your account preferences</p>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">{error}</div>
                )}

                {success && (
                    <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 rounded-lg text-sm">
                        Settings saved successfully!
                    </div>
                )}

                <form
                    onSubmit={handleSubmit}
                    className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6"
                >
                    {/* Notification Preferences */}
                    <div>
                        <h2 className="text-lg font-semibold text-[var(--foreground)] mb-4">Notification Preferences</h2>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <label htmlFor="emailNotifications" className="text-sm font-medium text-gray-700">
                                        Email Notifications
                                    </label>
                                    <p className="text-xs text-gray-500">Receive notifications about orders and updates</p>
                                </div>
                                <input
                                    id="emailNotifications"
                                    type="checkbox"
                                    checked={emailNotifications}
                                    onChange={(e) => setEmailNotifications(e.target.checked)}
                                    disabled={isSaving}
                                    className="h-4 w-4 text-[var(--primary)] focus:ring-[var(--primary)] border-gray-300 rounded"
                                />
                            </div>

                            <div className="flex items-center justify-between">
                                <div>
                                    <label htmlFor="smsNotifications" className="text-sm font-medium text-gray-700">
                                        SMS Notifications
                                    </label>
                                    <p className="text-xs text-gray-500">Receive SMS updates about your orders</p>
                                </div>
                                <input
                                    id="smsNotifications"
                                    type="checkbox"
                                    checked={smsNotifications}
                                    onChange={(e) => setSmsNotifications(e.target.checked)}
                                    disabled={isSaving}
                                    className="h-4 w-4 text-[var(--primary)] focus:ring-[var(--primary)] border-gray-300 rounded"
                                />
                            </div>

                            <div className="flex items-center justify-between">
                                <div>
                                    <label htmlFor="promotionalEmails" className="text-sm font-medium text-gray-700">
                                        Promotional Emails
                                    </label>
                                    <p className="text-xs text-gray-500">Receive emails about new products and offers</p>
                                </div>
                                <input
                                    id="promotionalEmails"
                                    type="checkbox"
                                    checked={promotionalEmails}
                                    onChange={(e) => setPromotionalEmails(e.target.checked)}
                                    disabled={isSaving}
                                    className="h-4 w-4 text-[var(--primary)] focus:ring-[var(--primary)] border-gray-300 rounded"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-4 pt-4 border-t border-gray-200">
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="px-6 py-2.5 rounded-lg font-medium text-white bg-[var(--primary)] hover:bg-[#0320a0] disabled:opacity-60 transition-colors"
                        >
                            {isSaving ? "Saving..." : "Save Settings"}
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

export default function SettingsPage() {
    return (
        <ProtectedRoute>
            <SettingsContent />
        </ProtectedRoute>
    );
}
