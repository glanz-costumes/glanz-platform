import { type Product } from "@glanz/supabase-client";

export const formatPrice = (amount: number): string => {
    return new Intl.NumberFormat("en-IN", {
        style: "decimal",
        maximumFractionDigits: 0,
    }).format(amount);
};

export const formatProductWithVariants = (p: Product, categoryLabel: string) => {
    // Extract first color image if available
    const colorImage = (p as any).product_colors?.length > 0
        ? (p as any).product_colors.flatMap((c: any) => c.product_color_images || [])
            .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))[0]?.image_url
        : null;

    const rawImage = colorImage || p.primary_image_url || p.image_urls?.[0] || "";
    const image = rawImage.includes("unsplash.com") ? "" : rawImage;

    return {
        id: p.id,
        name: p.name,
        price: p.base_price,
        originalPrice: p.compare_at_price || undefined,
        image: image,
        slug: p.slug,
        category: categoryLabel,
        isNew: new Date(p.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        inStock: p.total_stock > 0,
        // These will cause ProductCard to redirect to product page for variant selection
        variantCount: undefined as number | undefined,
        singleVariant: undefined,
    };
};
