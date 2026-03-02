/**
 * Protected Route Component
 * Wraps dashboard pages to ensure only vendors can access
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-provider";
import { Loader2 } from "lucide-react";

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
