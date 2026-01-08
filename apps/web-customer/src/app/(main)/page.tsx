import { createServerClient, getTopCategories } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { HeroBanner, type HeroBannerData } from "@/components/home/hero-banner";
import { MobileCategorySection } from "@/components/home/mobile-category-section";
import { MobileTopSellersSection } from "@/components/home/mobile-top-sellers-section";
import { TrustBadges } from "@/components/trust-badges";
import { CategoryGrid } from "@/components/category-grid";
import { ProductGrid } from "@/components/product-grid";
import { PromotionalBanner } from "@/components/promotional-banner";
import { NewsletterSection } from "@/components/newsletter-section";

export default async function Home() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const now = new Date().toISOString();

    // Fetch categories, products, and banners in parallel
    // Products filtered by total_stock > 0 at database level for only in-stock items
    const [categoriesResult, newArrivalsResult, bestSellersResult, bannersResult] = await Promise.all([
        getTopCategories(supabase, 8),
        supabase
            .from("products")
            .select(
                "*, categories(id, name, slug), product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color, size)"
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
                "*, categories(id, name, slug), product_variants!inner(id, stock_quantity, is_available, price, compare_at_price, color, size)"
            )
            .eq("is_active", true)
            .eq("is_deleted", false)
            .eq("product_variants.is_available", true)
            .gt("product_variants.stock_quantity", 0)
            .order("created_at", { ascending: false })
            .limit(8),
        supabase
            .from("banners")
            .select("*")
            .eq("is_active", true)
            .is("vendor_id", null)
            .or(`starts_at.is.null,starts_at.lte.${now}`)
            .or(`ends_at.is.null,ends_at.gt.${now}`)
            .order("position", { ascending: true }),
    ]);

    const categories = categoriesResult.data || [];
    const newArrivals = newArrivalsResult.data || [];
    const bestSellers = bestSellersResult.data || [];
    const rawBanners = bannersResult.data || [];

    // Map banners to component format
    const banners: HeroBannerData[] = rawBanners.map((b: any) => {
        // Build CTA link based on link_type
        let ctaLink = "/products"; // default
        if (b.link_type === "category" && b.category_id) {
            // Link to category - using ID for now (can be enhanced with slug lookup)
            ctaLink = `/categories?category=${b.category_id}`;
        } else if (b.link_type === "product" && b.product_id) {
            // Link to product - using ID for now (can be enhanced with slug lookup)
            ctaLink = `/products?id=${b.product_id}`;
        } else if (b.link_type === "vendor" && b.vendor_id) {
            // Link to vendor - using ID for now (can be enhanced with slug lookup)
            ctaLink = `/vendors?id=${b.vendor_id}`;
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
            ctaText: b.button_text || "Shop now",
            ctaLink,
            badge: undefined, // Badge field not in database schema yet
        };
    });

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const formatProduct = (p: any) => {
        const variants = p.product_variants || [];
        const availableVariants = variants.filter(
            (v: { stock_quantity: number; is_available: boolean }) => v.stock_quantity > 0 && v.is_available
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
            category: "New Arrival",
            slug: p.slug,
            isNew: new Date(p.created_at) > thirtyDaysAgo,
            inStock: availableVariants.length > 0,
            variantCount: availableVariants.length,
            singleVariant,
        };
    };

    const formattedNewArrivals = newArrivals.map(formatProduct);
    const formattedBestSellers = bestSellers.map(formatProduct);

    return (
        <main className="min-h-screen bg-white pb-20 lg:pb-0 pt-[36px] lg:pt-0">
            {/* Hero Section - Premium Sales-Optimized Banner */}
            <HeroBanner banners={banners} />

            {/* Mobile: Category Section - Horizontal Scroll */}
            <div className="lg:hidden">
                <MobileCategorySection categories={categories} />
            </div>

            {/* Mobile: Top Sellers Section */}
            <div className="lg:hidden">
                <MobileTopSellersSection title="Top Sellers" products={formattedBestSellers} location="Kerala" />
            </div>

            {/* Mobile: Trust Section - "Why Choose Us" */}
            <div className="lg:hidden">
                <TrustBadges title="Why Choose Us" showTitle={true} />
            </div>

            {/* Desktop: Trust Badges (without title) */}
            <div className="hidden lg:block">
                <TrustBadges />
            </div>

            {/* Desktop: Categories Section */}
            <div className="hidden lg:block">
                <CategoryGrid categories={categories} />
            </div>

            {/* Desktop: New Arrivals Section */}
            <div className="hidden lg:block">
                <ProductGrid
                    title="New Arrivals"
                    subtitle="Discover the latest additions to our exclusive costume collection"
                    products={formattedNewArrivals}
                    viewAllHref="/products"
                    viewAllLabel="View All New Arrivals"
                />
            </div>

            {/* Desktop: Promotional Banner */}
            {formattedNewArrivals.length > 0 && (
                <div className="hidden lg:block">
                    <section className="py-12 md:py-20 bg-white">
                        <div className="container mx-auto px-6">
                            <PromotionalBanner
                                image={formattedNewArrivals[0]?.image || "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=1920&auto=format&fit=crop"}
                                title="Exclusive Costume Collection"
                                subtitle="Premium quality costumes for every occasion"
                                ctaText="Explore Collection"
                                ctaLink="/products"
                                position="left"
                            />
                        </div>
                    </section>
                </div>
            )}

            {/* Desktop: Best Sellers Section */}
            <div className="hidden lg:block">
                <ProductGrid
                    title="Best Sellers"
                    subtitle="Our most loved costumes, handpicked for you"
                    products={formattedBestSellers}
                    viewAllHref="/products?sort=popular"
                    viewAllLabel="View All Best Sellers"
                />
            </div>

            {/* Desktop: Newsletter Section */}
            <div className="hidden lg:block">
                <NewsletterSection />
            </div>
        </main>
    );
}
