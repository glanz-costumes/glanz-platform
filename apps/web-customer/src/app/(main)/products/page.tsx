import { Suspense } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getCategories } from "@glanz/supabase-client";
import { ProductListing } from "./product-listing";
import { Product } from "@glanz/contracts";

type ProductWithRelations = Product & {
    categories: { name: string } | null;
    product_variants: {
        id: string;
        stock_quantity: number;
        is_available: boolean;
        price: number;
        compare_at_price: number | null;
        color: string | null;
        size: string | null;
    }[];
};

interface ProductsPageProps {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

async function ProductsPageContent({ searchParams }: ProductsPageProps) {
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

    // Parse URL params for server-side filtering
    const categoryParam = resolvedSearchParams.category;
    const categorySlugs = Array.isArray(categoryParam) ? categoryParam : categoryParam ? [categoryParam] : [];
    const genderParam = resolvedSearchParams.gender;
    const genders = Array.isArray(genderParam) ? genderParam : genderParam ? [genderParam] : [];
    const ageGroupParam = resolvedSearchParams.age_group;
    const ageGroups = Array.isArray(ageGroupParam) ? ageGroupParam : ageGroupParam ? [ageGroupParam] : [];
    const searchQuery = resolvedSearchParams.search as string | undefined;
    const includeOutOfStock = resolvedSearchParams.include_out_of_stock === "true";
    const sortParam =
        (resolvedSearchParams.sort as "newest" | "price_asc" | "price_desc" | "popularity" | "most_viewed") || "newest";
    const minPrice = resolvedSearchParams.min_price ? parseFloat(resolvedSearchParams.min_price as string) : undefined;
    const maxPrice = resolvedSearchParams.max_price ? parseFloat(resolvedSearchParams.max_price as string) : undefined;
    const showDeals = resolvedSearchParams.deals === "true";

    // Resolve category slugs to IDs if provided
    let categoryIds: string[] = [];
    if (categorySlugs.length > 0) {
        const { data: catData } = await supabase.from("categories").select("id").in("slug", categorySlugs);
        if (catData && catData.length > 0) {
            categoryIds = catData.map((c) => c.id);
        }
    }

    // Build products query with all filters applied
    let selectQuery = `*, categories(id, name, slug), product_variants${!includeOutOfStock ? "!inner" : ""}(id, stock_quantity, is_available, price, compare_at_price, color, size)`;

    if (showDeals) {
        selectQuery += ", promotions!inner(id)";
    }

    let productsQuery = supabase
        .from("products")
        .select(selectQuery, { count: "exact" })
        .eq("is_active", true)
        .eq("is_deleted", false);

    if (showDeals) {
        productsQuery = productsQuery.eq("promotions.is_active", true);
    }

    // Apply stock filter at database level
    if (!includeOutOfStock) {
        productsQuery = productsQuery.eq("product_variants.is_available", true).gt("product_variants.stock_quantity", 0);
    }

    // Apply search filter (searches name, description, short_description, and category name)
    if (searchQuery && searchQuery.trim()) {
        // First, find categories matching the search term
        const { data: matchingCategories } = await supabase
            .from("categories")
            .select("id")
            .eq("is_active", true)
            .eq("is_deleted", false)
            .ilike("name", `%${searchQuery}%`);

        const matchingCategoryIds = (matchingCategories || []).map((c) => c.id);

        // Build search filter: text search OR category match
        if (matchingCategoryIds.length > 0) {
            // Search in text fields OR match category
            productsQuery = productsQuery.or(
                `name.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,short_description.ilike.%${searchQuery}%,category_id.in.(${matchingCategoryIds.join(",")})`,
            );
        } else {
            // Just text search
            productsQuery = productsQuery.or(
                `name.ilike.%${searchQuery}%,description.ilike.%${searchQuery}%,short_description.ilike.%${searchQuery}%`,
            );
        }
    }

    // Apply gender filter
    if (genders.length > 0) {
        productsQuery = productsQuery.overlaps("gender", genders);
    }

    // Apply age group filter
    if (ageGroups.length > 0) {
        productsQuery = productsQuery.overlaps("age_group", ageGroups);
    }

    // Apply category filter
    if (categoryIds.length === 1) {
        productsQuery = productsQuery.eq("category_id", categoryIds[0]);
    } else if (categoryIds.length > 1) {
        productsQuery = productsQuery.in("category_id", categoryIds);
    }

    // Apply price filters
    if (minPrice !== undefined) {
        productsQuery = productsQuery.gte("base_price", minPrice);
    }
    if (maxPrice !== undefined) {
        productsQuery = productsQuery.lte("base_price", maxPrice);
    }

    // Apply sorting
    switch (sortParam) {
        case "price_asc":
            productsQuery = productsQuery.order("base_price", { ascending: true });
            break;
        case "price_desc":
            productsQuery = productsQuery.order("base_price", { ascending: false });
            break;
        case "popularity":
            productsQuery = productsQuery.order("order_count", { ascending: false });
            break;
        case "most_viewed":
            productsQuery = productsQuery.order("view_count", { ascending: false });
            break;
        case "newest":
        default:
            productsQuery = productsQuery.order("created_at", { ascending: false });
            break;
    }

    productsQuery = productsQuery.limit(12);

    // Fetch data in parallel
    const [productsQueryResult, categoriesResult] = await Promise.all([
        productsQuery,
        getCategories(supabase, undefined, undefined, 12, 0, "product_count"),
    ]);

    const products = (productsQueryResult.data || []) as unknown as ProductWithRelations[];
    const totalCount = productsQueryResult.count;
    const categories = categoriesResult.data || [];

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const formattedProducts = products.map((p: ProductWithRelations) => {
        const variants = p.product_variants || [];
        const availableVariants = variants.filter(
            (v: { stock_quantity: number; is_available: boolean }) => v.stock_quantity > 0 && v.is_available,
        );
        const hasStock = availableVariants.length > 0;

        // Prepare single variant info if only one variant
        let singleVariant = undefined;
        if (availableVariants.length === 1) {
            const v = availableVariants[0];
            singleVariant = {
                id: v.id,
                price: v.price || p.base_price,
                originalPrice: v.compare_at_price || p.compare_at_price || undefined,
                color: v.color || undefined,
                size: v.size || undefined,
                stock: v.stock_quantity,
            };
        }

        return {
            id: p.id,
            name: p.name,
            price: p.base_price,
            originalPrice: p.compare_at_price || undefined,
            image:
                p.primary_image_url ||
                p.image_urls?.[0] ||
                "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
            category: p.categories?.name || undefined,
            slug: p.slug,
            isNew: new Date(p.created_at) > thirtyDaysAgo,
            inStock: hasStock,
            variantCount: availableVariants.length,
            singleVariant,
        };
    });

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
                initialCategories={categories}
            />
        </div>
    );
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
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
                        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4 md:gap-6">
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
