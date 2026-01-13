/**
 * Banners Module - Type Definitions
 */

export interface VendorBanner {
    id: string;
    vendor_id: string;
    title: string;
    subtitle: string | null;
    image_url: string;
    link_type: "category" | "product" | "none";
    category_id: string | null;
    product_id: string | null;
    product_ids: string[] | null;
    button_text: string;
    position: number;
    is_active: boolean;
    starts_at: string | null;
    ends_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface CreateBannerInput {
    title: string;
    subtitle?: string | null;
    image_url: string;
    link_type: "category" | "product" | "none";
    category_id?: string | null;
    product_id?: string | null;
    product_ids?: string[] | null;
    button_text?: string;
    position?: number;
    is_active?: boolean;
    starts_at?: string | null;
    ends_at?: string | null;
}

export interface UpdateBannerInput extends Partial<CreateBannerInput> {}
