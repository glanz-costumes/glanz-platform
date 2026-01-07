import {
    createServerClient,
    getProductBySlug,
    getProductVariants,
    getVendorById,
    type Product,
} from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ProductDetailsContent } from "./product-details-content";
import { Product as ProductType } from "@/components/product-card";

// Next.js 15: Props type for page
type Props = {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function ProductDetailsPage({ params }: Props) {
    const { slug } = await params;

    if (!slug) {
        notFound();
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    // 1. Fetch main product
    const { data: product, error } = await getProductBySlug(supabase, slug);

    if (error || !product) {
        console.error("Error fetching product:", error);
        notFound();
    }

    // 2. Fetch related data in parallel
    // - Vendor details
    // - Similar products (same category)
    // - Other products from vendor
    // - Variants (For now we assume variants are fetched with product or separate query.
    //   NOTE: supabase-client needs to support variants fetching. Assuming empty array for now as `getVariants` is not exposed yet.
    //   If product has variants table relation, maybe we can fetch them.
    //   Checking supabase-client again, I don't see specific variant fetcher in the exports list provided in previous turns.
    //   So I will pass empty array for variants for now, or if product object has them (joined).
    //   The Product interface suggests it's a flat table, `ProductVariant` exists.
    //   I'll assume no variants for MVP or if I can't fetch them easily.
    //   Actually, let's fetch products and vendor.

    const results = await Promise.all([
        getVendorById(supabase, product.vendor_id),
        product.category_id
            ? supabase
                  .from("products")
                  .select("*, categories(id, name, slug)")
                  .eq("category_id", product.category_id)
                  .eq("is_active", true)
                  .eq("is_deleted", false)
                  .gt("total_stock", 0)
                  .neq("id", product.id)
                  .limit(5)
            : Promise.resolve({ data: [] }),
        supabase
            .from("products")
            .select("*, categories(id, name, slug)")
            .eq("vendor_id", product.vendor_id)
            .eq("is_active", true)
            .eq("is_deleted", false)
            .gt("total_stock", 0)
            .neq("id", product.id)
            .limit(5),
        getProductVariants(supabase, product.id),
        product.category_id
            ? supabase.from("categories").select("slug").eq("id", product.category_id).single()
            : Promise.resolve({ data: null }),
    ]);

    const [vendorResult, similarProductsResult, vendorProductsResult, variantsResult, categoryResult] = results;

    const vendor = vendorResult.data;
    const similarProductsRaw = similarProductsResult.data || [];
    const vendorProductsRaw = vendorProductsResult.data || [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const variants = (variantsResult.data || []) as any[];
    const categorySlug = categoryResult.data?.slug;

    // Combine images: Primary image first, then image_urls
    const allImages = [...(product.primary_image_url ? [product.primary_image_url] : []), ...(product.image_urls || [])];

    // Ensure unique images and filter empty strings
    const uniqueImages = Array.from(new Set(allImages)).filter(Boolean);

    // If no images, use fallback
    if (uniqueImages.length === 0) {
        uniqueImages.push("https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop");
    }

    // Update product with combined images for the UI
    const productWithImages = {
        ...product,
        image_urls: uniqueImages,
    };

    // Calculate date threshold once
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Helper function to format product with variant info
    const formatProductWithVariants = (p: Product, categoryLabel: string) => {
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
            isNew: new Date(p.created_at) > thirtyDaysAgo,
            inStock: p.total_stock > 0,
            // These will cause ProductCard to redirect to product page for variant selection
            variantCount: undefined as number | undefined,
            singleVariant: undefined,
        };
    };

    // Filter out current product from similar lists
    const similarProducts: ProductType[] = similarProductsRaw
        .filter((p) => p.id !== product.id)
        .slice(0, 4)
        .map((p) => formatProductWithVariants(p, "Similar Product"));

    const vendorProducts: ProductType[] = vendorProductsRaw
        .filter((p) => p.id !== product.id)
        .slice(0, 4)
        .map((p) => formatProductWithVariants(p, vendor?.store_name || "Vendor Product"));

    return (
        <ProductDetailsContent
            product={productWithImages}
            vendor={vendor}
            variants={variants}
            similarProducts={similarProducts}
            vendorProducts={vendorProducts}
            categorySlug={categorySlug}
        />
    );
}
