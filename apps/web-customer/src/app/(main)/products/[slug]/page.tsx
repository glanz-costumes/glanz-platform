import { createServerClient, getProductBySlug, getProductVariants, getVendorById } from "@glanz/supabase-client";
import { getProductReviews } from "@/app/actions/review";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { ProductDetailsContent } from "./product-details-content";
import { Product as ProductType } from "@/components/product-card";
import { formatProductWithVariants } from "@/lib/formatters";
import { getRelatedProducts } from "@/services/products";
import type { Metadata } from "next";
import Script from "next/script";
import { buildProductSchema } from "@/lib/seo/productSchema";
import { ViewTracker } from "@/components/view-tracker";
import { RecentlyViewedCarousel } from "@/components/recently-viewed/RecentlyViewedCarousel";

// Import types from centralized types directory
import type { ProductDetailProps } from "@/types";

// ISR: Revalidate product pages every 5 minutes
export const revalidate = 300;

// Generate dynamic SEO metadata for product pages
export async function generateMetadata({ params }: ProductDetailProps): Promise<Metadata> {
    try {
        const { slug } = await params;

        if (!slug) {
            return {
                title: "Product Not Found | Glanz Costumes",
            };
        }

        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore);
        const { data: product } = await getProductBySlug(supabase, slug);

        if (!product) {
            return {
                title: "Product Not Found | Glanz Costumes",
            };
        }

        // Use meta_title/meta_description from DB if available, else fallback to name/description
        const productTitle = product.meta_title || product.name;
        const productDescription =
            product.meta_description ||
            (product.description
                ? product.description.slice(0, 160)
                : `Shop ${product.name} at Glanz Costumes. Premium quality costumes and accessories.`);

        // Extract first color image if available
        const colorImage = (product as any).product_colors?.length > 0
            ? (product as any).product_colors.flatMap((c: any) => c.product_color_images || [])
                .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))[0]?.image_url
            : null;

        const productImage =
            [product.primary_image_url, (product.image_urls && product.image_urls?.[0]), colorImage]
                .filter(Boolean)
                .find((img: string) => !img.includes("unsplash.com")) || "";

        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://glanzcostumes.com";
        const productUrl = `${siteUrl}/products/${slug}`;

        return {
            title: `${productTitle} – Buy Online | Glanz Costumes`,
            description: productDescription,
            keywords: [product.name, "costumes", "glanz costumes", "fashion", "accessories"].filter(Boolean),
            alternates: {
                canonical: productUrl,
            },
            openGraph: {
                type: "website",
                url: productUrl,
                title: productTitle,
                description: productDescription,
                images: [{ url: productImage }],
            },
            twitter: {
                card: "summary_large_image",
                title: productTitle,
                description: productDescription,
                images: [productImage],
            },
        };
    } catch (e) {
        console.error("Error generating product metadata:", e);
        return {
            title: "Product | Glanz Costumes",
        };
    }
}

