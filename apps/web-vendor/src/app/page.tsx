/**
 * Root page - redirects to login or dashboard based on auth status
 */

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@glanz/supabase-client";

export default function RootPage() {
    const router = useRouter();

    useEffect(() => {
        const checkAuth = async () => {
            const supabase = createBrowserClient();

            // Check if user has a valid session
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) {
                router.replace("/login");
                return;
            }

            // Check if user is a vendor
            const { data: userData } = await supabase.from("users").select("role").eq("id", user.id).single();

            if (userData?.role === "vendor") {
                router.replace("/dashboard");
            } else {
                router.replace("/login");
            }
        };

        checkAuth();
    }, [router]);

    // Show loading while checking
    return (
        <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--admin-bg)" }}>
            <div className="text-center">
                <div
                    className="w-12 h-12 border-4 rounded-full animate-spin mx-auto"
                    style={{
                        borderTopColor: "var(--admin-primary)",
                        borderRightColor: "var(--admin-border)",
                        borderBottomColor: "var(--admin-border)",
                        borderLeftColor: "var(--admin-border)",
                    }}
                />
                <p className="mt-4 text-sm" style={{ color: "var(--admin-text-muted)" }}>
                    Loading...
                </p>
            </div>
        </div>
    );
}
