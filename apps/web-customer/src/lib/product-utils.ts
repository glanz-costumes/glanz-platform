import type { ProductWithVariants, FormattedProduct } from "@/types";

export function formatProduct(p: ProductWithVariants): FormattedProduct {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const variants = p.product_variants || [];
    const availableVariants = variants.filter(
        (v: { stock_quantity: number; is_available: boolean }) => v.stock_quantity > 0 && v.is_available,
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

    return {
        id: p.id,
        name: p.name,
        price: Number(p.base_price),
        originalPrice: p.compare_at_price ? Number(p.compare_at_price) : undefined,
        image:
            p.primary_image_url ||
            p.image_urls?.[0] ||
            "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
        category: p.categories?.name || "New Arrival",
        slug: p.slug,
        isNew: new Date(p.created_at) > thirtyDaysAgo,
        inStock: variants.length === 0 || availableVariants.length > 0,
        // Rating info from DB
        ratingAverage: p.rating_average || undefined,
        ratingCount: p.rating_count || undefined,
        // Stock for urgency badge
        stockQuantity: totalStock,
        variantCount: availableVariants.length,
        singleVariant: singleVariant as any,
    };
}
