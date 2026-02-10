import { Suspense } from "react";
import { createServerClient, getCategoryBySlug, getSubcategories } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getProducts } from "@/services";
import { getFeaturedProducts } from "@/services/home";
import { ProductListing } from "../../products/product-listing";
import { formatProduct } from "@/lib/product-utils";
import type { PageProps, FormattedProduct } from "@/types";
import Image from "next/image";
import Link from "next/link";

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

    // 2. Fetch subcategories of this category
    const { data: subcategories } = await getSubcategories(supabase, (category as any).id);
    const hasSubcategories = subcategories && subcategories.length > 0;

    // 3. Check if a subcategory filter is active via search params
    const activeSubcategory = resolvedSearchParams?.sub as string | undefined;

    // 4. Determine which category slugs to fetch products for
    let categorySlugs = [slug];
    if (activeSubcategory && subcategories) {
        // Filter to the selected subcategory
        const selectedSub = subcategories.find((s: any) => s.slug === activeSubcategory);
        if (selectedSub) {
            categorySlugs = [(selectedSub as any).slug];
        }
    } else if (hasSubcategories) {
        // Show products from all subcategories + the parent itself
        categorySlugs = [slug, ...subcategories.map((s: any) => s.slug)];
    }

    // 5. Fetch products
    const productsResult = await getProducts(supabase, {
        categorySlugs,
        limit: 20,
        sort: (resolvedSearchParams?.sort as any) || "newest",
    });

    let products = productsResult.products;
    let totalCount = productsResult.totalCount;
    let nextCursor = productsResult.nextCursor;
    let isFallback = false;

    // 6. Fallback Logic: If category is empty, fetch recommendations
    if (products.length === 0) {
        let recommended = await getFeaturedProducts(supabase, 8);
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

    // Banner: use banner_url, fall back to image_url
    const bannerUrl = (category as any).banner_url || (category as any).image_url;

    return (
        <div className="bg-background min-h-screen pb-8">
            {/* Category Banner */}
            {bannerUrl ? (
                <div className="relative w-full h-48 sm:h-56 md:h-72 lg:h-80 overflow-hidden bg-gray-100">
                    <Image
                        src={bannerUrl}
                        alt={(category as any).name}
                        fill
                        className="object-cover"
                        priority
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 md:p-12">
                        <div className="container mx-auto">
                            <span className="text-white/80 font-bold text-[10px] sm:text-xs uppercase tracking-widest">
                                Category
                            </span>
                            <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white font-playfair-custom mt-1">
                                {(category as any).name}
                            </h1>
                            {(category as any).description && (
                                <p className="text-white/80 text-sm sm:text-base leading-relaxed mt-2 max-w-2xl line-clamp-2">
                                    {(category as any).description}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                /* Gradient fallback when no banner */
                <div className="relative w-full bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border-b border-gray-100">
                    <div className="container mx-auto px-6 py-8 sm:py-12">
                        <div className="flex flex-col gap-2 max-w-3xl">
                            <span className="text-primary font-bold text-xs sm:text-sm uppercase tracking-widest">
                                Category
                            </span>
                            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-gray-900 font-playfair-custom">
                                {(category as any).name}
                            </h1>
                            {(category as any).description && (
                                <p className="text-gray-500 text-sm sm:text-base leading-relaxed mt-2">
                                    {(category as any).description}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Subcategory Chips */}
            {hasSubcategories && (
                <div className="bg-white border-b border-gray-100 sticky top-[56px] z-20">
                    <div className="container mx-auto px-4 sm:px-6">
                        <div className="flex items-center gap-2 py-3 overflow-x-auto scrollbar-hide">
                            {/* "All" chip */}
                            <Link
                                href={`/category/${slug}`}
                                className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                    !activeSubcategory
                                        ? "bg-primary text-white shadow-sm"
                                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                }`}
                            >
                                All
                            </Link>

                            {subcategories!.map((sub: any) => (
                                <Link
                                    key={sub.id}
                                    href={`/category/${slug}?sub=${sub.slug}`}
                                    className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                        activeSubcategory === sub.slug
                                            ? "bg-primary text-white shadow-sm"
                                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                    }`}
                                >
                                    {sub.name}
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* Product Count + Active Filter Info */}
            <div className="container mx-auto px-4 sm:px-6 mt-4">
                <div className="flex items-center gap-2 mb-2">
                    <span className="px-3 py-1 bg-gray-100 rounded-full text-[10px] font-bold text-gray-600 uppercase">
                        {totalCount} Products
                    </span>
                    {activeSubcategory && subcategories && (
                        <span className="text-sm text-gray-500">
                            in{" "}
                            <span className="font-medium text-gray-700">
                                {subcategories.find((s: any) => s.slug === activeSubcategory)?.name || activeSubcategory}
                            </span>
                        </span>
                    )}
                </div>
            </div>

            <div className="mt-2">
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
                    {/* Banner skeleton */}
                    <div className="w-full h-48 sm:h-56 md:h-72 bg-gray-100 animate-pulse" />
                    {/* Chips skeleton */}
                    <div className="bg-white border-b border-gray-100">
                        <div className="container mx-auto px-6 py-3 flex gap-2">
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="h-9 w-24 rounded-full bg-gray-100 animate-pulse" />
                            ))}
                        </div>
                    </div>
                    {/* Product grid skeleton */}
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
