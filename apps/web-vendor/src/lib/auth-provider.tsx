/**
 * Auth Provider - Client-side authentication state management for vendors
 */

"use client";

import * as React from "react";
import { useAuthStore } from "@/stores/use-auth-store";

interface AuthProviderProps {
    children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
    const checkUser = useAuthStore((state) => state.checkUser);

    React.useEffect(() => {
        checkUser();
    }, [checkUser]);

    return <>{children}</>;
}

// Hook to use auth state
export function useAuth() {
    const { user, isLoading, isVendor, signOut, error } = useAuthStore();
    return { user, isLoading, isVendor, signOut, error };
}
