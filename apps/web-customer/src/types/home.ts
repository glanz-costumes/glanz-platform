/**
 * Home page related types
 */

import type { ProductWithVariants } from "./product";

/**
 * Banner row from database (hero_banners table)
 */
export interface BannerRow {
    id: string;
    image_url: string;
    video_url?: string | null;
    mobile_image_url?: string | null;
    title?: string | null;
    subtitle?: string | null;
    button_text?: string | null;
    link_type?: string | null;
    link_url?: string | null;
    category_id?: string | null;
    product_id?: string | null;
    vendor_id?: string | null;
    categories?: { slug: string } | null;
}

/**
 * Promotion row from database (promotions table with joined product)
 */
export interface PromotionRow {
    id: string;
    products: ProductWithVariants;
}
