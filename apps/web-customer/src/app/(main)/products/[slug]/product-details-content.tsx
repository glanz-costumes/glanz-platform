"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

import { ProductGallery } from "@/components/product/product-gallery";
import { ProductInfo } from "@/components/product/product-info";
import { ProductVariants, Variant } from "@/components/product/product-variants";
import { SellerInfo } from "@/components/product/seller-info";
import { ReviewsSection } from "@/components/product/reviews-section";
import { ProductCarousel } from "@/components/product/product-carousel";
import { Product as ProductType } from "@/components/product-card";
import { Clock } from "lucide-react";
import { getEstimatedDeliveryDate } from "@/lib/utils";
import { Product, Vendor, ProductVariant } from "@glanz/supabase-client";
import { useAuth } from "@/hooks/use-auth";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";

interface ProductDetailsContentProps {
    product: Product;
    vendor: Vendor | null;
    variants: ProductVariant[];
    similarProducts: ProductType[];
    vendorProducts: ProductType[];
    categorySlug?: string;
    categoryName?: string;

    cartVariantIds?: string[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    reviews?: any[];
}

export function ProductDetailsContent({
    product,
    vendor,
    variants,
    similarProducts,
    vendorProducts,
    categorySlug,
    categoryName,
    cartVariantIds = [],
    reviews = [],
}: ProductDetailsContentProps) {
    const router = useRouter();
    const { user, isLoading: isAuthLoading } = useAuth();
    const isAuthenticated = !!user;
    const { addItem, setCheckoutItems, setIsFullCartCheckout } = useCartStore();
    const { toggleWishlist, isInWishlist } = useWishlistStore();

    // Map DB variants to UI variants
    const uiVariants: Variant[] = variants.map((v) => ({
        id: v.id,
        color: v.color || "Default", // Fallback
        colorCode: v.color === "Ocean Blue" ? "#2563EB" : v.color === "Rose Red" ? "#E11D48" : "#111827", // This needs real mapping or color code in DB
        size: v.size || "One Size",
        price: v.price,
        originalPrice: v.compare_at_price || undefined,
        stock: v.stock_quantity,
    }));

    const [selectedVariant, setSelectedVariant] = useState<Variant | null>(uiVariants[0] || null);
    const [quantity, setQuantity] = useState(1);

    // Track variant IDs added to cart during this session (for immediate UI update after add)
    const [sessionAddedVariants, setSessionAddedVariants] = useState<string[]>([]);

    // Check if out of stock: no variants OR no variant with stock, OR selected variant has no stock
    const hasAnyStock = uiVariants.some((v) => v.stock > 0);
    const isOutOfStock = uiVariants.length === 0 || !hasAnyStock || (selectedVariant && selectedVariant.stock === 0);

    // Check if selected variant is already in cart
    // Use server-side cartVariantIds OR items added during this session
    const isInCart = selectedVariant
        ? cartVariantIds.includes(selectedVariant.id) || sessionAddedVariants.includes(selectedVariant.id)
        : false;

    const handleAddToCart = async () => {
        if (!selectedVariant) return;

        // Check if user is authenticated
        if (!isAuthLoading && !isAuthenticated) {
            toast.error("Please login to add items to cart");
            router.push("/login");
            return;
        }

        // Add to cart
        const variantLabel = `${selectedVariant.color}${selectedVariant.size !== "One Size" ? ` / ${selectedVariant.size}` : ""}`;

        const success = await addItem({
            id: selectedVariant.id,
            productId: product.id,
            variantId: selectedVariant.id,
            vendorId: product.vendor_id,
            vendorName: vendor?.store_name,
            name: product.name,
            price: selectedVariant.price,
            originalPrice: selectedVariant.originalPrice,
            image: product.primary_image_url || product.image_urls?.[0] || "",
            variant: variantLabel,
            color: selectedVariant.color,
            size: selectedVariant.size,
            quantity,
            slug: product.slug,
            stock: selectedVariant.stock, // Pass stock limit
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            isAvailable: (product as any).is_active !== false,
        });

        if (success) {
            setSessionAddedVariants((prev) => [...prev, selectedVariant.id]); // Mark as added in this session
        }
    };

    const handleBuyNow = async () => {
        // Similar valid check as add to cart
        if (!selectedVariant) return;

        if (selectedVariant.stock < quantity) {
            toast.error("Product is out of stock");
            return;
        }

        if (!isAuthLoading && !isAuthenticated) {
            toast.error("Please login to purchase items");
            router.push("/login");
            return;
        }

        const variantLabel = `${selectedVariant.color}${selectedVariant.size !== "One Size" ? ` / ${selectedVariant.size}` : ""}`;

        // Set checkout items directly WITHOUT adding to cart
        setCheckoutItems([
            {
                id: selectedVariant.id,
                productId: product.id,
                variantId: selectedVariant.id,
                vendorId: product.vendor_id,
                vendorName: vendor?.store_name,
                name: product.name,
                price: selectedVariant.price,
                originalPrice: selectedVariant.originalPrice,
                image: product.primary_image_url || product.image_urls?.[0] || "",
                variant: variantLabel,
                color: selectedVariant.color,
                size: selectedVariant.size,
                quantity,
                slug: product.slug,
                stock: selectedVariant.stock,
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                isAvailable: (product as any).is_active !== false,
            },
        ]);

        // Mark as NOT full cart checkout (single item buy now)
        setIsFullCartCheckout(false);

        router.push("/checkout");
    };

    const handleVariantChange = (variant: Variant) => {
        setSelectedVariant(variant);
        setQuantity(1);
    };

    // Calculate display price - logic: if variant selected use variant price, else use product base price
    const displayPrice = selectedVariant ? selectedVariant.price : product.base_price;
    const displayOriginalPrice = selectedVariant ? selectedVariant.originalPrice : product.compare_at_price || undefined;

    return (
        <div className="bg-background min-h-screen pb-0 md:pb-12">
            <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 md:py-12">
                {/* Back Button */}
                {/* <div className="mb-2 sm:mb-4">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium text-gray-500 hover:text-(--primary) transition-colors group"
                    >
                        <svg
                            className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:-translate-x-1"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M10 19l-7-7m0 0l7-7m-7 7h18"
                            />
                        </svg>
                        Back to Home
                    </Link>
                </div> */}

                {/* Breadcrumbs */}
                <nav className="flex items-center gap-1.5 text-[10px] sm:text-xs text-gray-400 mb-2 sm:mb-4 overflow-x-auto whitespace-nowrap pb-1 sm:pb-0 uppercase tracking-widest font-bold">
                    <Link href="/" className="hover:text-primary transition-colors">
                        Home
                    </Link>
                    <span className="text-gray-200">/</span>
                    <Link href="/products" className="hover:text-primary transition-colors">
                        Products
                    </Link>
                    {categorySlug && categoryName && (
                        <>
                            <span className="text-gray-200">/</span>
                            <Link
                                href={`/products?category=${categorySlug}`}
                                className="hover:text-primary transition-colors"
                            >
                                {categoryName}
                            </Link>
                        </>
                    )}
                    <span className="text-gray-200">/</span>
                    <span className="text-gray-900 truncate max-w-[150px] sm:max-w-xs">{product.name}</span>
                </nav>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                    {/* Left: Gallery (Sticky on Desktop) */}
                    <div className="lg:col-span-5 lg:sticky lg:top-8 self-start space-y-4">
                        <ProductGallery images={product.image_urls || []} />

                        {/* Size chart (optional) */}
                        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                        {(((product as any).size_chart_table && (product as any).size_chart_table.length > 0) || (product as any).size_chart_url) && (
                            <div className="rounded-2xl border border-neutral-100 bg-white p-3 sm:p-4 shadow-sm">
                                <div className="flex items-center justify-between mb-3">
                                    <h2 className="text-xs font-semibold tracking-[0.18em] uppercase text-gray-500">
                                        Size chart
                                    </h2>
                                </div>
                                {/* Table from structured data if available */}
                                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                {Array.isArray((product as any).size_chart_table) && (product as any).size_chart_table.length > 0 && (
                                    <div className="overflow-x-auto rounded-xl border border-neutral-100 mb-3">
                                        <table className="w-full text-xs sm:text-sm border-collapse">
                                            <thead className="bg-neutral-50">
                                                <tr>
                                                    <th className="px-3 py-2 text-left font-semibold text-gray-700">Size</th>
                                                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                                    {(((product as any).size_chart_columns as any[]) || []).map((col: any) => (
                                                        <th
                                                            key={col.key}
                                                            className="px-3 py-2 text-left font-semibold text-gray-700"
                                                        >
                                                            {col.label}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                                {(product as any).size_chart_table.map((row: any, idx: number) => (
                                                    <tr
                                                        key={idx}
                                                        className={idx % 2 === 0 ? "bg-white" : "bg-neutral-50/60"}
                                                    >
                                                        <td className="px-3 py-1.5 font-semibold text-gray-800">
                                                            {row.size}
                                                        </td>
                                                        {/* Follow configured columns; fall back to raw keys if needed */}
                                                        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                                        {(((product as any).size_chart_columns as any[]) || []).map((col: any) => (
                                                            <td key={col.key} className="px-3 py-1.5 text-gray-700">
                                                                {row[col.key] ?? "-"}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                {/* Guidelines text if present */}
                                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                {(product as any).size_chart_guidelines && (
                                    <p className="text-[11px] sm:text-xs text-gray-700 mb-3 whitespace-pre-line">
                                        {(product as any).size_chart_guidelines}
                                    </p>
                                )}

                                {/* Diagram image fallback / extra */}
                                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                {(product as any).size_chart_url && (
                                    <div className="relative w-full max-h-64 overflow-hidden rounded-xl bg-neutral-50 border border-dashed border-neutral-200 flex items-center justify-center">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                                            src={(product as any).size_chart_url}
                                            alt="Size chart"
                                            className="max-h-64 w-full object-contain"
                                        />
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Right: Info, Actions & Details */}
                    <div className="lg:col-span-7 space-y-2 sm:space-y-3">
                        {/* Info Block */}
                        <ProductInfo
                            name={product.name}
                            price={displayPrice}
                            originalPrice={displayOriginalPrice}
                            rating={product.rating_average || 0}
                            reviewCount={product.rating_count || 0}
                        />

                        {!isOutOfStock && (
                            <div className="flex flex-col gap-1 py-1">
                                <p className="text-sm text-green-600 font-semibold flex items-center gap-2">
                                    <Clock size={16} />
                                    Get it by <span className="underline decoration-2 underline-offset-4">{getEstimatedDeliveryDate(4)}</span>
                                </p>
                                {selectedVariant && selectedVariant.stock > 0 && selectedVariant.stock <= 5 && (
                                    <p className="text-xs font-bold text-orange-600 animate-pulse">
                                        Only {selectedVariant.stock} left in stock - order soon!
                                    </p>
                                )}
                            </div>
                        )}

                        {/* Variants Block */}
                        {uiVariants.length > 0 && (
                            <div className="border-y border-neutral-100 py-2 sm:py-3">
                                <ProductVariants
                                    variants={uiVariants}
                                    selectedVariant={selectedVariant}
                                    onVariantChange={handleVariantChange}
                                />
                            </div>
                        )}

                        {/* Quantity & Actions (Mobile & Desktop) */}
                        <div className="flex flex-col gap-4 py-4 md:py-2">
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                                {/* Quantity */}
                                <div className="flex items-center bg-gray-50 border border-gray-100 rounded-2xl h-14 px-2 shrink-0 w-full sm:w-40 justify-between">
                                    <button
                                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                        className="h-10 w-10 flex items-center justify-center text-gray-500 hover:text-primary transition-all text-xl font-bold rounded-xl hover:bg-white hover:shadow-sm"
                                    >
                                        −
                                    </button>
                                    <div className="flex flex-col items-center">
                                        <span className="text-[10px] uppercase tracking-tighter text-gray-400 font-bold">Qty</span>
                                        <span className="font-extrabold text-gray-900 leading-none">{quantity}</span>
                                    </div>
                                    <button
                                        onClick={() => {
                                            if (selectedVariant) {
                                                if (quantity < selectedVariant.stock) {
                                                    setQuantity(quantity + 1);
                                                } else {
                                                    toast.error(`Only ${selectedVariant.stock} items available`);
                                                }
                                            }
                                        }}
                                        className="h-10 w-10 flex items-center justify-center text-gray-500 hover:text-primary transition-all text-xl font-bold rounded-xl hover:bg-white hover:shadow-sm"
                                    >
                                        +
                                    </button>
                                </div>

                                {/* Add to Cart / Go to Cart */}
                                {isInCart ? (
                                    <button
                                        onClick={() => router.push("/cart")}
                                        className="flex-1 h-14 rounded-2xl font-bold text-sm border-2 transition-all flex items-center justify-center gap-2 border-primary text-primary hover:bg-primary/5 active:scale-95"
                                    >
                                        Go to Cart
                                    </button>
                                ) : (
                                    <button
                                        onClick={handleAddToCart}
                                        disabled={!!isOutOfStock}
                                        className={`flex-1 h-14 rounded-2xl font-bold text-sm border-2 transition-all flex items-center justify-center gap-2 ${
                                            isOutOfStock
                                                ? "bg-gray-50 border-transparent text-gray-300 cursor-not-allowed"
                                                : "border-primary text-primary hover:bg-primary/5 active:scale-95"
                                        }`}
                                    >
                                        {isOutOfStock ? "Out of Stock" : "Add to Cart"}
                                    </button>
                                )}
                            </div>

                            {/* Buy Now */}
                            {!isOutOfStock && (
                                <button
                                    onClick={handleBuyNow}
                                    className="w-full h-14 rounded-2xl font-extrabold text-sm tracking-wider uppercase shadow-xl shadow-primary/20 transition-all flex items-center justify-center gap-2 bg-primary text-white hover:bg-secondary hover:shadow-2xl active:scale-[0.98]"
                                >
                                    Buy Now
                                </button>
                            )}
                        </div>

                        {/* Seller Info (Integrated into sidebar) - Commented out as requested */}
                        {/* {vendor && (
                            <div className="pt-0">
                                <SellerInfo
                                    name={vendor.store_name}
                                    logo={vendor.logo_url || undefined}
                                    location={vendor.city ? `${vendor.city}, ${vendor.country}` : undefined}
                                    storeSlug={vendor.store_slug}
                                />
                            </div>
                        )} */}

                        {/* Product Description */}
                        {product.description && (
                            <section className="bg-neutral-50/50 p-5 sm:p-6 rounded-3xl border border-neutral-100/50">
                                <h2 className="text-lg sm:text-xl font-black text-gray-900 mb-3">Product Details</h2>
                                <div className="prose prose-neutral prose-sm max-w-none text-gray-600 leading-relaxed whitespace-pre-line font-medium">
                                    {product.description}
                                </div>
                            </section>
                        )}

                        {/* Frequently Bought Together (Mock) */}
                        {!isOutOfStock && similarProducts.length > 0 && (
                            <section className="bg-white p-5 sm:p-6 rounded-3xl border border-neutral-100 shadow-sm">
                                <h2 className="text-xs font-bold tracking-[0.2em] uppercase text-gray-400 mb-4">
                                    Frequently Bought Together
                                </h2>
                                <div className="flex flex-col sm:flex-row items-center gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="relative w-20 h-24 rounded-xl overflow-hidden border border-neutral-100 shrink-0">
                                            <Image
                                                src={product.primary_image_url || product.image_urls?.[0] || ""}
                                                alt={product.name}
                                                fill
                                                className="object-cover"
                                            />
                                        </div>
                                        <span className="text-xl font-light text-neutral-300 group-hover:text-primary transition-colors">
                                            +
                                        </span>
                                        <div className="relative w-24 h-24 group cursor-pointer shrink-0">
                                            <div className="absolute inset-0 rounded-xl overflow-hidden border border-neutral-100">
                                                <Image
                                                    src={similarProducts[0].image}
                                                    alt={similarProducts[0].name}
                                                    fill
                                                    className="object-cover group-hover:scale-110 transition-transform duration-500"
                                                />
                                            </div>
                                            <div className="absolute -top-2 -right-2 bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-lg">
                                                Best Match
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="flex-1 space-y-3">
                                        <div className="flex flex-col">
                                            <span className="text-sm font-bold text-gray-900 line-clamp-1">
                                                {product.name} + {similarProducts[0].name}
                                            </span>
                                            <span className="text-xs text-gray-500">Combined special price</span>
                                        </div>
                                        <div className="flex items-center justify-between gap-4">
                                            <div className="flex items-baseline gap-1.5">
                                                <span className="text-lg font-black text-primary">
                                                    ₹{Math.floor((selectedVariant?.price || product.base_price) + similarProducts[0].price * 0.9)}
                                                </span>
                                                <span className="text-xs text-neutral-400 line-through">
                                                    ₹{Math.floor((selectedVariant?.price || product.base_price) + similarProducts[0].price)}
                                                </span>
                                            </div>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                className="rounded-xl border-primary text-primary hover:bg-primary/5 font-bold text-[11px] h-9"
                                            >
                                                Add Bundle
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </section>
                        )}
                    </div>
                </div>

                {/* Full Width Sections Below the Main Grid */}
                <div className="mt-12 sm:mt-20 space-y-12 sm:space-y-20">
                    {/* Reviews Section */}
                    <section id="reviews" className="scroll-mt-32 max-w-4xl mx-auto w-full">
                        <ReviewsSection reviews={reviews} productId={product.id} />
                    </section>

                    {/* Carousels */}
                    <div className="space-y-12 sm:space-y-20">
                        {/* More from Seller */}
                        {vendorProducts.length > 0 && (
                            <ProductCarousel
                                title={`More from ${vendor?.store_name || "Seller"}`}
                                products={vendorProducts}
                                viewAllLink={vendor ? `/vendors/${vendor.store_slug}` : "#"}
                                hideActions={true}
                            />
                        )}

                        {/* Similar Products */}
                        {similarProducts.length > 0 && (
                            <ProductCarousel
                                title="You May Also Like"
                                products={similarProducts}
                                viewAllLink={
                                    categorySlug
                                        ? `/products?category=${categorySlug}`
                                        : product.category_id
                                          ? `/products?category=${product.category_id}`
                                          : "#"
                                }
                                hideActions={true}
                            />
                        )}
                    </div>
                </div>
            </div>

            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 md:hidden z-50 shadow-[0_-8px_30px_rgba(0,0,0,0.08)]">
                <div className="flex gap-3">
                    <button
                        onClick={() =>
                            toggleWishlist({
                                id: String(product.id),
                                productId: String(product.id),
                                name: product.name,
                                price: product.base_price,
                                originalPrice: product.compare_at_price || undefined,
                                image: product.primary_image_url || product.image_urls?.[0] || "",
                                slug: product.slug,
                                inStock: product.total_stock > 0,
                            })
                        }
                        className={`h-14 w-14 shrink-0 rounded-2xl border flex items-center justify-center transition-all active:scale-90 ${
                            isInWishlist(String(product.id))
                                ? "border-primary/20 bg-primary/10 text-primary"
                                : "border-gray-200 text-gray-400"
                        }`}
                        aria-label={isInWishlist(String(product.id)) ? "Remove from Wishlist" : "Add to Wishlist"}
                    >
                        <svg
                            className="w-6 h-6"
                            fill={isInWishlist(String(product.id)) ? "currentColor" : "none"}
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                            />
                        </svg>
                    </button>
                    {isInCart ? (
                        <button
                            onClick={() => router.push("/cart")}
                            className="flex-1 h-14 rounded-2xl font-bold text-sm border-2 transition-all border-primary text-primary bg-white active:scale-95"
                        >
                            Go to Cart
                        </button>
                    ) : (
                        <button
                            onClick={handleAddToCart}
                            disabled={!!isOutOfStock}
                            className={`flex-1 h-14 rounded-2xl font-bold text-sm border-2 transition-all ${
                                isOutOfStock
                                    ? "bg-gray-50 border-transparent text-gray-300 cursor-not-allowed"
                                    : "border-primary text-primary bg-white active:scale-95"
                            }`}
                        >
                            {isOutOfStock ? "Out of Stock" : "Add to Cart"}
                        </button>
                    )}

                    {!isOutOfStock && (
                        <button
                            onClick={handleBuyNow}
                            className="flex-[1.2] h-14 rounded-2xl font-bold text-sm shadow-xl shadow-primary/20 transition-all bg-primary text-white active:scale-95 uppercase tracking-wide"
                        >
                            Buy Now
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
