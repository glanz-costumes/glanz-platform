import { Suspense } from "react";
import { createServerClient, getCategoryBySlug, getSubcategories, getCategories } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getProducts } from "@/services";
import { getFeaturedProducts } from "@/services/home";
import { ProductListing } from "../../products/product-listing";
import { formatProduct, formatProductsForListing } from "@/lib/product-utils";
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

    const productsPromise = getProducts(supabase, {
        categorySlugs,
        limit: 20,
        sort: (resolvedSearchParams?.sort as any) || "newest",
    }).then(async (res) => {
        let products = res.products;
        let totalCount = res.totalCount;
        let nextCursor = res.nextCursor;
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

        return {
            products: formatProductsForListing(products),
            totalCount,
            nextCursor,
            isFallback
        };
    });

    // Pass subcategories or top-level categories to ProductListing
    const categoriesPromise = (hasSubcategories 
        ? Promise.resolve({ data: subcategories || [] })
        : getCategories(supabase, undefined, undefined, 12, 0, "product_count")
    );

    // Banner logic: only show if banner_url exists
    const bannerUrl = (category as any).banner_url;

    return (
        <div className="bg-background min-h-screen pb-8">
            {/* Category Header Section */}
            {bannerUrl ? (
                <div className="relative w-full h-48 sm:h-56 md:h-72 lg:h-80 overflow-hidden bg-gray-100">
                    <Image
                        src={bannerUrl}
                        alt={(category as any).name}
                        fill
                        className="object-cover"
                        priority
                    />

                    {/* Soft Scrim for text visibility on light images */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />

                    <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-8 md:p-12">
                        <div className="container mx-auto">
                            <div className="flex flex-col items-start gap-3 sm:gap-4">
                                <h1 className="relative max-w-[90%] sm:max-w-none">
                                    <span className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-white font-playfair-custom tracking-tight leading-tight [text-shadow:0_4px_12px_rgba(0,0,0,0.5)]">
                                        {(category as any).name}
                                    </span>
                                </h1>
                                
                                {(category as any).description && (
                                    <div className="max-w-xl sm:max-w-2xl md:max-w-3xl mt-1 sm:mt-2">
                                        <p className="text-[10px] sm:text-xs md:text-sm lg:text-base font-medium text-white leading-relaxed [text-shadow:0_2px_8px_rgba(0,0,0,0.4)]">
                                            {(category as any).description}
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="bg-white pt-4 sm:pt-6 pb-2">
                    <div className="container mx-auto px-4 sm:px-6">
                        <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
                            <h1 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-black font-playfair-custom text-gray-900 leading-tight tracking-tight mb-2 sm:mb-3">
                                {(category as any).name}
                            </h1>
                            {(category as any).description && (
                                <p className="text-gray-500 text-xs sm:text-sm md:text-base leading-relaxed max-w-2xl font-medium">
                                    {(category as any).description}
                                </p>
                            )}
                            <div className="w-16 h-0.5 bg-primary/20 rounded-full mt-4 sm:mt-6" />
                        </div>
                    </div>
                </div>
            )}

            {/* Subcategory Chips */}
            {hasSubcategories && (
                <div className="bg-white border-b border-gray-100 sticky top-[56px] z-30">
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

            <div className="mt-2">
                <ProductListing
                    productsPromise={productsPromise}
                    categoriesPromise={categoriesPromise}
                    initialSelectedCategories={category ? [(category as any)] : []}
                    title={(category as any).name}
                    subtitle={(category as any).description || `Discover our ${category.name} collection`}
                    showHeading={false}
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
                                <div key={i} className="animate-pulse bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100">
                                    <div className="aspect-[4/5] bg-gray-100 mb-0"></div>
                                    <div className="p-4 space-y-3">
                                        <div className="h-4 bg-gray-100 rounded w-3/4"></div>
                                        <div className="h-3 bg-gray-100 rounded w-1/2"></div>
                                        <div className="flex justify-between pt-2">
                                            <div className="h-5 bg-gray-100 rounded w-1/4"></div>
                                            <div className="h-5 bg-gray-100 rounded w-1/4"></div>
                                        </div>
                                    </div>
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
