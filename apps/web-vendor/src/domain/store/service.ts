/**
 * Store Domain - Business Logic Service
 * Handles all vendor/store-related business operations
 */

import { createBrowserClient } from "@glanz/supabase-client";
import type { VendorProfile, VendorUpdateInput } from "./types";
import { generateStoreSlug } from "./utils";

/** Keys allowed in vendor update (must match DB columns). Include owner_name after running migration 20260206000001_add_owner_name_to_vendors.sql */
const VENDOR_UPDATE_KEYS: (keyof VendorProfile)[] = [
    "store_name", "owner_name", "description", "logo_url", "banner_url", "banner_video_url",
    "business_name", "gst_number", "pan_number", "email", "phone", "alternate_phone",
    "address_line1", "address_line2", "city", "state", "pincode", "country",
    "bank_account_number", "bank_ifsc_code", "bank_account_holder_name", "bank_name", "bank_upi",
];

/**
 * Vendor Service
 */
export class StoreService {
    /**
     * Fetch vendor profile
     */
    static async fetchVendorProfile(): Promise<VendorProfile | null> {
        try {
            const supabase = createBrowserClient();
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) {
                throw new Error("Not authenticated");
            }

            // 1. Try to find if user is owner
            const { data: ownerData, error: ownerError } = await supabase
                .from("vendors")
                .select("*")
                .eq("user_id", user.id)
                .single();

            if (ownerData) {
                return ownerData as VendorProfile;
            }

            // 2. If not owner, check if user is a member
            if (ownerError && ownerError.code === "PGRST116") {
                const { data: memberData, error: memberError } = await supabase
                    .from("vendor_members")
                    .select("vendor_id")
                    .eq("user_id", user.id)
                    .single();

                if (memberData && !memberError) {
                    // Fetch vendor details for the member
                    const { data: vendorData, error: vendorError } = await supabase
                        .from("vendors")
                        .select("*")
                        .eq("id", memberData.vendor_id)
                        .single();

                    if (vendorData && !vendorError) {
                        return vendorData as VendorProfile;
                    }
                }
            }

            // 3. No vendor found (neither owner nor member)
            return null;
        } catch (error) {
            console.error("Error fetching vendor profile:", error);
            throw error;
        }
    }

    /**
     * Update vendor profile
     */
    static async updateVendorProfile(
        currentVendor: VendorProfile | null,
        updates: VendorUpdateInput
    ): Promise<VendorProfile> {
        const supabase = createBrowserClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            throw new Error("Not authenticated");
        }

        // Update Existing Vendor - only send known columns to avoid 400 from unknown/extra keys
        if (currentVendor) {
            const payload: Record<string, unknown> = {};
            for (const key of VENDOR_UPDATE_KEYS) {
                if (key in updates && updates[key as keyof VendorUpdateInput] !== undefined) {
                    const v = updates[key as keyof VendorUpdateInput];
                    payload[key] = v === "" ? null : v;
                }
            }

            const { data, error } = await supabase
                .from("vendors")
                .update(payload)
                .eq("id", currentVendor.id)
                .select()
                .single();

            if (error) {
                const isColumnError = error.code === "42703" || (String(error.message || "").toLowerCase().includes("column"));
                const isBadRequest = error.code === "400" || (String(error.message || "").includes("400"));
                const msg = isColumnError || isBadRequest
                    ? "Could not save (e.g. Owner Name). Run the database migration: supabase/migrations/20260206000001_add_owner_name_to_vendors.sql then try again."
                    : error.message;
                throw new Error(msg);
            }
            if (!data) throw new Error("Update failed: No data returned. Check RLS policies.");

            return data as VendorProfile;
        }

        // Create New Vendor Profile
        if (!updates.store_name) {
            throw new Error("Store name is required to create a profile");
        }

        const slug = generateStoreSlug(updates.store_name);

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
        const { error: roleError } = await supabase.from("users").update({ role: "vendor" }).eq("id", user.id);

        if (roleError) {
            console.error("Failed to update user role:", roleError);
            // Don't throw - vendor was created successfully
        }

        return data as VendorProfile;
    }

    /**
     * Upload logo image
     */
    static async uploadLogo(vendorId: string, file: File): Promise<string> {
        const supabase = createBrowserClient();
        const fileExt = file.name.split(".").pop();
        const fileName = `${vendorId}/logo.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage.from("vendors").upload(filePath, file, {
            upsert: true,
            contentType: file.type,
        });

        if (uploadError) throw uploadError;

        const {
            data: { publicUrl },
        } = supabase.storage.from("vendors").getPublicUrl(filePath);

        return publicUrl;
    }

    /**
     * Upload banner image
     */
    static async uploadBanner(vendorId: string, file: File): Promise<string> {
        const supabase = createBrowserClient();
        const fileExt = file.name.split(".").pop();
        const fileName = `${vendorId}/banner.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage.from("vendors").upload(filePath, file, {
            upsert: true,
            contentType: file.type,
        });

        if (uploadError) throw uploadError;

        const {
            data: { publicUrl },
        } = supabase.storage.from("vendors").getPublicUrl(filePath);

        return publicUrl;
    }
    /**
     * Upload banner video
     */
    static async uploadBannerVideo(vendorId: string, file: File): Promise<string> {
        const supabase = createBrowserClient();
        const fileExt = file.name.split(".").pop();
        const fileName = `${vendorId}/banner_video.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage.from("vendors").upload(filePath, file, {
            upsert: true,
            contentType: file.type,
        });

        if (uploadError) throw uploadError;

        const {
            data: { publicUrl },
        } = supabase.storage.from("vendors").getPublicUrl(filePath);

        return publicUrl;
    }
}
