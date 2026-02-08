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

            // Get user role from database
            const { data: userData, error: userError } = await supabase
                .from("users")
                .select("id, role, email, full_name")
                .eq("id", authUser.id)
                .single();

            if (userError || !userData) {
                set({ user: null, isVendor: false, isLoading: false });
                return;
            }

            if (userData.role !== "vendor") {
                set({ user: null, isVendor: false, isLoading: false });
                return;
            }

            // Require a vendor record (row in vendors for this user_id)
            const { data: vendorRow, error: vendorError } = await supabase
                .from("vendors")
                .select("id")
                .eq("user_id", authUser.id)
                .maybeSingle();

            if (vendorError || !vendorRow) {
                set({
                    user: {
                        id: userData.id,
                        email: userData.email,
                        role: userData.role,
                        fullName: userData.full_name || "",
                    },
                    isVendor: false,
                    isLoading: false,
                });
                return;
            }

            set({
                user: {
                    id: userData.id,
                    email: userData.email,
                    role: userData.role,
                    fullName: userData.full_name || "",
                },
                isVendor: true,
                isLoading: false,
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
