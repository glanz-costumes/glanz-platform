/**
 * Vendor ID Store - Caches vendor ID to avoid repeated database queries
 * This significantly improves performance by eliminating vendor ID lookups on every page navigation
 */

import { create } from "zustand";
import { createBrowserClient } from "@glanz/supabase-client";

interface VendorIdState {
    vendorId: string | null;
    loading: boolean;
    error: string | null;
    fetchVendorId: () => Promise<string | null>;
    clearVendorId: () => void;
}

export const useVendorIdStore = create<VendorIdState>((set, get) => ({
    vendorId: null,
    loading: false,
    error: null,

    fetchVendorId: async () => {
        // Return cached value if exists (avoids unnecessary queries)
        const cached = get().vendorId;
        if (cached) {
            return cached;
        }

        // Return null if already loading (prevents duplicate requests)
        if (get().loading) {
            return null;
        }

        set({ loading: true, error: null });

        try {
            const supabase = createBrowserClient();
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) {
                set({ loading: false, vendorId: null });
                return null;
            }

            // Parallel queries for vendor_members and vendors (faster than sequential)
            const [membershipRes, vendorRes] = await Promise.all([
                supabase.from("vendor_members").select("vendor_id").eq("user_id", user.id).maybeSingle(),
                supabase.from("vendors").select("id").eq("user_id", user.id).maybeSingle(),
            ]);

            const vendorId = membershipRes.data?.vendor_id || vendorRes.data?.id || null;

            if (vendorId) {
                set({ vendorId, loading: false, error: null });
            } else {
                set({ vendorId: null, loading: false, error: "Vendor not found" });
            }

            return vendorId;
        } catch (error) {
            const message = error instanceof Error ? error.message : "Failed to fetch vendor ID";
            console.error("Failed to fetch vendor ID:", error);
            set({ loading: false, error: message, vendorId: null });
            return null;
        }
    },

    clearVendorId: () => set({ vendorId: null, error: null }),
}));
