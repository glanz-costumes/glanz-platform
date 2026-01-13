/**
 * Banners Module - Business Logic Service
 * Handles all banner-related business operations
 */

import { createBrowserClient } from "@glanz/supabase-client";
import type { VendorBanner, CreateBannerInput, UpdateBannerInput } from "./types";

/**
 * Banners Service
 */
export class BannersService {
    /**
     * Get vendor ID from current user
     */
    private static async getVendorId(): Promise<string> {
        const supabase = createBrowserClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            throw new Error("User not authenticated");
        }

        // Get vendor_id from vendor_members or vendors table
        const { data: membership } = await supabase
            .from("vendor_members")
            .select("vendor_id")
            .eq("user_id", user.id)
            .maybeSingle();

        let vendorId = membership?.vendor_id;

        if (!vendorId) {
            // Fallback: check if user is vendor owner
            const { data: vendor } = await supabase
                .from("vendors")
                .select("id")
                .eq("user_id", user.id)
                .maybeSingle();
            vendorId = vendor?.id;
        }

        if (!vendorId) {
            throw new Error("Vendor account not found. Please ensure you are associated with a vendor account.");
        }

        return vendorId;
    }

    /**
     * Fetch all banners for vendor
     */
    static async fetchBanners(): Promise<VendorBanner[]> {
        const supabase = createBrowserClient();
        const { data, error } = await supabase
            .from("vendor_banners")
            .select("*")
            .order("position", { ascending: true });

        if (error) throw error;
        return data || [];
    }

    /**
     * Get single banner by ID
     */
    static async getBanner(id: string): Promise<VendorBanner | null> {
        const supabase = createBrowserClient();
        const { data, error } = await supabase
            .from("vendor_banners")
            .select("*")
            .eq("id", id)
            .single();

        if (error) {
            if (error.code === "PGRST116") return null;
            throw error;
        }

        return data;
    }

    /**
     * Create new banner
     */
    static async createBanner(data: CreateBannerInput): Promise<VendorBanner> {
        const supabase = createBrowserClient();
        const vendorId = await this.getVendorId();

        const bannerData = {
            vendor_id: vendorId,
            title: data.title.trim(),
            subtitle: data.subtitle?.trim() || null,
            image_url: data.image_url,
            link_type: data.link_type,
            category_id: data.link_type === "category" && data.category_id ? data.category_id : null,
            product_id: data.link_type === "product" && data.product_id ? data.product_id : null,
            product_ids: data.link_type === "product" && data.product_ids ? data.product_ids : null,
            button_text: data.button_text?.trim() || "Shop Now",
            position: data.position || 0,
            is_active: data.is_active ?? true,
            starts_at: data.starts_at || null,
            ends_at: data.ends_at || null,
        };

        const { data: banner, error } = await supabase
            .from("vendor_banners")
            .insert(bannerData)
            .select()
            .single();

        if (error) throw error;
        return banner;
    }

    /**
     * Update banner
     */
    static async updateBanner(id: string, updates: UpdateBannerInput): Promise<VendorBanner> {
        const supabase = createBrowserClient();

        const updateData: Record<string, unknown> = {};
        if (updates.title !== undefined) updateData.title = updates.title.trim();
        if (updates.subtitle !== undefined) updateData.subtitle = updates.subtitle?.trim() || null;
        if (updates.image_url !== undefined) updateData.image_url = updates.image_url;
        if (updates.link_type !== undefined) updateData.link_type = updates.link_type;
        if (updates.category_id !== undefined) {
            updateData.category_id = updates.link_type === "category" && updates.category_id ? updates.category_id : null;
        }
        if (updates.product_id !== undefined) {
            updateData.product_id = updates.link_type === "product" && updates.product_id ? updates.product_id : null;
        }
        if (updates.product_ids !== undefined) {
            updateData.product_ids = updates.link_type === "product" && updates.product_ids ? updates.product_ids : null;
        }
        if (updates.button_text !== undefined) updateData.button_text = updates.button_text.trim();
        if (updates.position !== undefined) updateData.position = updates.position;
        if (updates.is_active !== undefined) updateData.is_active = updates.is_active;
        if (updates.starts_at !== undefined) updateData.starts_at = updates.starts_at || null;
        if (updates.ends_at !== undefined) updateData.ends_at = updates.ends_at || null;

        const { data: banner, error } = await supabase
            .from("vendor_banners")
            .update(updateData)
            .eq("id", id)
            .select()
            .single();

        if (error) throw error;
        return banner;
    }

    /**
     * Delete banner
     */
    static async deleteBanner(id: string): Promise<void> {
        const supabase = createBrowserClient();
        const { error } = await supabase.from("vendor_banners").delete().eq("id", id);

        if (error) throw error;
    }

    /**
     * Toggle banner active status
     */
    static async toggleActive(id: string, isActive: boolean): Promise<VendorBanner> {
        return this.updateBanner(id, { is_active: isActive });
    }

    /**
     * Upload banner image
     */
    static async uploadBannerImage(vendorId: string, file: File, bannerId?: string): Promise<string> {
        const supabase = createBrowserClient();
        const fileExt = file.name.split(".").pop();
        const fileName = bannerId
            ? `banners/${vendorId}/${bannerId}.${fileExt}`
            : `banners/${vendorId}/${Date.now()}.${fileExt}`;
        const filePath = fileName;

        const { error: uploadError } = await supabase.storage.from("vendor-banners").upload(filePath, file, {
            upsert: true,
        });

        if (uploadError) throw uploadError;

        const {
            data: { publicUrl },
        } = supabase.storage.from("vendor-banners").getPublicUrl(filePath);

        return publicUrl;
    }
}
