/**
 * Product related types
 */

import type { Product, Category } from "@glanz/contracts";
export type { Category };

/**
 * Product variant from database (product_variants table)
 */
export interface ProductVariant {
    id: string;
    stock_quantity: number;
    is_available: boolean;
    price: number;
    compare_at_price?: number | null;
    color?: string | null;
    size?: string | null;
}

/**
 * Product with variants from database (products table with joined variants)
 */
export interface ProductWithVariants {
    id: string;
    name: string;
    slug: string;
    base_price: number;
    compare_at_price?: number | null;
    primary_image_url?: string | null;
    image_urls?: string[] | null;
    created_at: string;
    // Rating metrics
    rating_average?: number | null;
    rating_count?: number | null;
    categories?: { id: string; name: string; slug: string } | null;
    product_variants: ProductVariant[];
}

/**
 * Product with relations (categories and variants) - extends base Product
 */
export type ProductWithRelations = Product & {
    categories: { id?: string; name: string; slug?: string } | null;
    product_variants: ProductVariant[];
};

/**
 * Formatted product for UI components (ProductCard, ProductGrid, etc.)
 */
export interface FormattedProduct {
    id: string;
    productId?: string;
    name: string;
    slug: string;
    price: number;
    originalPrice?: number;
    discount?: number;
    image: string;
    category?: string;
    categorySlug?: string;
    isNew?: boolean;
    inStock: boolean;
    // Rating info
    ratingAverage?: number;
    ratingCount?: number;
    // Stock for urgency badge
    stockQuantity?: number;
    variantCount?: number;
    singleVariant?: {
        id: string;
        price: number;
        originalPrice?: number;
        color?: string;
        size?: string;
        stock: number;
    };
}

/**
 * Common page props with search params (Next.js 15 pattern)
 */
export interface PageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

/**
 * Product detail page props
 */
export interface ProductDetailProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}
