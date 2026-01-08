/**
 * Vendor Store - Zustand-based state management for vendor profile
 * Uses API routes for all data operations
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
    clearError: () => void;
}

/**
 * Get auth token for API requests
 */
async function getAuthToken(): Promise<string | null> {
    const supabase = createBrowserClient();
    const {
        data: { session },
    } = await supabase.auth.getSession();
    return session?.access_token || null;
}

export const useVendorStore = create<VendorState>((set, get) => ({
    vendor: null,
    isLoading: false,
    isSaving: false,
    error: null,

    fetchVendorProfile: async () => {
        set({ isLoading: true, error: null });
        try {
            const token = await getAuthToken();
            if (!token) {
                throw new Error("Not authenticated");
            }

            const response = await fetch("/api/store", {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to fetch store profile");
            }

            const data = await response.json();
            set({ vendor: data.vendor as VendorProfile });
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
            const token = await getAuthToken();
            if (!token) {
                throw new Error("Not authenticated");
            }

            const response = await fetch("/api/store", {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(updates),
            });

            if (!response.ok) {
                const errorData = await response.json();
                if (errorData.details && Array.isArray(errorData.details)) {
                    // Show validation errors
                    errorData.details.forEach((err: string) => toast.error(err));
                    throw new Error(errorData.error || "Validation failed");
                }
                throw new Error(errorData.error || "Failed to update store profile");
            }

            const data = await response.json();
            set({ vendor: data.vendor as VendorProfile });
            return true;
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
            const token = await getAuthToken();
            if (!token) {
                toast.error("Please log in to upload images.");
                return null;
            }

            if (!get().vendor) {
                toast.error("Please save your store details first.");
                return null;
            }

            const formData = new FormData();
            formData.append("file", file);
            formData.append("type", "logo");

            const response = await fetch("/api/store/upload", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to upload logo");
            }

            const data = await response.json();

            // Update local state with new URL
            const currentVendor = get().vendor;
            if (currentVendor) {
                set({ vendor: { ...currentVendor, logo_url: data.url } });
            }

            return data.url;
        } catch (error: unknown) {
            console.error("Error uploading logo:", error);
            toast.error(error instanceof Error ? error.message : "Failed to upload logo");
            return null;
        }
    },

    uploadBanner: async (file) => {
        try {
            const token = await getAuthToken();
            if (!token) {
                toast.error("Please log in to upload images.");
                return null;
            }

            if (!get().vendor) {
                toast.error("Please save your store details first.");
                return null;
            }

            const formData = new FormData();
            formData.append("file", file);
            formData.append("type", "banner");

            const response = await fetch("/api/store/upload", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
                body: formData,
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to upload banner");
            }

            const data = await response.json();

            // Update local state with new URL
            const currentVendor = get().vendor;
            if (currentVendor) {
                set({ vendor: { ...currentVendor, banner_url: data.url } });
            }

            return data.url;
        } catch (error: unknown) {
            console.error("Error uploading banner:", error);
            toast.error(error instanceof Error ? error.message : "Failed to upload banner");
            return null;
        }
    },

    clearError: () => {
        set({ error: null });
    },
}));
