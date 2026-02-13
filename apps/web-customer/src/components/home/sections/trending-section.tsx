import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getTrendingProducts } from "@/services/home";
import { ProductGrid } from "@/components/product-grid";
import { formatProduct, formatProductsForListing } from "@/lib/product-utils";

export async function TrendingSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const products = await getTrendingProducts(supabase, 10);
    const formattedProducts = formatProductsForListing(products);

    if (formattedProducts.length === 0) return null;

    return (
        <section className="py-4 sm:py-6 bg-gradient-to-b from-gray-50/50 to-white">
            <ProductGrid
                title="Trending Now"
                subtitle="Popular with customers"
                products={formattedProducts}
                viewAllHref="/products"
            />
        </section>
    );
}
