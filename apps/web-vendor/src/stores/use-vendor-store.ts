/**
 * Vendor Store - Zustand-based state management for vendor profile
 * Thin layer that delegates business logic to VendorService
 */

import { create } from "zustand";
import { toast } from "sonner";
import { StoreService } from "@/domain/store";
import type { VendorProfile, VendorUpdateInput } from "@/domain/store";

interface VendorState {
    vendor: VendorProfile | null;
    isLoading: boolean;
    isSaving: boolean;
    error: string | null;

    // Actions
    fetchVendorProfile: () => Promise<void>;
    updateVendorProfile: (data: VendorUpdateInput) => Promise<boolean>;
    uploadLogo: (file: File) => Promise<string | null>;
    uploadBanner: (file: File) => Promise<string | null>;
    uploadBannerVideo: (file: File) => Promise<string | null>;
}

export const useVendorStore = create<VendorState>((set, get) => ({
    vendor: null,
    isLoading: false,
    isSaving: false,
    error: null,

    fetchVendorProfile: async () => {
        set({ isLoading: true, error: null });
        try {
            const vendor = await StoreService.fetchVendorProfile();
            set({ vendor });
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
            const currentVendor = get().vendor;
            const updatedVendor = await StoreService.updateVendorProfile(currentVendor, updates);
            set({ vendor: updatedVendor });
            
            // Show success message if creating new vendor
            if (!currentVendor) {
                toast.success("Store created successfully!");
            } else {
                toast.success("Store updated successfully!");
            }
            
            return true;
        } catch (error: unknown) {
            console.error("Error updating vendor profile:", error);
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred";
            set({ error: errorMessage });
            toast.error(errorMessage);
            return false;
        } finally {
            set({ isSaving: false });
        }
    },

    uploadLogo: async (file) => {
        try {
            const vendorId = get().vendor?.id;
            if (!vendorId) {
                toast.error("Please save your store details first.");
                return null;
            }

            const publicUrl = await StoreService.uploadLogo(vendorId, file);
            await get().updateVendorProfile({ logo_url: publicUrl });
            return publicUrl;
        } catch (error: unknown) {
            console.error("Error uploading logo:", error);
            toast.error("Failed to upload logo");
            return null;
        }
    },

    uploadBanner: async (file) => {
        try {
            const vendorId = get().vendor?.id;
            if (!vendorId) {
                toast.error("Please save your store details first.");
                return null;
            }

            const publicUrl = await StoreService.uploadBanner(vendorId, file);
            await get().updateVendorProfile({ banner_url: publicUrl, banner_video_url: null });
            return publicUrl;
        } catch (error: unknown) {
            console.error("Error uploading banner:", error);
            toast.error("Failed to upload banner");
            return null;
        }
    },

    uploadBannerVideo: async (file) => {
        try {
            const vendorId = get().vendor?.id;
            if (!vendorId) {
                toast.error("Please save your store details first.");
                return null;
            }

            const publicUrl = await StoreService.uploadBannerVideo(vendorId, file);
            await get().updateVendorProfile({ banner_video_url: publicUrl, banner_url: null });
            return publicUrl;
        } catch (error: unknown) {
            console.error("Error uploading banner video:", error);
            toast.error("Failed to upload banner video");
            return null;
        }
    },
}));
