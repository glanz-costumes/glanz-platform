/**
 * Customer Auth Store - Zustand-based authentication state management
 */

import { create } from "zustand";
import { createBrowserClient } from "@glanz/supabase-client";

interface CustomerUser {
    id: string;
    email: string;
    role: string;
    fullName: string;
    phone?: string;
}

interface AuthState {
    user: CustomerUser | null;
    isLoading: boolean;
    isAuthenticated: boolean;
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
    isAuthenticated: false,
    error: null,

    checkUser: async () => {
        try {
            set({ isLoading: true, error: null });

            const supabase = createBrowserClient();
            const {
                data: { user: authUser },
            } = await supabase.auth.getUser();

            if (!authUser) {
                set({ user: null, isAuthenticated: false, isLoading: false });
                return;
            }

            // Get user data from database
            const { data: userData, error: userError } = await supabase
                .from("users")
                .select("id, role, email, full_name, phone")
                .eq("id", authUser.id)
                .single();

            if (userError || !userData) {
                set({ user: null, isAuthenticated: false, isLoading: false });
                return;
            }

            set({
                user: {
                    id: userData.id,
                    email: userData.email,
                    role: userData.role,
                    fullName: userData.full_name || "",
                    phone: userData.phone || undefined,
                },
                isAuthenticated: true,
                isLoading: false,
            });
        } catch (error) {
            console.error("Auth check error:", error);
            set({ user: null, isAuthenticated: false, isLoading: false, error: "Failed to check authentication" });
        }
    },

    signOut: async () => {
        try {
            const supabase = createBrowserClient();
            await supabase.auth.signOut();
            set({ user: null, isAuthenticated: false });
            window.location.href = "/";
        } catch (error) {
            console.error("Sign out error:", error);
        }
    },

    setLoading: (loading: boolean) => set({ isLoading: loading }),
    setError: (error: string | null) => set({ error }),
}));
