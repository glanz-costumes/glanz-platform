import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getFeaturedProducts } from "@/services/home";
import { ProductGrid } from "@/components/product-grid";
import { formatProduct } from "@/lib/product-utils";

export async function FeaturedProductsSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const products = await getFeaturedProducts(supabase, 10);
    const formattedProducts = products.map(formatProduct);

    if (formattedProducts.length === 0) return null;

    return (
        <section className="py-4 sm:py-6">
            <div className="container mx-auto px-4 sm:px-6">
                <ProductGrid
                    title="Featured Products"
                    subtitle="Hand-picked just for you"
                    products={formattedProducts}
                    viewAllHref="/products?featured=true"
                />
            </div>
        </section>
    );
}
