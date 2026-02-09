import { Suspense } from "react";
import { createServerClient, getCategoryBySlug } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getProducts } from "@/services";
import { getFeaturedProducts } from "@/services/home";
import { ProductListing } from "../../products/product-listing";
import { formatProduct } from "@/lib/product-utils";
import type { PageProps, FormattedProduct } from "@/types";

interface CategoryPageProps {
    params: Promise<{ slug: string }>;
    searchParams: PageProps["searchParams"];
}

async function CategoryPageContent({ params, searchParams }: CategoryPageProps) {
    const cookieStore = await cookies();
    const { slug } = await params;
    const resolvedSearchParams = await searchParams;

    const supabase = createServerClient(cookieStore);

    // 1. Fetch category details
    const { data: category } = await getCategoryBySlug(supabase, slug);
    if (!category) {
        notFound();
    }

    // 2. Fetch products for this category
    // We override the category filter to only show this category
    const productsResult = await getProducts(supabase, {
        categorySlugs: [slug],
        limit: 20,
        sort: (resolvedSearchParams?.sort as any) || "newest",
    });

    let products = productsResult.products;
    let totalCount = productsResult.totalCount;
    let nextCursor = productsResult.nextCursor;
    let isFallback = false;

    // 3. Fallback Logic: If category is empty, fetch recommendations
    if (products.length === 0) {
        // Try featured first
        let recommended = await getFeaturedProducts(supabase, 8);
        
        // If no featured, just get newest products generally
        if (recommended.length === 0) {
            const newest = await getProducts(supabase, { limit: 8 });
            recommended = newest.products as any;
        }
        
        products = recommended as any;
        totalCount = recommended.length;
        nextCursor = null;
        isFallback = true;
    }

    const formattedProducts: FormattedProduct[] = products.map(formatProduct as any);

    return (
        <div className="bg-background min-h-screen pb-8">
            {/* Category Header */}
            <div className="bg-white border-b border-gray-100">
                <div className="container mx-auto px-6 py-8 sm:py-12">
                    <div className="flex flex-col gap-2 max-w-3xl">
                        <span className="text-primary font-bold text-xs sm:text-sm uppercase tracking-widest">
                            Category
                        </span>
                        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 font-playfair-custom">
                            {category.name}
                        </h1>
                        {category.description && (
                            <p className="text-gray-500 text-sm sm:text-base leading-relaxed mt-2">
                                {category.description}
                            </p>
                        )}
                        <div className="flex items-center gap-2 mt-4">
                            <span className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-bold text-gray-600 uppercase">
                                {productsResult.totalCount} Products
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="mt-4">
                <ProductListing
                    products={formattedProducts}
                    totalCount={totalCount ?? undefined}
                    nextCursor={nextCursor ?? undefined}
                    initialCategories={[category as any]}
                    isFallback={isFallback}
                />
            </div>
        </div>
    );
}

export default async function CategoryPage({ params, searchParams }: CategoryPageProps) {
    return (
        <Suspense
            fallback={
                <div className="bg-background min-h-screen pb-8">
                    <div className="bg-white border-b border-gray-100">
                        <div className="container mx-auto px-6 py-12">
                            <div className="animate-pulse flex flex-col gap-4">
                                <div className="h-4 bg-gray-100 rounded w-20"></div>
                                <div className="h-10 bg-gray-100 rounded w-1/3"></div>
                                <div className="h-4 bg-gray-100 rounded w-2/3"></div>
                            </div>
                        </div>
                    </div>
                    <div className="container mx-auto px-6 py-4">
                        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
                            {[...Array(8)].map((_, i) => (
                                <div key={i} className="animate-pulse">
                                    <div className="aspect-[4/5] bg-gray-100 rounded-3xl mb-4"></div>
                                    <div className="h-4 bg-gray-100 rounded w-1/3 mb-2"></div>
                                    <div className="h-4 bg-gray-100 rounded w-2/3"></div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            }
        >
            <CategoryPageContent params={params} searchParams={searchParams} />
        </Suspense>
    );
}
