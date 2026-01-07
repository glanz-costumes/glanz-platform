/**
 * Vendor Store - Zustand-based state management for vendor profile
 */

import { create } from "zustand";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";

interface VendorProfile {
    id: string;
    store_name: string;
    store_slug: string;
    description: string | null;
    logo_url: string | null;
    banner_url: string | null;
    business_name: string | null;
    gst_number: string | null;
    pan_number: string | null;
    email: string | null;
    phone: string | null;
    alternate_phone: string | null;
    address_line1: string | null;
    address_line2: string | null;
    city: string | null;
    state: string | null;
    pincode: string | null;
    country: string | null;
    bank_account_number: string | null;
    bank_ifsc_code: string | null;
    bank_account_holder_name: string | null;
    bank_name: string | null;
    bank_upi: string | null;
    status?: string;
}

interface VendorState {
    vendor: VendorProfile | null;
    isLoading: boolean;
    isSaving: boolean;
    error: string | null;

    // Actions
    fetchVendorProfile: () => Promise<void>;
    updateVendorProfile: (data: Partial<VendorProfile>) => Promise<boolean>;
    uploadLogo: (file: File) => Promise<string | null>;
    uploadBanner: (file: File) => Promise<string | null>;
}

export const useVendorStore = create<VendorState>((set, get) => ({
    vendor: null,
    isLoading: false,
    isSaving: false,
    error: null,

    fetchVendorProfile: async () => {
        set({ isLoading: true, error: null });
        try {
            const supabase = createBrowserClient();

            // Get current user again to be safe
            const {
                data: { user },
            } = await supabase.auth.getUser();
            if (!user) throw new Error("Not authenticated");

            // 1. Try to find if user is owner
            const { data: ownerData, error: ownerError } = await supabase
                .from("vendors")
                .select("*")
                .eq("user_id", user.id)
                .single();

            if (ownerData) {
                set({ vendor: ownerData as VendorProfile });
                return;
            }

            // 2. If not owner, check if user is a member
            if (ownerError && ownerError.code === "PGRST116") {
                const { data: memberData, error: memberError } = await supabase
                    .from("vendor_members")
                    .select("vendor_id")
                    .eq("user_id", user.id)
                    .single();

                if (memberData) {
                    // Fetch vendor details for the member
                    const { data: vendorData, error: vendorError } = await supabase
                        .from("vendors")
                        .select("*")
                        .eq("id", memberData.vendor_id)
                        .single();

                    if (vendorData) {
                        set({ vendor: vendorData as VendorProfile });
                        return;
                    }
                }
            }

            // 3. No vendor found (neither owner nor member)
            // This is a valid state for a new user who hasn't created a store yet
            set({ vendor: null });
        } catch (error: unknown) {
            console.error("Error fetching vendor profile:", error);
            set({ error: error instanceof Error ? error.message : "An unknown error occurred" });
        } finally {
            set({ isLoading: false });
        }
    },

    updateVendorProfile: async (updates) => {
        set({ isSaving: true, error: null });
        try {
            const supabase = createBrowserClient();
            const currentVendor = get().vendor;

            // Update Existing Vendor
            if (currentVendor) {
                const { data, error } = await supabase
                    .from("vendors")
                    .update(updates)
                    .eq("id", currentVendor.id)
                    .select()
                    .single();

                if (error) throw error;
                if (!data) throw new Error("Update failed: No data returned. Check RLS policies.");

                set({ vendor: data as VendorProfile });
                return true;
            }

            // Create New Vendor Profile
            else {
                const {
                    data: { user },
                } = await supabase.auth.getUser();
                if (!user) throw new Error("Not authenticated");

                if (!updates.store_name) throw new Error("Store name is required to create a profile");

                // Auto-generate slug from store name
                const slug = updates.store_name
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/(^-|-$)/g, "");

                const newVendorData = {
                    ...updates,
                    user_id: user.id,
                    store_slug: slug,
                    status: "pending", // Default status
                };

                // 1. Create Vendor Record
                const { data, error } = await supabase.from("vendors").insert(newVendorData).select().single();

                if (error) throw error;
                if (!data) throw new Error("Creation failed: No data returned.");

                // 2. Update User Role to 'vendor'
                // This ensures the user is recognized as a vendor throughout the app
                const { error: roleError } = await supabase.from("users").update({ role: "vendor" }).eq("id", user.id);

                if (roleError) {
                    console.error("Failed to update user role:", roleError);
                    toast.warning("Store created, but role update failed. You may need to refresh.");
                }

                set({ vendor: data as VendorProfile });
                return true;
            }
        } catch (error: unknown) {
            console.error("Error updating vendor profile:", error);
            set({ error: error instanceof Error ? error.message : "An unknown error occurred" });
            return false;
        } finally {
            set({ isSaving: false });
        }
    },

    uploadLogo: async (file) => {
        try {
            const supabase = createBrowserClient();
            const vendorId = get().vendor?.id;

            if (!vendorId) {
                toast.error("Please save your store details first.");
                return null;
            }

            const fileExt = file.name.split(".").pop();
            const fileName = `${vendorId}/logo.${fileExt}`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage.from("vendors").upload(filePath, file, { upsert: true });

            if (uploadError) throw uploadError;

            const {
                data: { publicUrl },
            } = supabase.storage.from("vendors").getPublicUrl(filePath);

            // Update vendor record with new URL
            await get().updateVendorProfile({ logo_url: publicUrl });

            return publicUrl;
        } catch (error: unknown) {
            console.error("Error uploading logo:", error);
            return null;
        }
    },

    uploadBanner: async (file) => {
        try {
            const supabase = createBrowserClient();
            const vendorId = get().vendor?.id;

            if (!vendorId) {
                toast.error("Please save your store details first.");
                return null;
            }

            const fileExt = file.name.split(".").pop();
            const fileName = `${vendorId}/banner.${fileExt}`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage.from("vendors").upload(filePath, file, { upsert: true });

            if (uploadError) throw uploadError;

            const {
                data: { publicUrl },
            } = supabase.storage.from("vendors").getPublicUrl(filePath);

            // Update vendor record with new URL
            await get().updateVendorProfile({ banner_url: publicUrl });

            return publicUrl;
        } catch (error: unknown) {
            console.error("Error uploading banner:", error);
            return null;
        }
    },
}));
