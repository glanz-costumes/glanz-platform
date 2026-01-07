import { createServerClient, getTopCategories } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { HeroCarousel, type Banner } from "@/components/hero-carousel";
import { CategoryGrid } from "@/components/category-grid";
import { ProductGrid } from "@/components/product-grid";

export default async function Home() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const now = new Date().toISOString();

    // Fetch categories, products, and banners in parallel
    // Products filtered by total_stock > 0 at database level for only in-stock items
    const [categoriesResult, productsQueryResult, bannersResult] = await Promise.all([
        getTopCategories(supabase, 6),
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
    const newArrivals = productsQueryResult.data || [];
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

    const formattedProducts = newArrivals.map((p) => {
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
    });

    return (
        <main className="min-h-screen bg-background">
            {/* Hero Section */}
            <HeroCarousel banners={banners} />

            {/* Categories Section */}
            <CategoryGrid categories={categories} />

            {/* Featured Section */}
            <ProductGrid
                title="New Arrivals"
                subtitle="Check out the fresh additions to our exclusive collection"
                products={formattedProducts}
                viewAllHref="/products"
            />
        </main>
    );
}
