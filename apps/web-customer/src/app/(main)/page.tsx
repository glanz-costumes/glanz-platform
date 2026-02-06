import { createServerClient } from "@glanz/supabase-client";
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

// Import types from centralized types directory
import type { BannerRow, PromotionRow, ProductWithVariants } from "@/types";

// Import services
import { getBanners, getNewArrivals, getBestSellers, getPromotions, getTopCategories } from "@/services";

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

    // Fetch categories, products, and banners in parallel using services
    const [categories, newArrivals, bestSellers, rawBanners, rawPromotions] = await Promise.all([
        getTopCategories(supabase, 4).then((res) => res.data || []),
        getNewArrivals(supabase, 8),
        getBestSellers(supabase, 8),
        getBanners(supabase),
        getPromotions(supabase, 8),
    ]);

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
        .flatMap((p: PromotionRow) => p.products)
        .filter((p): p is ProductWithVariants => !!p)
        .map((p: ProductWithVariants) => formatProduct(p));

    return (
        <main className="min-h-screen bg-background">
            <Script
                id="json-ld-website"
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* 1) Hero Section - full-width, mobile-first */}
            <HeroBanner banners={banners} />

            {/* 2) Deals Section - immediately after hero (\"Deals of the Week\") */}
            <section className="py-4 sm:py-6 md:py-8">
                <div className="container mx-auto px-4 sm:px-6">
                    <ProductGrid
                        title="Deals of the Week"
                        subtitle="Don't miss out on these amazing offers"
                        products={formattedPromotions}
                        viewAllHref="/products?deals=true"
                    />
                </div>
            </section>

            {/* 3) Categories - tiles / grid */}
            <section className="py-2 sm:py-4 md:py-6">
                <div className="container mx-auto px-4 sm:px-6">
                    <CategoryGrid categories={categories} />
                </div>
            </section>

            {/* 4) New Arrivals */}
            <section className="py-4 sm:py-6 md:py-8">
                <div className="container mx-auto px-4 sm:px-6">
                    <ProductGrid
                        title="New Arrivals"
                        subtitle="Discover the latest additions to our exclusive costume collection"
                        products={formattedNewArrivals}
                        viewAllHref="/products"
                    />
                </div>
            </section>

            {/* 5) Promotional Banner (optional hero-style banner in the middle) */}
            {formattedNewArrivals.length > 0 && (
                <section className="py-6 sm:py-8 md:py-12 lg:py-16 bg-background">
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

            {/* 6) Best Sellers / Trending */}
            <section className="py-4 sm:py-6 md:py-8">
                <div className="container mx-auto px-4 sm:px-6">
                    <ProductGrid
                        title="Best Sellers"
                        subtitle="Our most loved costumes, handpicked for you"
                        products={formattedBestSellers}
                        viewAllHref="/products?sort=popularity"
                    />
                </div>
            </section>

            {/* 7) Trust Badges near bottom */}
            <section className="py-4 sm:py-6 md:py-8">
                <div className="container mx-auto px-4 sm:px-6">
                    <TrustBadges />
                </div>
            </section>

            {/* 8) Newsletter Section */}
            <section className="py-4 sm:py-6 md:py-8 border-t border-gray-100">
                <div className="container mx-auto px-4 sm:px-6">
                    <NewsletterSection />
                </div>
            </section>

            {/* 9) Bulk Orders CTA */}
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
