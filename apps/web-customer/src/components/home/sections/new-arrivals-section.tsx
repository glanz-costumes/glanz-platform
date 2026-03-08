import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getNewArrivals } from "@/services/home";
import { ProductGrid } from "@/components/product-grid";
import { formatProduct, formatProductsForListing } from "@/lib/product-utils";

export async function NewArrivalsSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const products = await getNewArrivals(supabase, 8);
    const formattedProducts = formatProductsForListing(products);

    return (
        <section className="py-4 sm:py-6">
            <ProductGrid
                title="New Arrivals"
                subtitle="Latest in our collection"
                products={formattedProducts}
                viewAllHref="/products?sort=newest"
            />
        </section>
    );
}

export function ProductGridSkeleton() {
    return (
        <section className="py-2 sm:py-4">
            <div className="container mx-auto px-4 sm:px-6">
                <div className="flex flex-col items-center text-center gap-2 mb-6 sm:mb-10">
                    <div className="h-8 sm:h-16 w-64 sm:w-96 bg-gray-100 shimmer-premium rounded-xl" />
                    <div className="h-4 w-32 bg-gray-50 shimmer-premium rounded-lg mt-1" />
                </div>
                
                <div className="px-4 sm:px-0">
                    <div className="flex gap-3 sm:gap-6 overflow-hidden pb-4 sm:pb-8">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="min-w-[42%] w-[42%] sm:min-w-[240px] sm:w-[240px] aspect-[3/4] bg-gray-50 shimmer-premium rounded-2xl shrink-0" />
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}
