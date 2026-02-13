
/**
 * Image Resolution Logic for Orders
 * 
 * Matches the logic used in the Cart:
 * 1. Snapshot URL from order_items table
 * 2. Variant specific image (if available)
 * 3. Color specific gallery image
 * 4. Product primary image
 * 5. Product first image from URLs
 */

export function resolveOrderItemImage(item: {
    product_image_url?: string | null;
    color?: string | null;
    product?: {
        primary_image_url?: string | null;
        image_urls?: string[] | null;
        product_colors?: Array<{
            color_name: string;
            product_color_images: Array<{
                image_url: string;
                sort_order?: number;
            }>;
        }> | null;
    } | null;
}) {
    // 1. Database snapshot from order time
    if (item.product_image_url) return item.product_image_url;

    const product = item.product;
    if (!product) return "/placeholder.png";

    // 2. Color-specific gallery image (matching cart logic)
    if (item.color && product.product_colors) {
        const colorData = product.product_colors.find(
            (c) => c.color_name.toLowerCase() === item.color?.toLowerCase()
        );
        if (colorData?.product_color_images && colorData.product_color_images.length > 0) {
            return colorData.product_color_images
                .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))[0]?.image_url;
        }
    }

    // 3. Fallbacks
    return product.primary_image_url || product.image_urls?.[0] || "/placeholder.png";
}
