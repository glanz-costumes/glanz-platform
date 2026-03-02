import type { Product, ProductVariant, Vendor } from "@glanz/supabase-client";

export function buildProductSchema(product: Product, vendor: Vendor | null, variants: ProductVariant[], url: string) {
    const prices = variants.length
        ? variants.map((v) => v.price).filter(p => typeof p === 'number' && !isNaN(p))
        : [product.base_price].filter(p => typeof p === 'number' && !isNaN(p));

    const low = prices.length ? Math.min(...prices) : 0;
    const high = prices.length ? Math.max(...prices) : 0;
    const stockCount = typeof product.total_stock === 'number' ? product.total_stock : 0;

    const allImages = Array.from(new Set([
        ...(product.primary_image_url ? [product.primary_image_url] : []),
        ...(product.product_colors?.flatMap((c: any) =>
            (c.product_color_images || []).map((img: any) => img.image_url)
        ) || []),
        ...(Array.isArray(product.image_urls) ? product.image_urls : [])
    ])).filter(Boolean).filter(img => !img.includes("unsplash.com"));

    return {
        "@context": "https://schema.org",
        "@type": "Product",
        "@id": url,
        name: product.name || "Product",
        description: product.meta_description || product.description || "",
        image: allImages,
        sku: product.id,
        brand: {
            "@type": "Brand",
            name: vendor?.store_name || "Glanz Costumes",
        },
        offers: {
            "@type": "AggregateOffer",
            priceCurrency: "INR",
            lowPrice: low.toFixed(2),
            highPrice: high.toFixed(2),
            availability: stockCount > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            seller: {
                "@type": "Organization",
                name: vendor?.store_name || "Glanz Costumes",
            },
            url,
        },
    };
}
