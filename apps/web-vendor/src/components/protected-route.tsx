/**
 * Protected Route Component
 * Wraps dashboard pages to ensure only vendors can access
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { useAuth } from "@/lib/auth-provider";
import { Loader2 } from "lucide-react";

interface ProtectedRouteProps {
    children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
    const router = useRouter();
    const { isLoading: authLoading, isVendor } = useAuth();
    const { vendorId, loading: vendorIdLoading, fetchVendorId } = useVendorIdStore();

    React.useEffect(() => {
        if (!authLoading && !isVendor) {
            router.replace("/login");
        } else if (isVendor && !vendorId && !vendorIdLoading) {
            // Proactively initialize vendor ID for all internal pages
            fetchVendorId();
        }
    }, [authLoading, isVendor, router, fetchVendorId, vendorId, vendorIdLoading]);

    // Show loading if auth is loading OR if we are a vendor but haven't resolved the ID yet
    const showLoading = authLoading || (isVendor && !vendorId && vendorIdLoading);

    if (showLoading) {
        return (
            <div className="flex min-h-[400px] items-center justify-center p-8">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground animate-pulse">Checking access...</p>
                </div>
            </div>
        );
    }

    if (!isVendor) {
        return null;
    }

    return <>{children}</>;
}
