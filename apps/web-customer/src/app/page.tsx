import { createServerClient, getTopCategories, getProducts } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { HeroCarousel } from "@/components/hero-carousel";
import { CategoryGrid } from "@/components/category-grid";
import { ProductGrid } from "@/components/product-grid";

export default async function Home() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    // Fetch categories and products in parallel
    const [categoriesResult, productsResult] = await Promise.all([
        getTopCategories(supabase, 6),
        getProducts(supabase, { isActive: true }, 8),
    ]);

    const categories = categoriesResult.data || [];
    const newArrivals = productsResult.data || [];

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const formattedProducts = newArrivals.map((p) => ({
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
    }));

    return (
        <main className="min-h-screen bg-[var(--background)]">
            {/* Hero Section */}
            <HeroCarousel />

            {/* Categories Section */}
            <CategoryGrid categories={categories} />

            {/* Featured Section */}
            <ProductGrid
                title="New Arrivals"
                subtitle="Check out the fresh additions to our exclusive collection"
                products={formattedProducts}
            />
        </main>
    );
}
