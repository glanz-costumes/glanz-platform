import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { getNewArrivals } from "@/services/home";
import { ProductGrid } from "@/components/product-grid";
import { formatProduct } from "@/lib/product-utils";

export async function NewArrivalsSection() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const products = await getNewArrivals(supabase, 8);
    const formattedProducts = products.map(formatProduct);

    return (
        <section className="py-4 sm:py-6">
            <div className="container mx-auto px-4 sm:px-6">
                <ProductGrid
                    title="New Arrivals"
                    subtitle="Latest in our collection"
                    products={formattedProducts}
                    viewAllHref="/products"
                />
            </div>
        </section>
    );
}

export function ProductGridSkeleton() {
    return (
        <section className="py-4 sm:py-6">
            <div className="container mx-auto px-4 sm:px-6">
                <div className="flex justify-between items-center mb-6">
                    <div className="space-y-2">
                        <div className="h-8 w-48 bg-gray-200 animate-pulse rounded" />
                        <div className="h-4 w-32 bg-gray-100 animate-pulse rounded" />
                    </div>
                    <div className="h-6 w-16 bg-gray-200 animate-pulse rounded" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                        <div key={i} className="aspect-[3/4] bg-gray-100 animate-pulse rounded-2xl" />
                    ))}
                </div>
            </div>
        </section>
    );
}
