import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getVendorBySlug, getVendorProducts } from "@glanz/supabase-client";
import { getCategories } from "@glanz/supabase-client";
import { ProductCard, Product } from "@/components/product-card";
import { CategoryCard } from "@/components/category-card";
import Image from "next/image";

type Props = {
    params: Promise<{ slug: string }>;
};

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

    // Fetch vendor products with variants and categories
    const productsResult = await supabase
        .from("products")
        .select(
            "*, categories(id, name, slug), product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size)"
        )
        .eq("vendor_id", vendor.id)
        .eq("is_active", true)
        .eq("is_deleted", false)
        .order("created_at", { ascending: false })
        .limit(20);

    const products = productsResult.data || [];

    // Get unique category IDs from products
    const categoryIds = Array.from(new Set(products.map((p: any) => p.category_id).filter(Boolean)));

    // Fetch categories for those category IDs
    const categoriesResult =
        categoryIds.length > 0
            ? await supabase
                  .from("categories")
                  .select("id, name, slug, image_url, description")
                  .in("id", categoryIds)
                  .eq("is_active", true)
                  .eq("is_deleted", false)
                  .limit(6)
            : { data: [] };

    const categories = categoriesResult.data || [];

    // Format products for ProductCard component
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const formattedProducts: Product[] = products.map((p: any) => {
        const variants = p.product_variants || [];
        const availableVariants = variants.filter(
            (v: { stock_quantity: number; is_available: boolean }) => v.stock_quantity > 0 && v.is_available
        );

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

    // Format categories for CategoryGrid
    const formattedCategories = categories.map((cat: any) => ({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        image_url:
            cat.image_url ||
            "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
        description: cat.description || undefined,
        parent_id: cat.parent_id || undefined,
        event_type: cat.event_type || undefined,
        is_active: cat.is_active ?? true,
        is_deleted: cat.is_deleted ?? false,
        created_at: cat.created_at || new Date().toISOString(),
        updated_at: cat.updated_at || new Date().toISOString(),
    }));

    return (
        <div className="bg-gray-50 min-h-screen pb-20 lg:pb-0">
            {/* Vendor Header */}
            <div className="bg-white border-b border-gray-200">
                <div className="container mx-auto px-4 lg:px-6 py-6 lg:py-8">
                    <div className="flex flex-col md:flex-row gap-6 items-start md:items-center">
                        {/* Vendor Logo */}
                        <div className="w-24 h-24 md:w-32 md:h-32 rounded-2xl border-2 border-gray-200 overflow-hidden bg-gray-100 shrink-0">
                            {vendor.logo_url ? (
                                <Image
                                    src={vendor.logo_url}
                                    alt={vendor.store_name}
                                    width={128}
                                    height={128}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                    <span className="text-4xl font-bold text-[var(--primary)]">
                                        {vendor.store_name.charAt(0).toUpperCase()}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Vendor Info */}
                        <div className="flex-1">
                            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">{vendor.store_name}</h1>
                            {vendor.description && (
                                <p className="text-gray-600 text-lg mb-4 max-w-2xl">{vendor.description}</p>
                            )}
                            <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                                {vendor.city && vendor.state && (
                                    <div className="flex items-center gap-1">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                            />
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                            />
                                        </svg>
                                        <span>
                                            {vendor.city}, {vendor.state}
                                        </span>
                                    </div>
                                )}
                                {vendor.total_products > 0 && (
                                    <div className="flex items-center gap-1">
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                                            />
                                        </svg>
                                        <span>{vendor.total_products} Products</span>
                                    </div>
                                )}
                                {vendor.rating_average > 0 && (
                                    <div className="flex items-center gap-1">
                                        <svg className="w-4 h-4 text-yellow-500 fill-current" viewBox="0 0 20 20">
                                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                        </svg>
                                        <span className="font-medium text-gray-900">
                                            {vendor.rating_average.toFixed(1)}
                                        </span>
                                        {vendor.rating_count > 0 && (
                                            <span className="text-gray-500">({vendor.rating_count})</span>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Vendor Content */}
            <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-8">
                {/* Categories Section */}
                {formattedCategories.length > 0 && (
                    <div className="mb-8 sm:mb-12">
                        <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mb-4 sm:mb-6">
                            Shop by Category
                        </h2>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2 sm:gap-4 md:gap-8">
                            {formattedCategories.map((category) => (
                                <CategoryCard key={category.id} category={category} />
                            ))}
                        </div>
                    </div>
                )}

                {/* Products Section */}
                <div>
                    <div className="flex items-center justify-between mb-4 sm:mb-6">
                        <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900">
                            All Products
                        </h2>
                        <span className="text-gray-500 text-xs sm:text-sm">{formattedProducts.length} products</span>
                    </div>

                    {formattedProducts.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4 md:gap-6">
                            {formattedProducts.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>
                    ) : (
                        <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <svg
                                    className="w-8 h-8 text-gray-400"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                                    />
                                </svg>
                            </div>
                            <h3 className="text-lg font-semibold text-gray-900 mb-2">No products available</h3>
                            <p className="text-gray-500">This vendor hasn&apos;t added any products yet.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
