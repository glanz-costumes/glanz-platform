import { Suspense } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { ProductListing } from "./product-listing";

// Import types from centralized types directory
import type { ProductWithRelations, PageProps, FormattedProduct } from "@/types";

// Import services
import { getProducts, getCategories, parseProductSearchParams } from "@/services";
import { formatProduct } from "@/lib/product-utils";

async function ProductsPageContent({ searchParams }: PageProps) {
    const cookieStore = await cookies();
    const resolvedSearchParams = await searchParams;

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

    // Parse URL params using service helper
    const productParams = parseProductSearchParams(resolvedSearchParams);

    // Fetch products and categories using services
    const [productsResult, categoriesResult] = await Promise.all([
        getProducts(supabase, productParams),
        getCategories(supabase, undefined, undefined, 12, 0, "product_count"),
    ]);

    const products = productsResult.products;
    const totalCount = productsResult.totalCount;
    const nextCursor = productsResult.nextCursor;
    const categories = categoriesResult.data || [];

    const formattedProducts: FormattedProduct[] = products.map(formatProduct as any);

    return (
        <div className="bg-background min-h-screen pb-8">
            {/* Header / Title Area */}
            <div className="bg-background border-b border-gray-200">
                <div className="container mx-auto px-6 py-6">
                    <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-semibold mb-1 sm:mb-2 text-gray-900">
                        All Products
                    </h1>
                    <p className="text-gray-600 text-xs sm:text-sm md:text-base">
                        Discover our premium collection of fashion and accessories.
                    </p>
                </div>
            </div>

            <ProductListing
                products={formattedProducts}
                totalCount={totalCount ?? undefined}
                nextCursor={nextCursor ?? undefined}
                initialCategories={categories}
            />
        </div>
    );
}

export default async function ProductsPage({ searchParams }: PageProps) {
    return (
        <Suspense
            fallback={
                <div className="bg-background min-h-screen pb-8">
                    <div className="bg-background border-b border-gray-200">
                        <div className="container mx-auto px-6 py-6">
                            <div className="animate-pulse">
                                <div className="h-8 bg-gray-200 rounded w-1/4 mb-2"></div>
                                <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                            </div>
                        </div>
                    </div>
                    <div className="container mx-auto px-6 py-4">
                        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                            {[...Array(6)].map((_, i) => (
                                <div key={i} className="animate-pulse">
                                    <div className="aspect-3/4 bg-gray-200 rounded-2xl mb-4"></div>
                                    <div className="h-4 bg-gray-200 rounded w-1/3 mb-2"></div>
                                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            }
        >
            <ProductsPageContent searchParams={searchParams} />
        </Suspense>
    );
}
