import { Suspense } from "react";
import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { ProductListing } from "./product-listing";
import type { Metadata } from "next";

const PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://glanzcostumes.com";

export const metadata: Metadata = {
    title: "All Products | Glanz Costumes",
    description: "Browse our full collection of premium costumes and accessories. Filter by category, price, and more.",
    alternates: {
        canonical: "/products",
    },
    openGraph: {
        type: "website",
        title: "All Products | Glanz Costumes",
        description: "Browse our full collection of premium costumes and accessories.",
        url: `${PUBLIC_SITE_URL}/products`,
    },
};

// Import types from centralized types directory
import type { ProductWithRelations, PageProps, FormattedProduct } from "@/types";

    // Import services
import { getProducts, getCategories, parseProductSearchParams } from "@/services";
import { formatProductsForListing } from "@/lib/product-utils";

async function ProductsPageContent({ searchParams }: PageProps) {
    const cookieStore = await cookies();
    const resolvedSearchParams = await searchParams;

    const supabase = createServerClient(cookieStore);

    const productParams = parseProductSearchParams(resolvedSearchParams);

    // Pass promises directly to children for streaming with React.use()
    const productsPromise = getProducts(supabase, productParams).then(res => ({
        ...res,
        products: formatProductsForListing(res.products)
    }));
    
    const categoriesPromise = getCategories(supabase, undefined, undefined, 12, 0, "product_count");

    return (
        <div className="bg-background min-h-screen pb-8">
            <ProductListing
                productsPromise={productsPromise}
                categoriesPromise={categoriesPromise}
                title="Our Collection"
                subtitle="Explore our curated collection of high-quality costumes and premium accessories."
            />
        </div>
    );
}

export default async function ProductsPage({ searchParams }: PageProps) {
    return (
        <Suspense
            fallback={
                <div className="bg-background min-h-screen pb-8">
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
