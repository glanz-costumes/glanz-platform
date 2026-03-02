import type { ProductWithVariants, FormattedProduct } from "@/types";

export function formatProduct(p: any): FormattedProduct {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const variants = p.product_variants || [];
    const availableVariants = variants.filter(
        (v: { stock_quantity: number; is_available: boolean }) => v.stock_quantity > 0,
    );

    // Prepare single variant info if only one variant
    let singleVariant = undefined;
    if (availableVariants.length === 1) {
        const v = availableVariants[0];
        singleVariant = {
            id: v.id,
            price: Number(v.price || p.base_price),
            originalPrice: v.compare_at_price ? Number(v.compare_at_price) : (p.compare_at_price ? Number(p.compare_at_price) : undefined),
            color: v.color || undefined,
            size: v.size || undefined,
            stock: v.stock_quantity,
        };
    }

    // Calculate total stock across all variants
    const totalStock = variants.reduce((sum: number, v: { stock_quantity: number }) => sum + (v.stock_quantity || 0), 0);

    // Find fallback image from product_colors if root images are missing
    const colorImage = p.product_colors?.length > 0
        ? p.product_colors.flatMap((c: any) => c.product_color_images || [])
            .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))[0]?.image_url
        : null;

    const rawImage = colorImage || p.primary_image_url || p.image_urls?.[0] || "";
    const image = rawImage.includes("unsplash.com") ? "" : rawImage;

    return {
        id: p.id,
        productId: p.id,
        name: p.name,
        price: Number(p.base_price),
        originalPrice: p.compare_at_price ? Number(p.compare_at_price) : undefined,
        image: image,
        category: p.categories?.name || "New Arrival",
        slug: p.slug,
        isNew: new Date(p.created_at) > thirtyDaysAgo,
        inStock: variants.length === 0 ? (p.total_stock > 0) : (availableVariants.length > 0),
        ratingAverage: p.rating_average || undefined,
        ratingCount: p.rating_count || undefined,
        stockQuantity: totalStock,
        variantCount: availableVariants.length,
        singleVariant: singleVariant as any,
    };
}

/**
 * Formats a list of products, handling split_by_color mode
 */
export function formatProductsForListing(products: any[]): FormattedProduct[] {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    return products.flatMap((p) => {
        const variants = p.product_variants || [];
        
        if (p.listing_mode === "split_by_color" && p.product_colors?.length > 0) {
            // Split each color into a separate listing item
            return p.product_colors.map((color: any) => {
                // Match variants to colors: prefer color_id FK, fall back to string matching
                let colorVariants = variants.filter((v: any) => v.color_id === color.id);
                if (colorVariants.length === 0) {
                    // Fallback: try string matching
                    colorVariants = variants.filter((v: any) => 
                        v.color?.toLowerCase() === color.color_name.toLowerCase()
                    );
                }
                const availableColorVariants = colorVariants.filter((v: any) => v.stock_quantity > 0);
                // If we can't match variants to this specific color, assume in stock if any variant has stock
                const hasStock = colorVariants.length > 0 
                    ? availableColorVariants.length > 0 
                    : variants.some((v: any) => v.stock_quantity > 0);

                const colorThumb = color.product_color_images?.sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.image_url;
                const rawColorImage = colorThumb || p.primary_image_url || p.image_urls?.[0] || "";
                const finalImage = rawColorImage.includes("unsplash.com") ? "" : rawColorImage;

                return {
                    id: `${p.id}-${color.id}`,
                    productId: p.id,
                    name: `${p.name} - ${color.color_name}`,
                    price: Number(p.base_price),
                    originalPrice: p.compare_at_price ? Number(p.compare_at_price) : undefined,
                    image: finalImage,
                    category: p.categories?.name || undefined,
                    slug: `${p.slug}?color=${color.color_slug}`,
                    isNew: new Date(p.created_at) > thirtyDaysAgo,
                    inStock: hasStock,
                    ratingAverage: p.rating_average || undefined,
                    ratingCount: p.rating_count || undefined,
                    colorId: color.id,
                    variantCount: colorVariants.length,
                };
            });
        }

        // Standard single listing mode
        return [formatProduct(p)];
    });
}
