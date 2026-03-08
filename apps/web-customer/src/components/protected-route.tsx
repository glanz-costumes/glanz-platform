/**
 * Protected Route Component
 * Wraps pages that require customer authentication
 */

"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";

interface ProtectedRouteProps {
    children: React.ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
    const router = useRouter();
    const pathname = usePathname();
    const { isLoading, isCustomer, isInitialized } = useAuth();

    React.useEffect(() => {
        // Only redirect after initialization is complete
        if (isInitialized && !isLoading && !isCustomer) {
            const redirectUrl = encodeURIComponent(pathname);
            router.push(`/login?redirect=${redirectUrl}`);
        }
    }, [isLoading, isCustomer, isInitialized, router, pathname]);

    // Show loading state while checking auth
    if (isLoading || !isInitialized) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-(--background)">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-full animate-pulse"></div>
                    <div className="h-4 w-24 bg-gray-100 rounded animate-pulse"></div>
                </div>
            </div>
        );
    }

    // Don't render children if not authenticated (redirect is happening)
    if (!isCustomer) {
        return null;
    }

    return <>{children}</>;
}
