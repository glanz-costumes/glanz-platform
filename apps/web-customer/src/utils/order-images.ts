
/**
 * Image Resolution Logic for Orders
 * 
 * Matches the logic used in the Cart:
 * 1. Variant image_url (if variant exists)
 * 2. Snapshot URL from order_items table (product_image_url)
 * 3. Color-specific gallery image (from product_colors)
 * 4. Product primary image
 * 5. Product first image from URLs
 */

export function resolveOrderItemImage(item: {
    product_image_url?: string | null;
    color?: string | null;
    variant?: {
        color?: string | null;
        image_url?: string | null;
    } | null;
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
    const product = item.product;
    
    // 1. Variant image_url (matching cart logic - highest priority from join)
    let resolvedImage = item.variant?.image_url;

    // 2. Database snapshot from order time (product_image_url - CRITICAL FOR DELETED PRODUCTS)
    if (!resolvedImage && item.product_image_url) {
        resolvedImage = item.product_image_url;
    }

    // 3. Color-specific gallery image (matching cart logic - from join)
    if (!resolvedImage && product) {
        // Use variant color if available, otherwise fall back to item.color
        const colorToMatch = item.variant?.color || item.color;
        if (colorToMatch && product.product_colors) {
            const colorData = product.product_colors.find(
                (c) => c.color_name.toLowerCase() === colorToMatch.toLowerCase()
            );
            if (colorData?.product_color_images && colorData.product_color_images.length > 0) {
                resolvedImage = colorData.product_color_images
                    .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))[0]?.image_url;
            }
        }
    }

    // 4. Fallbacks (from join or default)
    if (!resolvedImage) {
        resolvedImage = product?.primary_image_url || product?.image_urls?.[0] || "/placeholder.png";
    }

    return resolvedImage;
}
