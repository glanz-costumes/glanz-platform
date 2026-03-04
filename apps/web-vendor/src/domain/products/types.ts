/**
 * Products Domain - Type Definitions
 */

export interface ProductVariant {
    id: string;
    product_id: string;
    color_id: string | null;
    size_id: string | null;
    sku: string | null;
    name: string | null;
    size: string | null; // @deprecated
    color: string | null; // @deprecated
    style: string | null;
    material: string | null;
    price: number;
    compare_at_price: number | null;
    price_override: number | null;
    stock_quantity: number;
    low_stock_threshold: number | null;
    is_available: boolean;
    is_deleted: boolean;
    image_url: string | null; // @deprecated
    created_at: string;
    updated_at: string;
    color_details?: ProductColor | null;
    size_details?: ProductSize | null;
}

export interface Category {
    id: string;
    name: string;
    slug: string;
}

export interface SizeChartColumn {
    key: string;
    label: string;
}

export interface SizeChartRow {
    size?: string | null;
    [key: string]: any;
}

export interface ProductColor {
    id: string;
    product_id: string;
    color_name: string;
    color_slug: string;
    is_active: boolean;
    images?: ProductColorImage[];
}

export interface ProductColorImage {
    id: string;
    color_id: string;
    image_url: string;
    sort_order: number;
}

export interface ProductSize {
    id: string;
    product_id: string;
    size_name: string;
    sort_order: number;
}

export type ListingMode = 'single' | 'split_by_color';

export interface InventoryLog {
    id: string;
    variant_id: string;
    action_type: 'create' | 'increase' | 'decrease' | 'manual_update' | 'order_deduction' | 'return_addition';
    previous_stock: number;
    new_stock: number;
    changed_by?: string;
    reference_id?: string;
    created_at: string;
}

export interface Product {
    id: string;
    vendor_id: string;
    category_id: string | null;
    name: string;
    slug: string;
    description: string | null;
    short_description: string | null;
    base_price: number;
    compare_at_price: number | null;
    hsn_code: string | null;
    primary_image_url: string | null;
    image_urls: string[];
    listing_mode: ListingMode;
    /** Optional: per-product size chart image (diagram) */
    size_chart_url?: string | null;
    /** Optional: structured size chart table data */
    size_chart_table?: SizeChartRow[] | null;
    /** Optional: column definitions for size chart table */
    size_chart_columns?: SizeChartColumn[] | null;
    /** Optional: measurement guidelines text */
    size_chart_guidelines?: string | null;
    gender: string[];
    age_group: string[];
    theme: string[];
    tags: string[];
    material?: string | null;
    style?: string | null;
    track_inventory: boolean;
    total_stock: number;
    low_stock_threshold: number;
    is_active: boolean;
    is_deleted: boolean;
    is_featured: boolean;
    featured_until: string | null;
    meta_title: string | null;
    meta_description: string | null;
    view_count: number;
    order_count: number;
    rating_average: number;
    rating_count: number;
    created_at: string;
    updated_at: string;
    category?: Category | null;
    variants?: ProductVariant[];
    colors?: ProductColor[];
    sizes?: ProductSize[];
}

export interface CreateVariantInput {
    sku?: string | null;
    name?: string | null;
    size?: string | null;
    color?: string | null;
    style?: string | null;
    material?: string | null;
    price: number;
    compare_at_price?: number | null;
    stock_quantity?: number;
    is_available?: boolean;
    image_url?: string | null;
}

export interface CreateProductColorInput {
    name: string;
    images: string[];
}

export interface CreateProductSizeInput {
    name: string;
}

export interface CreateProductInput extends Omit<Partial<Product>, "variants" | "colors" | "sizes"> {
    variants?: CreateVariantInput[];
    colors?: CreateProductColorInput[];
    sizes?: CreateProductSizeInput[];
}

export interface ProductFilters {
    search?: string;
    categoryId?: string;
    isActive?: boolean;
    listingMode?: ListingMode;
    sort?: string;
    page?: number;
    limit?: number;
}

export interface ProductListResponse {
    products: Product[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
