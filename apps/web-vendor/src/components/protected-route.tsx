/**
 * Protected Route Component
 * Wraps dashboard pages to ensure only vendors can access
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-provider";

interface ProtectedRouteProps {
    children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
    const router = useRouter();
    const { isLoading, isVendor } = useAuth();

    React.useEffect(() => {
        if (!isLoading && !isVendor) {
            router.replace("/login");
        }
    }, [isLoading, isVendor, router]);

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--admin-bg)" }}>
                <div className="text-center">
                    <div
                        className="w-12 h-12 border-4 rounded-full animate-spin mx-auto"
                        style={{
                            borderColor: "var(--admin-border)",
                            borderTopColor: "var(--admin-primary)",
                        }}
                    />
                    <p className="mt-4 text-sm" style={{ color: "var(--admin-text-muted)" }}>
                        Loading...
                    </p>
                </div>
            </div>
        );
    }

    if (!isVendor) {
        return null;
    }

    return <>{children}</>;
}
