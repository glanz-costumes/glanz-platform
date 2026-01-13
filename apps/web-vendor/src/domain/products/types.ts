/**
 * Products Domain - Type Definitions
 */

export interface ProductVariant {
    id: string;
    product_id: string;
    sku: string | null;
    name: string | null;
    size: string | null;
    color: string | null;
    style: string | null;
    material: string | null;
    price: number;
    compare_at_price: number | null;
    stock_quantity: number;
    is_available: boolean;
    is_deleted: boolean;
    image_url: string | null;
    created_at: string;
    updated_at: string;
}

export interface Category {
    id: string;
    name: string;
    slug: string;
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
    primary_image_url: string | null;
    image_urls: string[];
    gender: string[];
    age_group: string[];
    theme: string[];
    tags: string[];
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

export interface CreateProductInput extends Omit<Partial<Product>, "variants"> {
    variants?: CreateVariantInput[];
}

export interface ProductFilters {
    search?: string;
    categoryId?: string;
    isActive?: boolean;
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
