import { createServerClient, getVendorById } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import Image from "next/image";
import { HeroCarousel, type Banner } from "@/components/hero-carousel";
import { ProductGrid } from "@/components/product-grid";
import { formatProductWithVariants } from "@/lib/formatters";

type Props = {
    params: Promise<{ id: string }>;
};

export default async function SellerPage({ params }: Props) {
    const { id } = await params;
    console.log("Seller Page ID:", id);

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!id || !uuidRegex.test(id)) {
        console.log("Invalid ID provided (not a UUID):", id);
        // Instead of 404, we could show a friendly error or just 404.
        // 404 is technically correct if the resource ID is invalid format for this resource type.
        notFound();
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);
    const now = new Date().toISOString();

    // Fetch vendor details, banners, and products in parallel
    const [vendorResult, bannersResult, productsResult] = await Promise.all([
        getVendorById(supabase, id),
        supabase
            .from("vendor_banners")
            .select("*")
            .eq("vendor_id", id)
            .eq("is_active", true)
            .or(`starts_at.is.null,starts_at.lte.${now}`)
            .or(`ends_at.is.null,ends_at.gt.${now}`)
            .order("position", { ascending: true }),
        supabase
            .from("products")
            .select(
                "*, categories(id, name, slug), product_variants(id, stock_quantity, is_available, price, compare_at_price, color, size)"
            )
            .eq("vendor_id", id)
            .eq("is_active", true)
            .eq("is_deleted", false)
            .gt("total_stock", 0)
            .order("created_at", { ascending: false }),
    ]);

    const vendor = vendorResult.data;

    if (!vendor) {
        notFound();
    }

    const rawBanners = bannersResult.data || [];
    const rawProducts = productsResult.data || [];

    // Map banners
    const banners: Banner[] = rawBanners.map((b) => ({
        id: b.id,
        image: b.image_url,
        mobileImage: b.mobile_image_url,
        title: b.title,
        subtitle: b.subtitle,
    }));

    // Format products
    const products = rawProducts.map((p) => formatProductWithVariants(p, p.categories?.name || "Product"));

    return (
        <main className="min-h-screen bg-background">
            {/* Vendor Banners (Hero) */}
            <HeroCarousel banners={banners} />

            <div className="container mx-auto px-4 md:px-6 py-8">
                {/* Vendor Profile Header */}
                <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm mb-10 flex flex-col md:flex-row items-center md:items-start gap-6 text-center md:text-left">
                    <div className="w-24 h-24 md:w-32 md:h-32 bg-gray-50 rounded-full border-2 border-white shadow-md overflow-hidden shrink-0">
                        {vendor.logo_url ? (
                            <Image
                                src={vendor.logo_url}
                                alt={vendor.store_name}
                                width={128}
                                height={128}
                                className="object-cover w-full h-full"
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-primary text-white text-4xl font-bold">
                                {vendor.store_name.charAt(0)}
                            </div>
                        )}
                    </div>

                    <div className="flex-1 space-y-2">
                        <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4 justify-center md:justify-start">
                            <h1 className="text-2xl md:text-3xl font-bold text-gray-900">{vendor.store_name}</h1>
                            <div className="flex items-center gap-1 bg-yellow-50 text-yellow-700 px-2 py-0.5 rounded-full text-sm font-medium w-fit mx-auto md:mx-0">
                                <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                </svg>
                                {vendor.rating_average.toFixed(1)}{" "}
                                <span className="text-yellow-600/70">({vendor.rating_count})</span>
                            </div>
                        </div>

                        {/* Location & Stats */}
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-sm text-gray-500">
                            {vendor.city && (
                                <div className="flex items-center gap-1">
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
                                    {vendor.city}, {vendor.country}
                                </div>
                            )}
                            <div className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={1.5}
                                        d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                    />
                                </svg>
                                {products.length} Products
                            </div>
                            <div className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={1.5}
                                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                                    />
                                </svg>
                                {vendor.total_orders}+ Orders
                            </div>
                        </div>

                        {vendor.description && <p className="text-gray-600 mt-2 max-w-2xl">{vendor.description}</p>}
                    </div>
                </div>

                {/* Products */}
                <ProductGrid
                    title="All Products"
                    subtitle={`Browse ${products.length} products from ${vendor.store_name}`}
                    products={products}
                />
            </div>
        </main>
    );
}
