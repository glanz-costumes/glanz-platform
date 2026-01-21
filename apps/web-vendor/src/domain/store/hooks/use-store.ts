/**
 * Store Domain Hook
 * Business logic for managing vendor store profile
 */

import { useState, useCallback } from "react";
import { toast } from "sonner";
import { StoreService } from "../service";
import type { VendorProfile, VendorUpdateInput } from "../types";

interface UseStoreReturn {
    vendor: VendorProfile | null;
    loading: boolean;
    saving: boolean;
    error: string | null;
    fetchVendor: () => Promise<void>;
    updateVendor: (updates: VendorUpdateInput) => Promise<boolean>;
    uploadLogo: (file: File) => Promise<string | null>;
    uploadBanner: (file: File) => Promise<string | null>;
}

/**
 * Custom hook for store management
 */
export function useStore(): UseStoreReturn {
    const [vendor, setVendor] = useState<VendorProfile | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchVendor = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const profile = await StoreService.fetchVendorProfile();
            setVendor(profile);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to fetch store profile";
            setError(message);
            console.error("Error fetching vendor profile:", err);
        } finally {
            setLoading(false);
        }
    }, []);

    const updateVendor = useCallback(async (updates: VendorUpdateInput): Promise<boolean> => {
        try {
            setSaving(true);
            setError(null);
            const updated = await StoreService.updateVendorProfile(vendor, updates);
            setVendor(updated);
            
            if (!vendor) {
                toast.success("Store created successfully!");
            } else {
                toast.success("Store updated successfully!");
            }
            
            return true;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to update store";
            setError(message);
            toast.error(message);
            return false;
        } finally {
            setSaving(false);
        }
    }, [vendor]);

    const uploadLogo = useCallback(async (file: File): Promise<string | null> => {
        try {
            if (!vendor?.id) {
                toast.error("Please save your store details first.");
                return null;
            }
            const url = await StoreService.uploadLogo(vendor.id, file);
            await updateVendor({ logo_url: url });
            return url;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to upload logo";
            toast.error(message);
            return null;
        }
    }, [vendor, updateVendor]);

    const uploadBanner = useCallback(async (file: File): Promise<string | null> => {
        try {
            if (!vendor?.id) {
                toast.error("Please save your store details first.");
                return null;
            }
            const url = await StoreService.uploadBanner(vendor.id, file);
            await updateVendor({ banner_url: url });
            return url;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to upload banner";
            toast.error(message);
            return null;
        }
    }, [vendor, updateVendor]);

    return {
        vendor,
        loading,
        saving,
        error,
        fetchVendor,
        updateVendor,
        uploadLogo,
        uploadBanner,
    };
}
