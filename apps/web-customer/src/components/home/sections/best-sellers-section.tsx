import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getBestSellers } from "@/services/home";
import { ProductGrid } from "@/components/product-grid";
import { formatProduct } from "@/lib/product-utils";

export async function BestSellersSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const products = await getBestSellers(supabase, 8);
    const formattedProducts = products.map(formatProduct);

    return (
        <section className="py-4 sm:py-6 bg-gradient-to-b from-white to-gray-50/50">
            <div className="container mx-auto px-4 sm:px-6">
                <ProductGrid
                    title="Best Sellers"
                    subtitle="Most loved costumes"
                    products={formattedProducts}
                    viewAllHref="/products?sort=popularity"
                />
            </div>
        </section>
    );
}
