import { createServerClient, getTopCategories } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { HeroBanner, type HeroBannerData } from "@/components/home/hero-banner";
import { CategoryGrid } from "@/components/category-grid";
import { ProductGrid } from "@/components/product-grid";
import { TrustBadges } from "@/components/trust-badges";
import { PromotionalBanner } from "@/components/promotional-banner";
import { NewsletterSection } from "@/components/newsletter-section";
import Link from "next/link";
import type { Metadata } from "next";
import Script from "next/script";

// Type for banner row from database
interface BannerRow {
    id: string;
    image_url: string;
    mobile_image_url?: string | null;
    title?: string | null;
    subtitle?: string | null;
    button_text?: string | null;
    link_type?: string | null;
    link_url?: string | null;
    category_id?: string | null;
    product_id?: string | null;
    vendor_id?: string | null;
    categories?: { slug: string } | null;
}

// Type for product with variants from database
interface ProductWithVariants {
    id: string;
    name: string;
    slug: string;
    base_price: number;
    compare_at_price?: number | null;
    primary_image_url?: string | null;
    image_urls?: string[] | null;
    created_at: string;
    categories?: { id: string; name: string; slug: string } | null;
    product_variants: Array<{
        id: string;
        stock_quantity: number;
        is_available: boolean;
        price: number;
        compare_at_price?: number | null;
        color?: string | null;
        size?: string | null;
    }>;
}

interface PromotionRow {
    id: string;
    products: ProductWithVariants;
}
const PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;

export const metadata: Metadata = {
    title: "Glanz Costumes | Premium Costumes & Accessories Online",
    description:
        "Discover Glanz Costumes for premium quality costumes, accessories, and fashion. Shop our exclusive collection for every occasion. Fast shipping & easy returns.",
    keywords: [
        "costumes",
        "costumes kerala",
        "costumes kochi",
        "costumes ernakulam",
        "costumes trivandrum",
        "costumes thiruvananthapuram",
        "fashion kerala",
        "fashion kochi",
        "fashion ernakulam",
        "fashion trivandrum",
        "fashion thiruvananthapuram",
        "premium costumes",
        "glanz costumes",
        "fashion accessories",
        "party wear",
        "buy costumes online",
        "trending party wear",
        "designer accessories",
        "boutique costumes online",
        "custom made costumes kerala",
        "costume stitching service",
        "bulk costume suppliers",
    ],
    openGraph: {
        type: "website",
        url: PUBLIC_SITE_URL,
        title: "Glanz Costumes | Premium Costumes & Accessories",
        description: "Discover Glanz Costumes for premium quality costumes and accessories. Shop our exclusive collection.",
    },
};

