/**
 * Banners Domain Hook
 * Business logic for managing vendor banners
 */

import { useState, useCallback } from "react";
import { toast } from "sonner";
import { BannersService } from "../service";
import type { VendorBanner, CreateBannerInput, UpdateBannerInput } from "../types";

interface UseBannersReturn {
    banners: VendorBanner[];
    currentBanner: VendorBanner | null;
    loading: boolean;
    error: string | null;
    fetchBanners: () => Promise<void>;
    getBanner: (id: string) => Promise<VendorBanner | null>;
    createBanner: (data: CreateBannerInput) => Promise<VendorBanner | null>;
    updateBanner: (id: string, updates: UpdateBannerInput) => Promise<VendorBanner | null>;
    deleteBanner: (id: string) => Promise<boolean>;
    toggleActive: (id: string, isActive: boolean) => Promise<boolean>;
    uploadBannerImage: (vendorId: string, file: File, bannerId?: string) => Promise<string | null>;
}

/**
 * Custom hook for banners management
 */
export function useBanners(): UseBannersReturn {
    const [banners, setBanners] = useState<VendorBanner[]>([]);
    const [currentBanner, setCurrentBanner] = useState<VendorBanner | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchBanners = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await BannersService.fetchBanners();
            setBanners(data);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to fetch banners";
            setError(message);
            toast.error(message);
        } finally {
            setLoading(false);
        }
    }, []);

    const getBanner = useCallback(async (id: string): Promise<VendorBanner | null> => {
        try {
            setLoading(true);
            const banner = await BannersService.getBanner(id);
            setCurrentBanner(banner);
            return banner;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to fetch banner";
            toast.error(message);
            return null;
        } finally {
            setLoading(false);
        }
    }, []);

    const createBanner = useCallback(async (data: CreateBannerInput): Promise<VendorBanner | null> => {
        try {
            const banner = await BannersService.createBanner(data);
            setBanners((prev) => [...prev, banner]);
            toast.success("Banner created successfully");
            return banner;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to create banner";
            toast.error(message);
            return null;
        }
    }, []);

    const updateBanner = useCallback(async (id: string, updates: UpdateBannerInput): Promise<VendorBanner | null> => {
        try {
            const banner = await BannersService.updateBanner(id, updates);
            setBanners((prev) => prev.map((b) => (b.id === id ? banner : b)));
            if (currentBanner?.id === id) {
                setCurrentBanner(banner);
            }
            toast.success("Banner updated successfully");
            return banner;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to update banner";
            toast.error(message);
            return null;
        }
    }, [currentBanner]);

    const deleteBanner = useCallback(async (id: string): Promise<boolean> => {
        try {
            await BannersService.deleteBanner(id);
            setBanners((prev) => prev.filter((b) => b.id !== id));
            if (currentBanner?.id === id) {
                setCurrentBanner(null);
            }
            toast.success("Banner deleted successfully");
            return true;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to delete banner";
            toast.error(message);
            return false;
        }
    }, [currentBanner]);

    const toggleActive = useCallback(async (id: string, isActive: boolean): Promise<boolean> => {
        try {
            const banner = await BannersService.toggleActive(id, isActive);
            setBanners((prev) => prev.map((b) => (b.id === id ? banner : b)));
            return true;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to toggle banner status";
            toast.error(message);
            return false;
        }
    }, []);

    const uploadBannerImage = useCallback(async (vendorId: string, file: File, bannerId?: string): Promise<string | null> => {
        try {
            const url = await BannersService.uploadBannerImage(vendorId, file, bannerId);
            return url;
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to upload banner image";
            toast.error(message);
            return null;
        }
    }, []);

    return {
        banners,
        currentBanner,
        loading,
        error,
        fetchBanners,
        getBanner,
        createBanner,
        updateBanner,
        deleteBanner,
        toggleActive,
        uploadBannerImage,
    };
}