export default async function ProductDetailsPage({ params }: ProductDetailProps) {
    const { slug } = await params;

    if (!slug) {
        notFound();
    }

    try {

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
        getVendorById(supabase, product.vendor_id).catch((e: Error) => {
            console.error("Error fetching vendor:", e);
            return { data: null, error: e };
        }),
        getRelatedProducts(supabase, {
            id: product.id,
            category_id: product.category_id || undefined,
            gender: Array.isArray(product.gender) ? product.gender : [],
        }, 10).catch((e: Error) => {
            console.error("Error fetching similar products:", e);
            return [];
        }),
        (async () => {
            try {
                return await supabase
                    .from("products")
                    .select("id, name, slug, base_price, compare_at_price, primary_image_url, image_urls, total_stock, created_at, categories(id, name, slug), product_colors(id, color_name, color_slug, product_color_images(image_url, sort_order))")
                    .eq("vendor_id", product.vendor_id)
                    .eq("is_active", true)
                    .eq("is_deleted", false)
                    .gt("total_stock", 0)
                    .neq("id", product.id)
                    .limit(5);
            } catch (e: any) {
                console.error("Error fetching vendor products:", e);
                return { data: [], error: e };
            }
        })(),
        getProductVariants(supabase, product.id).catch((e: Error) => {
            console.error("Error fetching variants:", e);
            return { data: [], error: e };
        }),
        (async () => {
            if (!product.category_id) return { data: null };
            try {
                return await supabase.from("categories").select("name, slug").eq("id", product.category_id).single();
            } catch (e: any) {
                console.error("Error fetching category:", e);
                return { data: null, error: e };
            }
        })(),
        getProductReviews(product.id, 2).catch((e: Error) => {
            console.error("Error fetching reviews:", e);
            return [];
        }),
        supabase.auth.getSession().catch((e) => {
            console.error("Error fetching user session:", e);
            return { data: { session: null }, error: e };
        }),
    ]);

    const [
        vendorResult, 
        similarProductsResult, 
        vendorProductsResult, 
        variantsResult, 
        categoryResult, 
        reviews,
        authResult
    ] = results as [any, any, any, any, any, any, any];

    const vendor = vendorResult.data;
    const similarProductsRaw = (similarProductsResult || []) as any[];
    const vendorProductsRaw = vendorProductsResult.data || [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const variants = (variantsResult.data || []) as any[];
    const categorySlug = categoryResult.data?.slug;
    const categoryName = categoryResult.data?.name;
    const user = authResult.data?.session?.user;

    // Check if user has any variants in cart (server-side)
    let cartVariantIds: string[] = [];
    if (user && variants.length > 0) {
        try {
            const variantIds = variants.map((v) => v.id);
            const { data: cartItems } = await supabase
                .from("cart_items")
                .select("variant_id")
                .eq("user_id", user.id)
                .in("variant_id", variantIds);

            if (cartItems) {
                cartVariantIds = cartItems.map((item) => item.variant_id);
            }
        } catch (e) {
            console.error("Error fetching cart items:", e);
        }
    }

    // Combine images: Primary image first, then color images, then other image_urls
    const colorImages = (product as any).product_colors?.flatMap((c: any) => 
        (c.product_color_images || []).sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))
            .map((img: any) => img.image_url)
    ) || [];

    const allImages = [
        ...(product.primary_image_url ? [product.primary_image_url] : []), 
        ...colorImages,
        ...(product.image_urls || [])
    ];

    // Ensure unique images and filter empty strings/unsplash
    const uniqueImages = Array.from(new Set(allImages))
        .filter(Boolean)
        .filter((img: string) => !img.includes("unsplash.com"));

    // Update product with combined images for the UI
    const productWithImages = {
        ...product,
        image_urls: uniqueImages,
    };

    // Calculate date threshold once
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Filter out current product from similar lists
    const similarProducts: ProductType[] = similarProductsRaw
        .filter((p: any) => p.id !== product.id)
        .slice(0, 4)
        .map((p: any) => formatProductWithVariants(p, "Similar Product"));

    const vendorProducts: ProductType[] = vendorProductsRaw
        .filter((p: any) => p.id !== product.id)
        .slice(0, 4)
        .map((p: any) => formatProductWithVariants(p, vendor?.store_name || "Vendor Product"));

    // Build JSON-LD schema for rich Google results
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://glanzcostumes.com";
    const productUrl = `${siteUrl}/products/${slug}`;
    const schema = buildProductSchema(productWithImages, vendor, variants, productUrl);

    return (
        <>
            <Script
                id="product-schema"
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
            />
            <ViewTracker
                product={{
                    id: productWithImages.id,
                    name: productWithImages.name,
                    price: productWithImages.base_price,
                    originalPrice: productWithImages.compare_at_price || undefined,
                    image: productWithImages.image_urls[0],
                    category: categoryName || (productWithImages as any).categories?.name,
                    slug: productWithImages.slug,
                    inStock: productWithImages.total_stock > 0,
                    isActive: productWithImages.is_active,
                    ratingAverage: productWithImages.rating_average,
                    ratingCount: productWithImages.rating_count,
                    stockQuantity: productWithImages.total_stock,
                }}
            />
            <ProductDetailsContent
                product={productWithImages}
                vendor={vendor}
                variants={variants}
                similarProducts={similarProducts}
                vendorProducts={vendorProducts}
                categorySlug={categorySlug}
                categoryName={categoryName}
                cartVariantIds={cartVariantIds}
                reviews={reviews}
                totalReviews={product.rating_count}
            />
            <div className="container mx-auto px-4 sm:px-6 max-w-7xl -mt-4 md:-mt-6">
                <RecentlyViewedCarousel excludeSlug={slug} />
            </div>
        </>
    );
    } catch (err) {
        console.error("Critical error in ProductDetailsPage:", err);
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center p-4">
                    <h1 className="text-xl font-bold text-gray-900 font-playfair-custom">Something went wrong</h1>
                    <p className="text-gray-500 mt-2 text-sm">We couldn&apos;t load this product. Please refresh the page or try again later.</p>
                </div>
            </div>
        );
    }
}
