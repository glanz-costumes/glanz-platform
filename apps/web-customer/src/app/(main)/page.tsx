import { createServerClient, getTopCategories } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { HeroCarousel, type Banner } from "@/components/hero-carousel";
import { CategoryIconsRow } from "@/components/category-icons-row";
import { LifestylePromotionalBanner } from "@/components/lifestyle-promotional-banner";
import { TopDealsSection } from "@/components/top-deals-section";
import { ProductGrid } from "@/components/product-grid";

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
    const banners: Banner[] = rawBanners.map((b) => ({
        id: b.id,
        image: b.image_url,
        mobileImage: b.mobile_image_url,
        title: b.title,
        subtitle: b.subtitle,
    }));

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
        <main className="min-h-screen bg-white">
            {/* Category Icons Row - Mobile First (Lifestyle Style) */}
            <CategoryIconsRow categories={categories} />

            {/* Promotional Banner - Lifestyle Style */}
            <LifestylePromotionalBanner text="Costumes Min. 30% Off + Extra 5% Off" href="/products?discount=true" />

            {/* Hero Carousel */}
            <HeroCarousel banners={banners} />

            {/* Top Deals Section - Lifestyle Style */}
            <TopDealsSection products={formattedBestSellers.slice(0, 10)} title="Top Deals" />

            {/* New Arrivals Section */}
            <ProductGrid
                title="New Arrivals"
                subtitle="Discover the latest additions to our exclusive costume collection"
                products={formattedNewArrivals}
                viewAllHref="/products"
                viewAllLabel="View All New Arrivals"
            />

            {/* Best Sellers Section */}
            <ProductGrid
                title="Best Sellers"
                subtitle="Our most loved costumes, handpicked for you"
                products={formattedBestSellers}
                viewAllHref="/products?sort=popular"
                viewAllLabel="View All Best Sellers"
            />
        </main>
    );
}
