/**
 * Vendor Auth Store - Zustand-based authentication state management
 */

import { create } from "zustand";
import { createBrowserClient } from "@glanz/supabase-client";

interface VendorUser {
    id: string;
    email: string;
    role: string;
    fullName: string;
}

interface AuthState {
    user: VendorUser | null;
    isLoading: boolean;
    isVendor: boolean;
    error: string | null;

    // Actions
    checkUser: () => Promise<void>;
    signOut: () => Promise<void>;
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
    user: null,
    isLoading: true,
    isVendor: false,
    error: null,

    checkUser: async () => {
        try {
            set({ isLoading: true, error: null });

            const supabase = createBrowserClient();
            const {
                data: { user: authUser },
            } = await supabase.auth.getUser();

            if (!authUser) {
                set({ user: null, isVendor: false, isLoading: false });
                return;
            }

            // Get user profile from database
            const { data: userData, error: userError } = await supabase
                .from("users")
                .select("id, role, email, full_name")
                .eq("id", authUser.id)
                .single();

            // Check vendor access from either direct owner record (vendors.user_id)
            // or team membership record (vendor_members.user_id)
            const [vendorRes, membershipRes] = await Promise.all([
                supabase.from("vendors").select("id").eq("user_id", authUser.id).maybeSingle(),
                supabase.from("vendor_members").select("vendor_id").eq("user_id", authUser.id).maybeSingle(),
            ]);

            const hasOwnerAccess = Boolean(vendorRes.data);
            const hasMemberAccess = Boolean(membershipRes.data);
            const hasVendorAccess = hasOwnerAccess || hasMemberAccess;

            const resolvedUser = {
                id: userData?.id || authUser.id,
                email: userData?.email || authUser.email || "",
                role: userData?.role || "vendor",
                fullName: userData?.full_name || (authUser.user_metadata?.full_name as string) || "",
            };

            set({
                user: resolvedUser,
                isVendor: hasVendorAccess,
                isLoading: false,
                error: userError ? "User profile incomplete; using auth profile" : null,
            });
        } catch (error) {
            console.error("Auth check error:", error);
            set({ user: null, isVendor: false, isLoading: false, error: "Failed to check authentication" });
        }
    },

    signOut: async () => {
        try {
            const supabase = createBrowserClient();
            await supabase.auth.signOut();
            set({ user: null, isVendor: false });
            window.location.href = "/login";
        } catch (error) {
            console.error("Sign out error:", error);
        }
    },

    setLoading: (loading: boolean) => set({ isLoading: loading }),
    setError: (error: string | null) => set({ error }),
}));
