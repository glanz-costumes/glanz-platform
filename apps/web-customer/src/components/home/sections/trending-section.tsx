import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getTrendingProducts } from "@/services/home";
import { ProductGrid } from "@/components/product-grid";
import { formatProduct } from "@/lib/product-utils";

export async function TrendingSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const products = await getTrendingProducts(supabase, 10);
    const formattedProducts = products.map(formatProduct);

    if (formattedProducts.length === 0) return null;

    return (
        <section className="py-4 sm:py-6 bg-gradient-to-b from-gray-50/50 to-white">
            <div className="container mx-auto px-4 sm:px-6">
                <ProductGrid
                    title="Trending Now"
                    subtitle="Popular with customers"
                    products={formattedProducts}
                    viewAllHref="/products"
                />
            </div>
        </section>
    );
}
