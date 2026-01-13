/**
 * Products Module - Utility Functions
 */

import type { Product, CreateProductInput } from "./types";

/**
 * Generate unique slug from product name
 */
export function generateProductSlug(name: string, existingSlugs: string[]): string {
    const baseSlug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    if (!existingSlugs.includes(baseSlug)) {
        return baseSlug;
    }

    let counter = 1;
    let slug = `${baseSlug}-${counter}`;
    while (existingSlugs.includes(slug)) {
        counter++;
        slug = `${baseSlug}-${counter}`;
    }

    return slug;
}

/**
 * Calculate total stock from variants
 */
export function calculateTotalStock(variants: CreateProductInput["variants"]): number {
    if (!variants || !Array.isArray(variants)) {
        return 0;
    }
    return variants.reduce((sum, v) => sum + (v.stock_quantity || 0), 0);
}

/**
 * Filter out soft-deleted variants
 */
export function filterActiveVariants(product: Product): Product {
    return {
        ...product,
        variants: product.variants?.filter((v) => !v.is_deleted) || [],
    };
}
