import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getPromotions } from "@/services/home";
import { ProductGrid } from "@/components/product-grid";
import { formatProduct, formatProductsForListing } from "@/lib/product-utils";
import type { PromotionRow, ProductWithVariants } from "@/types";

export async function PromotionsSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const rawPromotions = await getPromotions(supabase, 8);
    
    const products = rawPromotions
        .map((p: PromotionRow) => p.products)
        .filter((p) => !!p);
        
    const formattedProducts = formatProductsForListing(products);

    return (
        <section className="py-4 sm:py-6 bg-gradient-to-b from-gray-50/50 to-white">
            <ProductGrid
                title="Special Deals"
                subtitle="Amazing offers just for you"
                products={formattedProducts}
                viewAllHref="/products?deals=true"
                isPromotion={true}
            />
        </section>
    );
}
