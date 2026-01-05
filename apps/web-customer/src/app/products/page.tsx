import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getCategories } from "@glanz/supabase-client";
import { ProductListing } from "./product-listing";

export default async function ProductsPage() {
    const cookieStore = await cookies();

    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
            setAll(cookiesToSet) {
                try {
                    cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
                } catch {
                    // Ignored
                }
            },
        },
    });

    // Note: Initial server-side render just loads the first 10 products ordered by newest.
    // Client-side ProductListing component handles all filters via the /api/products endpoint.

    // 2. Fetch Data in Parallel
    // 2. Fetch Data in Parallel
    // Fetch products with variants for stock checking
    // Fetch products with database-level stock filtering for correct pagination
    const [productsQueryResult, categoriesResult] = await Promise.all([
        supabase
            .from("products")
            .select("*, categories(id, name, slug), product_variants(id, stock_quantity, is_available)", { count: "exact" })
            .eq("is_active", true)
            .gt("total_stock", 0) // Database-level filter: only in-stock products
            .order("created_at", { ascending: false })
            .limit(10),
        getCategories(supabase, undefined, undefined, 6, 0, "product_count"),
    ]);

    const products = productsQueryResult.data || [];
    const totalCount = productsQueryResult.count;
    const categories = categoriesResult.data || [];

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const formattedProducts = products.map((p: any) => {
        const variants = p.product_variants || [];
        const hasStock = variants.some((v: any) => v.stock_quantity > 0 && v.is_available);

        return {
            id: p.id,
            name: p.name,
            price: p.base_price,
            originalPrice: p.compare_at_price || undefined,
            image:
                p.primary_image_url ||
                p.image_urls?.[0] ||
                "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
            category: p.categories?.name || undefined,
            slug: p.slug,
            isNew: new Date(p.created_at) > thirtyDaysAgo,
            inStock: hasStock,
        };
    });

    return (
        <div className="bg-gray-50 min-h-screen pb-8">
            {/* Header / Title Area */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-6 py-6">
                    <h1 className="text-2xl md:text-5xl font-bold text-gray-900 mb-2">All Products</h1>
                    <p className="text-gray-500 text-sm md:text-lg">
                        Discover our premium collection of fashion and accessories.
                    </p>
                </div>
            </div>

            <ProductListing
                products={formattedProducts}
                totalCount={totalCount ?? undefined}
                initialCategories={categories}
            />
        </div>
    );
}
