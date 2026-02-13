import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getBestSellers } from "@/services/home";
import { ProductGrid } from "@/components/product-grid";
import { formatProduct, formatProductsForListing } from "@/lib/product-utils";

export async function BestSellersSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const products = await getBestSellers(supabase, 8);
    const formattedProducts = formatProductsForListing(products);

    return (
        <section className="py-4 sm:py-6 bg-gradient-to-b from-white to-gray-50/50">
            <ProductGrid
                title="Best Sellers"
                subtitle="Most loved costumes"
                products={formattedProducts}
                viewAllHref="/products?sort=popularity"
            />
        </section>
    );
}
