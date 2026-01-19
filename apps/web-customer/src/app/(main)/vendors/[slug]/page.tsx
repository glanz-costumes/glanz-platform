import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getVendorBySlug } from "@glanz/supabase-client";
import { Product } from "@/components/product-card";
import { VendorContent } from "./vendor-content";
import Image from "next/image";

type Props = {
    params: Promise<{ slug: string }>;
};

const LIMIT = 8;

export default async function VendorStorePage({ params }: Props) {
    const { slug } = await params;

    if (!slug) {
        notFound();
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    // Fetch vendor details
    const { data: vendor, error: vendorError } = await getVendorBySlug(supabase, slug);

    if (vendorError || !vendor) {
        console.error("Error fetching vendor:", vendorError);
        notFound();
    }

    // Fetch initial products with variants and categories (first 8)
    const productsResult = await supabase
        .from("products")
        .select(
            "*, categories(id, name, slug), product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size)",
        )
        .eq("vendor_id", vendor.id)
        .eq("is_active", true)
        .eq("is_deleted", false)
        .order("order_count", { ascending: false })
        .limit(LIMIT);

    const products = productsResult.data || [];

    // Get total product count
    const { count: totalProducts } = await supabase
        .from("products")
        .select("*", { count: "exact", head: true })
        .eq("vendor_id", vendor.id)
        .eq("is_active", true)
        .eq("is_deleted", false);

    // Get unique category IDs from ALL products (not just first page)
    const { data: allProductCategories } = await supabase
        .from("products")
        .select("category_id")
        .eq("vendor_id", vendor.id)
        .eq("is_active", true)
        .eq("is_deleted", false);

    const categoryIds = Array.from(new Set((allProductCategories || []).map((p) => p.category_id).filter(Boolean)));

    // Fetch initial categories (first 10)
    const CATEGORY_LIMIT = 10;
    const categoriesResult =
        categoryIds.length > 0
            ? await supabase
                  .from("categories")
                  .select("id, name, slug, image_url, description, is_active, is_deleted, created_at, updated_at")
                  .in("id", categoryIds)
                  .eq("is_active", true)
                  .eq("is_deleted", false)
                  .limit(CATEGORY_LIMIT)
            : { data: [] };

    const categories = categoriesResult.data || [];

    // Format products for ProductCard component
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    interface ProductVariant {
        id: string;
        stock_quantity: number;
        is_available: boolean;
        price: number | null;
        compare_at_price: number | null;
        color: string | null;
        size: string | null;
    }

    interface ProductData {
        id: string;
        name: string;
        base_price: number;
        compare_at_price: number | null;
        primary_image_url: string | null;
        image_urls: string[] | null;
        slug: string;
        created_at: string;
        product_variants: ProductVariant[];
        categories: { id: string; name: string; slug: string } | null;
    }

    const formattedProducts: Product[] = products.map((p: ProductData) => {
        const variants = p.product_variants || [];
        const availableVariants = variants.filter((v: ProductVariant) => v.stock_quantity > 0 && v.is_available);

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
            inStock: availableVariants.length > 0,
            variantCount: availableVariants.length,
            singleVariant,
        };
    });

    // Format categories
    const formattedCategories = categories.map((cat) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        image_url:
            cat.image_url ||
            "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
        description: cat.description || undefined,
        parent_id: undefined,
        event_type: undefined,
        is_active: cat.is_active ?? true,
        is_deleted: cat.is_deleted ?? false,
        created_at: cat.created_at || new Date().toISOString(),
        updated_at: cat.updated_at || new Date().toISOString(),
    }));

    return (
        <div className="bg-background min-h-screen pb-20 lg:pb-0">
            {/* Vendor Banner */}
            {vendor.banner_url && (
                <div className="w-full h-32 sm:h-48 md:h-64 relative bg-gray-200">
                    <Image
                        src={vendor.banner_url}
                        alt={`${vendor.store_name} banner`}
                        fill
                        className="object-cover"
                        priority
                    />
                </div>
            )}

            {/* Vendor Header */}
            <div className="bg-background border-b border-gray-100">
                <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
                    {/* Mobile Layout */}
                    <div className="flex flex-col items-center text-center sm:hidden">
                        {/* Vendor Logo */}
                        <div className="w-20 h-20 rounded-xl border border-gray-200 overflow-hidden bg-background shadow-sm mb-3">
                            {vendor.logo_url ? (
                                <Image
                                    src={vendor.logo_url}
                                    alt={vendor.store_name}
                                    width={180}
                                    height={180}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-gray-100 to-gray-200">
                                    <span className="text-2xl font-bold text-(--primary)">
                                        {vendor.store_name.charAt(0).toUpperCase()}
                                    </span>
                                </div>
                            )}
                        </div>
                        <h1 className="text-xl font-bold text-gray-900 mb-1">{vendor.store_name}</h1>
                        {vendor.city && vendor.state && (
                            <p className="text-gray-500 text-xs mb-2">
                                {vendor.city}, {vendor.state}
                            </p>
                        )}
                        {/* Stats Row */}
                        <div className="flex items-center gap-3 text-xs">
                            {(totalProducts || 0) > 0 && (
                                <span className="px-2 py-1 bg-gray-100 rounded-full text-gray-600 font-medium">
                                    {totalProducts} products
                                </span>
                            )}
                            {vendor.rating_average > 0 && (
                                <span className="flex items-center gap-1 px-2 py-1 bg-yellow-50 rounded-full text-yellow-700 font-medium">
                                    <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20">
                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                    </svg>
                                    {vendor.rating_average.toFixed(1)}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Desktop Layout */}
                    <div className="hidden sm:flex items-center gap-5">
                        {/* Vendor Logo */}
                        <div className="w-20 h-20 lg:w-24 lg:h-24 rounded-xl border border-gray-200 overflow-hidden bg-background shadow-sm shrink-0">
                            {vendor.logo_url ? (
                                <Image
                                    src={vendor.logo_url}
                                    alt={vendor.store_name}
                                    width={96}
                                    height={96}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-gray-100 to-gray-200">
                                    <span className="text-3xl font-bold text-(--primary)">
                                        {vendor.store_name.charAt(0).toUpperCase()}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Vendor Info */}
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-1">
                                <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 truncate">
                                    {vendor.store_name}
                                </h1>
                                {vendor.rating_average > 0 && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 bg-yellow-50 rounded-full text-yellow-700 text-sm font-medium shrink-0">
                                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 20 20">
                                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                        </svg>
                                        {vendor.rating_average.toFixed(1)}
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-4 text-sm text-gray-500">
                                {vendor.city && vendor.state && (
                                    <span className="flex items-center gap-1">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={1.5}
                                                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                            />
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={1.5}
                                                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                            />
                                        </svg>
                                        {vendor.city}, {vendor.state}
                                    </span>
                                )}
                                {(totalProducts || 0) > 0 && (
                                    <span className="flex items-center gap-1">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={1.5}
                                                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                                            />
                                        </svg>
                                        {totalProducts} Products
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Vendor Content with Infinite Scroll */}
            <VendorContent
                vendorId={vendor.id}
                initialProducts={formattedProducts}
                initialCategories={formattedCategories}
                totalProducts={totalProducts || 0}
            />
        </div>
    );
}
