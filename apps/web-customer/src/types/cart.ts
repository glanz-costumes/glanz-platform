/**
 * Cart and checkout related types
 */

/**
 * Cart item from database (cart_items table with joined product and variant)
 */
export interface CartItemDB {
    id: string;
    user_id: string;
    product_id: string;
    variant_id: string;
    quantity: number;
    created_at: string;
    updated_at: string;
    product: {
        id: string;
        vendor_id: string;
        name: string;
        slug: string;
        base_price: number;
        primary_image_url?: string | null;
        image_urls?: string[] | null;
        is_active: boolean;
        total_stock: number;
    };
    variant: {
        id: string;
        name?: string;
        price: number;
        compare_at_price?: number | null;
        color?: string | null;
        size?: string | null;
        material?: string | null;
        style?: string | null;
        image_url?: string | null;
        stock_quantity?: number;
        inventory_quantity?: number;
        is_available: boolean;
    } | null;
}

/**
 * Cart item for UI components
 */
export interface CartItem {
    id: string;
    productId: string;
    variantId: string;
    vendorId?: string;
    vendorName?: string;
    name: string;
    price: number;
    originalPrice?: number;
    image?: string;
    variant?: string;
    color?: string;
    size?: string;
    material?: string;
    style?: string;
    quantity: number;
    slug: string;
    synced: boolean;
    stock: number;
    isAvailable: boolean;
}

/**
 * Address from database (addresses table)
 */
export interface Address {
    id: string;
    user_id: string;
    full_name: string;
    phone: string;
    address_line1: string;
    address_line2?: string | null;
    city: string;
    state: string;
    postal_code: string;
    country: string;
    is_default: boolean;
    created_at: string;
    updated_at: string;
}
