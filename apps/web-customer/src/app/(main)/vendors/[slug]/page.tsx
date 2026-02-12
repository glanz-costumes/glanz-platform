import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { getVendorBySlug, getProducts, getCategories } from "@/services";
import { ProductListing } from "../../products/product-listing";
import Image from "next/image";
import { Star, MapPin, Package, Award, Clock } from "lucide-react";
import type { Product } from "@/components/product-card";

interface VendorPageProps {
    params: Promise<{ slug: string }>;
}

export default async function VendorPage({ params }: VendorPageProps) {
    const { slug } = await params;
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    // Fetch vendor details
    const vendor = await getVendorBySlug(supabase, slug);

    if (!vendor) {
        notFound();
    }

    // Fetch initial products for this vendor
    const { products: rawProducts, totalCount } = await getProducts(supabase, {
        vendorId: vendor.id,
        limit: 16,
    });

    // Format products for ProductCard
    const products: Product[] = rawProducts.map((p: any) => ({
        id: p.id,
        name: p.name,
        price: p.base_price,
        originalPrice: p.compare_at_price || undefined,
        image: p.primary_image_url || (p.image_urls && p.image_urls[0]) || "",
        category: p.categories?.name || "Uncategorized",
        slug: p.slug,
        isNew: new Date(p.created_at) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
        inStock: p.product_variants?.some((v: any) => v.stock_quantity > 0 && v.is_available) ?? false,
        ratingAverage: p.rating_average || undefined,
        ratingCount: p.rating_count || undefined,
        variantCount: p.product_variants?.length || 0,
    }));

    // Fetch categories for filter sidebar
    const { data: categories = [] } = await getCategories(supabase);

    return (
        <main className="min-h-screen bg-background">
            {/* Vendor Header Section */}
            <div className="bg-white border-b border-gray-100">
                {/* 1) Banner - Lifestyle Style */}
                <div className="relative h-48 sm:h-64 md:h-80 w-full bg-gray-100 overflow-hidden">
                    {vendor.banner_url ? (
                        <Image
                            src={vendor.banner_url}
                            alt={vendor.store_name}
                            fill
                            className="object-cover"
                            priority
                        />
                    ) : (
                        <div className="absolute inset-0 bg-gradient-to-r from-primary/10 via-primary/5 to-background" />
                    )}
                </div>

                {/* 2) Store Profile Info */}
                <div className="container mx-auto px-4 sm:px-6 relative">
                    <div className="flex flex-col md:flex-row gap-6 md:gap-8 -mt-12 sm:-mt-16 pb-10">
                        {/* Profile Logo */}
                        <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-3xl bg-white p-2 shadow-xl border border-gray-100 z-10 shrink-0 mx-auto md:mx-0">
                            <div className="w-full h-full rounded-2xl bg-gray-50 overflow-hidden relative border border-gray-50 flex items-center justify-center">
                                {vendor.logo_url ? (
                                    <Image
                                        src={vendor.logo_url}
                                        alt={vendor.store_name}
                                        fill
                                        className="object-contain p-2"
                                    />
                                ) : (
                                    <span className="text-4xl font-extrabold text-primary font-playfair-custom">
                                        {vendor.store_name?.charAt(0)}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Text Info */}
                        <div className="flex-1 flex flex-col pt-2 md:pt-16 text-center md:text-left">
                            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 mb-3">
                                <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 font-playfair-custom tracking-tight">
                                    {vendor.store_name}
                                </h1>
                                {vendor.rating_average && (
                                    <div className="flex items-center justify-center md:justify-start gap-1">
                                        <div className="flex bg-green-50 px-2 py-0.5 rounded-full text-xs font-bold text-green-700 items-center gap-1">
                                            {Number(vendor.rating_average).toFixed(1)} <Star size={12} fill="currentColor" />
                                        </div>
                                        <span className="text-xs text-gray-400 font-medium">({vendor.rating_count} reviews)</span>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center justify-center md:justify-start gap-y-2 gap-x-4 mb-4 text-xs sm:text-sm font-medium text-gray-500">
                                {vendor.city && (
                                    <div className="flex items-center gap-1.5 grayscale opacity-80">
                                        <MapPin size={16} className="text-primary" />
                                        <span>{vendor.city}, {vendor.state}</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-1.5 grayscale opacity-80 text-primary font-bold">
                                    <Package size={16} />
                                    <span>{vendor.total_products || totalCount || 0} Products</span>
                                </div>
                                {vendor.total_orders > 0 && (
                                    <div className="flex items-center gap-1.5 text-slate-600 font-bold bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-100">
                                        <Clock size={16} />
                                        <span>{vendor.total_orders}+ Orders</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-1.5 text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded-lg">
                                    <Award size={16} />
                                    <span>Verified Store</span>
                                </div>
                            </div>

                            {vendor.description && (
                                <p className="text-gray-600 text-sm max-w-2xl leading-relaxed mx-auto md:mx-0">
                                    {vendor.description}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Products Listing Section */}
            <div className="py-8 bg-gray-50/50 min-h-[600px]">
                <div className="container mx-auto px-4 sm:px-6 mb-8">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div className="flex flex-col gap-1">
                            <h2 className="text-2xl font-bold text-gray-900 tracking-tight font-playfair-custom">
                                Explore Our Collection
                            </h2>
                            <p className="text-gray-500 text-sm">Browse all premium products from {vendor.store_name}</p>
                        </div>
                    </div>
                </div>
                
                <ProductListing 
                    products={products} 
                    totalCount={totalCount || products.length} 
                    initialCategories={categories || []}
                />
            </div>
        </main>
    );
}
