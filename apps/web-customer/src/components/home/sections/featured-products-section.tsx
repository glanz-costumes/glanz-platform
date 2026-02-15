import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getFeaturedProducts } from "@/services/home";
import { ProductGrid } from "@/components/product-grid";
import { formatProduct, formatProductsForListing } from "@/lib/product-utils";

export async function FeaturedProductsSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const products = await getFeaturedProducts(supabase, 10);
    const formattedProducts = formatProductsForListing(products);

    if (formattedProducts.length === 0) return null;

    return (
        <section className="py-8 sm:py-12">
            <ProductGrid
                title="Featured Products"
                subtitle="Hand-picked just for you"
                products={formattedProducts}
                viewAllHref="/products?featured=true"
            />
        </section>
    );
}