export default async function Home() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const now = new Date().toISOString();

    // Schema Markup for Organization/Website
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: "Glanz Costumes",
        url: "https://glanzcostumes.com",
        potentialAction: {
            "@type": "SearchAction",
            target: "https://glanzcostumes.com/products?search={search_term_string}",
            "query-input": "required name=search_term_string",
        },
    };

    // Fetch categories, products, and banners in parallel
    // Products filtered by total_stock > 0 at database level for only in-stock items
    const [categoriesResult, newArrivalsResult, bestSellersResult, bannersResult, promotionsResult] = await Promise.all([
        getTopCategories(supabase, 4),
        supabase
            .from("products")
            .select(
                "*, categories(id, name, slug), product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color, size)",
            )
            .eq("is_active", true)
            .eq("is_deleted", false)
            .eq("product_variants.is_available", true)
            .gt("product_variants.stock_quantity", 0)
            .order("created_at", { ascending: false })
            .limit(8),
        supabase
            .from("products")
            .select(
                "*, categories(id, name, slug), product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color, size)",
            )
            .eq("is_active", true)
            .eq("is_deleted", false)
            .eq("product_variants.is_available", true)
            .gt("product_variants.stock_quantity", 0)
            .order("order_count", { ascending: false })
            .limit(8),
        supabase
            .from("banners")
            .select("*, categories(slug)")
            .eq("is_active", true)
            .is("vendor_id", null)
            .or(`starts_at.is.null,starts_at.lte.${now}`)
            .or(`ends_at.is.null,ends_at.gt.${now}`)
            .order("position", { ascending: true }),
        supabase
            .from("promotions")
            .select(
                `
                id,
                products!inner(
                    *,
                    categories(id, name, slug),
                    product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color, size)
                )
            `,
            )
            .eq("is_active", true)
            .eq("products.is_active", true)
            .eq("products.is_deleted", false)
            .eq("products.product_variants.is_available", true)
            .gt("products.product_variants.stock_quantity", 0)
            .order("created_at", { ascending: false })
            .limit(8),
    ]);

    const categories = categoriesResult.data || [];
    const newArrivals = newArrivalsResult.data || [];
    const bestSellers = bestSellersResult.data || [];
    const rawBanners = bannersResult.data || [];
    const rawPromotions = promotionsResult.data || [];

    // Map banners to component format
    const banners: HeroBannerData[] = rawBanners.map((b: BannerRow) => {
        // Build CTA link based on link_type
        let ctaLink = "/products"; // default
        if (b.link_type === "category" && b.categories?.slug) {
            // Link to category using slug
            ctaLink = `/products?category=${b.categories.slug}`;
        } else if (b.link_type === "product" && b.product_id) {
            // Link to product - using ID for now (can be enhanced with slug lookup)
            ctaLink = `/products?id=${b.product_id}`;
        } else if (b.link_type === "vendor" && b.vendor_id) {
            // Vendor pages removed - redirect to products
            ctaLink = `/products`;
        } else if (b.link_type === "external" && b.link_url) {
            ctaLink = b.link_url;
        } else {
            // 'none' or default
            ctaLink = "/products";
        }

        return {
            id: b.id,
            image: b.image_url,
            mobileImage: b.mobile_image_url || undefined,
            title: b.title || "Premium Costumes",
            subtitle: b.subtitle || undefined,
            ctaText: b.button_text,
            ctaLink,
            badge: undefined, // Badge field not in database schema yet
        };
    });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const formatProduct = (p: ProductWithVariants) => {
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
                price: v.price || p.base_price,
                originalPrice: v.compare_at_price || p.compare_at_price || undefined,
                color: v.color || undefined,
                size: v.size || undefined,
                stock: v.stock_quantity,
            };
        }

        return {
            id: p.id,
            name: p.name,
            price: p.base_price,
            originalPrice: p.compare_at_price || undefined,
            image:
                p.primary_image_url ||
                p.image_urls?.[0] ||
                "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
            category: p.categories?.name || "New Arrival",
            slug: p.slug,
            isNew: new Date(p.created_at) > thirtyDaysAgo,
            inStock: availableVariants.length > 0,
            variantCount: availableVariants.length,
            singleVariant,
        };
    };

    const formattedNewArrivals = newArrivals.map(formatProduct);
    const formattedBestSellers = bestSellers.map(formatProduct);
    const formattedPromotions = (rawPromotions as unknown as PromotionRow[])
        .map((p: PromotionRow) => p.products)
        .filter((p): p is ProductWithVariants => !!p)
        .map((p: ProductWithVariants) => formatProduct(p));

    return (
        <main className="min-h-screen bg-background">
            <Script
                id="json-ld-website"
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />
            {/* Hero Section - Premium Sales-Optimized Banner */}
            <HeroBanner banners={banners} />

            {/* Trust Badges */}
            <TrustBadges />

            {/* Categories Section */}
            <CategoryGrid categories={categories} />

            {/* New Arrivals Section */}
            <ProductGrid
                title="New Arrivals"
                subtitle="Discover the latest additions to our exclusive costume collection"
                products={formattedNewArrivals}
                viewAllHref="/products"
                // viewAllLabel="View All New Arrivals"
            />

            {/* Promotional Section */}
            <ProductGrid
                title="Deals of the Week"
                subtitle="Don't miss out on these amazing deals"
                products={formattedPromotions}
                viewAllHref="/products?deals=true"
                // viewAllLabel="View All New Arrivals"
            />

            {/* Promotional Banner */}
            {formattedNewArrivals.length > 0 && (
                <section className="py-6 sm:py-8 md:py-12 lg:py-20 bg-background">
                    <div className="container mx-auto px-4 sm:px-6">
                        <PromotionalBanner
                            image={
                                formattedNewArrivals[0]?.image ||
                                "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=1920&auto=format&fit=crop"
                            }
                            title="Exclusive Costume Collection"
                            subtitle="Premium quality costumes for every occasion"
                            ctaText="Explore Collection"
                            ctaLink="/products"
                            position="left"
                        />
                    </div>
                </section>
            )}

            {/* Best Sellers Section */}
            <ProductGrid
                title="Best Sellers"
                subtitle="Our most loved costumes, handpicked for you"
                products={formattedBestSellers}
                viewAllHref="/products?sort=popularity"
                // viewAllLabel="View All Best Sellers"
            />

            {/* Newsletter Section */}
            <NewsletterSection />

            {/* Bulk Orders CTA */}
            <section className="py-8 sm:py-12 bg-background border-t border-gray-100">
                <div className="container mx-auto px-4 text-center">
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">Looking for Bulk Orders?</h2>
                    <p className="text-gray-600 mb-6 max-w-2xl mx-auto text-sm sm:text-base">
                        For large quantities, corporate events, or custom requirements, please contact our team directly for
                        special pricing and assistance.
                    </p>
                    <Link
                        href="/contact-us"
                        className="inline-flex items-center justify-center px-6 sm:px-8 py-2.5 sm:py-3 text-sm sm:text-base font-medium text-white bg-primary rounded-full hover:bg-(--primary)/90 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
                    >
                        Contact Us Directly
                    </Link>
                </div>
            </section>
        </main>
    );
}
