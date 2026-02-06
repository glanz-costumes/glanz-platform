/* eslint-disable @typescript-eslint/no-explicit-any */
import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { HeroBanner, type HeroBannerData } from "@/components/home/hero-banner";
import { CategoryGrid } from "@/components/category-grid";
import { ProductGrid } from "@/components/product-grid";
import { ProductCard } from "@/components/product-card";
import { VisualCategoryCard } from "@/components/home/visual-category-card";
import { ReviewCard } from "@/components/home/review-card";
import { VendorCard } from "@/components/home/vendor-card";
import { TrustBadges } from "@/components/trust-badges";
import Link from "next/link";
import type { Metadata } from "next";
import Script from "next/script";

// Import types from centralized types directory
import type { BannerRow, PromotionRow, ProductWithVariants, Category, FormattedProduct } from "@/types";

// Import services
import { getBanners, getNewArrivals, getBestSellers, getPromotions, getFeaturedProducts, getTrendingProducts, getGenderMinPrices, getTopReviews, getFeaturedVendors, getTopCategories } from "@/services";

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
    const jsonLd: Record<string, unknown> = {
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
    const [categories, newArrivals, bestSellers, rawBanners, rawPromotions, featuredProducts, trendingProducts, genderMinPrices, topReviews, featuredVendors]: [Category[], ProductWithVariants[], ProductWithVariants[], BannerRow[], PromotionRow[], ProductWithVariants[], ProductWithVariants[], Record<string, number>, any[], any[]] = await Promise.all([
        getTopCategories(supabase, 4).then((res) => (res.data || []) as Category[]),
        getNewArrivals(supabase, 8),
        getBestSellers(supabase, 8),
        getBanners(supabase),
        getPromotions(supabase, 8),
        getFeaturedProducts(supabase, 10),
        getTrendingProducts(supabase, 10),
        getGenderMinPrices(supabase),
        getTopReviews(supabase, 6),
        getFeaturedVendors(supabase, 6),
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

        // Calculate total stock across all variants
        const totalStock = variants.reduce((sum: number, v: { stock_quantity: number }) => sum + (v.stock_quantity || 0), 0);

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
            // Rating info from DB
            ratingAverage: p.rating_average || undefined,
            ratingCount: p.rating_count || undefined,
            // Stock for urgency badge
            stockQuantity: totalStock,
            variantCount: availableVariants.length,
            singleVariant,
        };
    };

    const formattedNewArrivals: FormattedProduct[] = newArrivals.map(formatProduct);
    const formattedBestSellers: FormattedProduct[] = bestSellers.map(formatProduct);
    const formattedPromotions: FormattedProduct[] = rawPromotions
        .flatMap((p: PromotionRow) => p.products)
        .filter((p): p is ProductWithVariants => !!p)
        .map((p: ProductWithVariants) => formatProduct(p));
    const formattedFeaturedProducts: FormattedProduct[] = featuredProducts.map(formatProduct);
    const formattedTrendingProducts: FormattedProduct[] = trendingProducts.map(formatProduct);

    // Deduplicate products for "Products For You" section and limit to 12
    const allProductsMap = new Map<string | number, FormattedProduct>();
    [...formattedNewArrivals, ...formattedBestSellers].forEach((p) => {
        if (!allProductsMap.has(p.id)) {
            allProductsMap.set(p.id, p);
        }
    });
    const allProducts = Array.from(allProductsMap.values()).slice(0, 12);

    return (
        <main className="min-h-screen bg-background">
            <Script
                id="json-ld-website"
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
            />

            {/* 1) Hero Section */}
            <HeroBanner banners={banners} />

            {/* 2) Category Icons - right after banner like rorcostumes */}
            <div className="bg-white py-4 sm:py-5 border-b border-gray-100">
                <div className="container mx-auto">
                    <CategoryGrid categories={categories} variant="icons" />
                </div>
            </div>

            {/* NEW: Visual Category Cards (Lifestyle Style) */}
            <section className="py-8 sm:py-10 bg-white">
                <div className="container mx-auto px-4 sm:px-6">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-12">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 tracking-tight font-playfair-custom">
                                Shop by Collection
                            </h2>
                            <p className="text-gray-500 text-sm sm:text-base">Discover our curated premium collections</p>
                        </div>
                        <Link 
                            href="/categories" 
                            className="text-primary text-sm font-bold tracking-widest uppercase border-b-2 border-primary pb-1 self-start sm:self-auto hover:text-primary/80 transition-colors"
                        >
                            View All Categories
                        </Link>
                    </div>
                    
                    {/* Visual Category Cards - Horizontal scroll on mobile */}
                    <div className="flex overflow-x-auto pb-6 -mx-4 px-4 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-6 snap-x snap-mandatory hide-scrollbar">
                        <div className="min-w-[280px] sm:min-w-0 snap-center">
                            <VisualCategoryCard 
                                title="Men"
                                subtitle="CLASSIC & MODERN"
                                image="https://images.unsplash.com/photo-1488161628813-04466f872be2?q=80&w=1964&auto=format&fit=crop"
                                href="/products?gender=male"
                                badge={genderMinPrices["male"] ? `FROM ₹${genderMinPrices["male"]}` : "NEW"}
                            />
                        </div>
                        <div className="min-w-[280px] sm:min-w-0 snap-center">
                            <VisualCategoryCard 
                                title="Women"
                                subtitle="ELEGANT & CHIC"
                                image="https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=1920&auto=format&fit=crop"
                                href="/products?gender=female"
                                badge={genderMinPrices["female"] ? `FROM ₹${genderMinPrices["female"]}` : "NEW"}
                            />
                        </div>
                        <div className="min-w-[280px] sm:min-w-0 snap-center">
                            <VisualCategoryCard 
                                title="Kids"
                                subtitle="PLAYFUL & CUTE"
                                image="https://images.unsplash.com/photo-1519238263530-99bbe187c909?q=80&w=1961&auto=format&fit=crop"
                                href="/products?gender=child"
                                badge={genderMinPrices["child"] ? `FROM ₹${genderMinPrices["child"]}` : "NEW"}
                            />
                        </div>
                    </div>
                </div>
            </section>

            {/* 3) Deals Section */}
            <section className="py-4 sm:py-6 bg-gradient-to-b from-gray-50/50 to-white">
                <div className="container mx-auto px-4 sm:px-6">
                    <ProductGrid
                        title="Special Deals"
                        subtitle="Amazing offers just for you"
                        products={formattedPromotions}
                        viewAllHref="/products?deals=true"
                        isPromotion={true}
                    />
                </div>
            </section>

            {/* 4) Featured Products (Admin-curated) */}
            {formattedFeaturedProducts.length > 0 && (
                <section className="py-4 sm:py-6">
                    <div className="container mx-auto px-4 sm:px-6">
                        <ProductGrid
                            title="Featured Products"
                            subtitle="Hand-picked just for you"
                            products={formattedFeaturedProducts}
                            viewAllHref="/products?featured=true"
                        />
                    </div>
                </section>
            )}

            {/* 5) Trending Now (Most viewed) */}
            {formattedTrendingProducts.length > 0 && (
                <section className="py-4 sm:py-6 bg-gradient-to-b from-gray-50/50 to-white">
                    <div className="container mx-auto px-4 sm:px-6">
                        <ProductGrid
                            title="Trending Now"
                            subtitle="Popular with customers"
                            products={formattedTrendingProducts}
                            viewAllHref="/products"
                        />
                    </div>
                </section>
            )}

            {/* 6) New Arrivals */}
            <section className="py-4 sm:py-6">
                <div className="container mx-auto px-4 sm:px-6">
                    <ProductGrid
                        title="New Arrivals"
                        subtitle="Latest in our collection"
                        products={formattedNewArrivals}
                        viewAllHref="/products"
                    />
                </div>
            </section>

            {/* NEW: Customer Reviews Section */}
            {topReviews.length > 0 && (
                <section className="py-12 sm:py-16 bg-gray-50/50">
                    <div className="container mx-auto px-4 sm:px-6">
                        <div className="flex flex-col items-center text-center gap-2 mb-10">
                            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                                What Our Customers Say
                            </h2>
                            <p className="text-gray-500 text-sm max-w-xl">
                                Real feedback from people who love our premium costumes
                            </p>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {topReviews.map((review: any) => (
                                <ReviewCard key={review.id} review={review} />
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* 5) Best Sellers */}
            <section className="py-4 sm:py-6 bg-gradient-to-b from-white to-gray-50/50">
                <div className="container mx-auto px-4 sm:px-6">
                    <ProductGrid
                        title="Best Sellers"
                        subtitle="Most loved costumes"
                        products={formattedBestSellers}
                        viewAllHref="/products?sort=popularity"
                    />
                </div>
            </section>

            {/* NEW: Featured Stores Section */}
            {featuredVendors.length > 0 && (
                <section className="py-12 sm:py-16 bg-white border-t border-gray-100">
                    <div className="container mx-auto px-4 sm:px-6">
                        <div className="flex flex-col items-center text-center gap-2 mb-10">
                            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                                Featured Stores
                            </h2>
                            <p className="text-gray-500 text-sm max-w-xl">
                                Discover top costume vendors and their exclusive collections
                            </p>
                        </div>
                        
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-6">
                            {featuredVendors.map((vendor) => (
                                <VendorCard key={vendor.id} vendor={vendor} />
                            ))}
                        </div>
                    </div>
                </section>
            )}

            {/* 6) Trust Badges */}
            <section className="py-4 sm:py-6">
                <TrustBadges />
            </section>

            {/* 7) All Products with Filters - Meesho Style */}
            <section className="py-6 sm:py-8 bg-white border-t border-gray-100">
                <div className="container mx-auto px-4 sm:px-6">
                    <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4">
                        Products For You
                    </h2>
                    <div className="flex gap-6">
                        {/* Left Sidebar - Filters (Desktop Only) */}
                        <aside className="hidden md:block w-56 shrink-0">
                            <div className="sticky top-24 space-y-4">
                                {/* Sort */}
                                <div className="border border-gray-200 rounded-lg p-3 bg-white">
                                    <h3 className="text-sm font-semibold text-gray-900 mb-2">Sort by</h3>
                                    <select className="w-full text-sm border border-gray-200 rounded-md p-2 bg-white">
                                        <option>Relevance</option>
                                        <option>Newest First</option>
                                        <option>Price: Low to High</option>
                                        <option>Price: High to Low</option>
                                    </select>
                                </div>
                                {/* Filters */}
                                <div className="border border-gray-200 rounded-lg p-3 bg-white">
                                    <h3 className="text-sm font-semibold text-gray-900 mb-3">FILTERS</h3>
                                    <p className="text-xs text-gray-500 mb-3">{formattedNewArrivals.length + formattedBestSellers.length}+ Products</p>
                                    <div className="space-y-3">
                                        <div>
                                            <h4 className="text-xs font-medium text-gray-700 mb-2">Category</h4>
                                            <div className="space-y-1.5">
                                                {categories.slice(0, 5).map((cat) => (
                                                    <label key={cat.id} className="flex items-center gap-2 text-xs text-gray-600 cursor-pointer hover:text-primary">
                                                        <input type="checkbox" className="rounded border-gray-300" />
                                                        {cat.name}
                                                    </label>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </aside>
                        
                        {/* Products Grid */}
                        <div className="flex-1">
                            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                                {allProducts.map((product) => (
                                    <ProductCard key={product.id} product={product} />
                                ))}
                            </div>
                            {/* Load More */}
                            <div className="text-center mt-6">
                                <Link
                                    href="/products"
                                    className="inline-flex items-center justify-center px-6 py-2.5 text-sm font-medium text-primary border border-primary rounded-full hover:bg-primary hover:text-white transition-all"
                                >
                                    View All Products
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}
