import { HeroCarousel } from "@/components/hero-carousel";
import { CategoryGrid } from "@/components/category-grid";
import { ProductGrid } from "@/components/product-grid";

async function getBanners() {
    try {
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        const res = await fetch(`${baseUrl}/api/banners`, {
            cache: "no-store", // For development, use "force-cache" in production
        });
        if (!res.ok) return { banners: [] };
        const data = await res.json();
        return data;
    } catch (error) {
        console.error("Error fetching banners:", error);
        return { banners: [] };
    }
}

async function getCategories() {
    try {
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        const res = await fetch(`${baseUrl}/api/categories?parent_id=null&include_product_count=true`, {
            cache: "no-store",
        });
        if (!res.ok) {
            console.error("Categories API error:", res.status, res.statusText);
            const errorData = await res.json().catch(() => ({}));
            console.error("Error details:", errorData);
            return { categories: [] };
        }
        const data = await res.json();
        console.log("Categories fetched:", data.categories?.length || 0, "categories");
        return data;
    } catch (error) {
        console.error("Error fetching categories:", error);
        return { categories: [] };
    }
}

async function getFeaturedProducts() {
    try {
        const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        const res = await fetch(`${baseUrl}/api/products?featured=true&limit=8`, {
            cache: "no-store",
        });
        if (!res.ok) return { products: [] };
        const data = await res.json();
        return data;
    } catch (error) {
        console.error("Error fetching featured products:", error);
        return { products: [] };
    }
}

export default async function Home() {
    // Fetch data in parallel
    const [bannersData, categoriesData, productsData] = await Promise.all([
        getBanners(),
        getCategories(),
        getFeaturedProducts(),
    ]);

    // Transform banners to match HeroCarousel interface
    const banners = bannersData.banners?.map((b: any) => ({
        id: b.id,
        title: b.title,
        subtitle: b.subtitle,
        image: b.image || b.mobileImage || "",
        mobileImage: b.mobileImage || b.image || "",
    })) || [];

    // Transform categories to match CategoryGrid interface
    const categories = categoriesData.categories?.map((c: any) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        image: c.image || c.image_url || "",
        productCount: c.productCount,
    })) || [];

    // Debug: Log categories for troubleshooting
    if (categories.length === 0) {
        console.warn("No categories found on home page. Categories data:", categoriesData);
        console.warn("This could mean:");
        console.warn("1. No categories exist with is_active = true and parent_id = null");
        console.warn("2. RLS policy is blocking access");
        console.warn("3. API endpoint is not working correctly");
    } else {
        console.log(`✅ Displaying ${categories.length} categories on home page`);
    }

    // Transform products to match ProductCard interface
    const products = productsData.products?.map((p: any) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        originalPrice: p.originalPrice,
        image: p.image || "",
        category: p.category?.name || "",
        slug: p.slug,
        isNew: false, // You can determine this based on createdAt if needed
    })) || [];

    return (
        <main className="min-h-screen bg-[var(--background)]">
            {/* Hero Section */}
            <HeroCarousel banners={banners} />

            {/* Categories Section */}
            <CategoryGrid categories={categories} />

            {/* Featured Section */}
            <ProductGrid
                title="New Arrivals"
                subtitle="Check out the fresh additions to our exclusive collection"
                products={products}
            />
        </main>
    );
}
