import { type Product } from "@glanz/supabase-client";

export const formatPrice = (amount: number): string => {
    return new Intl.NumberFormat("en-IN", {
        style: "decimal",
        maximumFractionDigits: 0,
    }).format(amount);
};

export const formatProductWithVariants = (p: Product, categoryLabel: string) => {
    // Note: getProducts and getVendorProducts don't include variants by default
    // For now, we'll set variantCount to undefined to trigger redirect to product page
    // In a full implementation, we'd need to join variants in those queries too
    return {
        id: p.id,
        name: p.name,
        price: p.base_price,
        originalPrice: p.compare_at_price || undefined,
        image:
            p.primary_image_url ||
            p.image_urls?.[0] ||
            "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
        slug: p.slug,
        category: categoryLabel,
        isNew: new Date(p.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        inStock: p.total_stock > 0,
        // These will cause ProductCard to redirect to product page for variant selection
        variantCount: undefined as number | undefined,
        singleVariant: undefined,
    };
};
