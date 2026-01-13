/**
 * Vendor/Store Module - Utility Functions
 */

/**
 * Generate store slug from store name
 */
export function generateStoreSlug(storeName: string): string {
    return storeName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
}
