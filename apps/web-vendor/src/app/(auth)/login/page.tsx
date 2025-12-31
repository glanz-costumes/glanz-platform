/**
 * Vendor Login Page
 */

"use client";

import * as React from "react";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "@/stores/use-toast-store";

export default function LoginPage() {
    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [isLoading, setIsLoading] = React.useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setIsLoading(true);

            const supabase = createBrowserClient();

            // Sign in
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

            // Check user role from users table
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

            // Success - redirect to dashboard
            toast.success("Login successful!");
            window.location.href = "/dashboard";
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsLoading(false);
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
                <form onSubmit={handleSubmit} className="space-y-5">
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
                            style={
                                {
                                    borderColor: "var(--admin-border)",
                                    "--tw-ring-color": "var(--admin-primary-light)",
                                } as React.CSSProperties
                            }
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="password"
                            className="block text-sm font-medium mb-1.5"
                            style={{ color: "var(--admin-text)" }}
                        >
                            Password
                        </label>
                        <input
                            id="password"
                            type="password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={isLoading}
                            placeholder="Enter your password"
                            className="w-full px-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                            style={
                                {
                                    borderColor: "var(--admin-border)",
                                    "--tw-ring-color": "var(--admin-primary-light)",
                                } as React.CSSProperties
                            }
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
            </div>
        </div>
    );
}
