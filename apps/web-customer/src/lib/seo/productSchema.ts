import type { Product, ProductVariant, Vendor } from "@glanz/supabase-client";

export function buildProductSchema(product: Product, vendor: Vendor | null, variants: ProductVariant[], url: string) {
    const prices = variants.length ? variants.map((v) => v.price) : [product.base_price];

    const low = Math.min(...prices);
    const high = Math.max(...prices);

    return {
        "@context": "https://schema.org",
        "@type": "Product",
        "@id": url,
        name: product.name,
        description: product.meta_description || product.description,
        image: product.image_urls,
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
            availability: product.total_stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            seller: {
                "@type": "Organization",
                name: vendor?.store_name || "Glanz Costumes",
            },
            url,
        },
    };
}
