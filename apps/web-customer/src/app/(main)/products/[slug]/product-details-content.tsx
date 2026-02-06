"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ProductGallery } from "@/components/product/product-gallery";
import { ProductInfo } from "@/components/product/product-info";
import { ProductVariants, Variant } from "@/components/product/product-variants";
import { SellerInfo } from "@/components/product/seller-info";
import { ReviewsSection } from "@/components/product/reviews-section";
import { ProductCarousel } from "@/components/product/product-carousel";
import { Product as ProductType } from "@/components/product-card";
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
                <nav className="flex items-center gap-2 text-xs sm:text-sm text-gray-500 mb-4 sm:mb-6 overflow-x-auto whitespace-nowrap pb-1 sm:pb-0">
                    <Link href="/" className="hover:text-primary transition-colors">
                        Home
                    </Link>
                    <span className="text-gray-300">/</span>
                    <Link href="/products" className="hover:text-primary transition-colors">
                        Products
                    </Link>
                    {categorySlug && categoryName && (
                        <>
                            <span className="text-gray-300">/</span>
                            <Link
                                href={`/products?category=${categorySlug}`}
                                className="hover:text-primary transition-colors"
                            >
                                {categoryName}
                            </Link>
                        </>
                    )}
                    <span className="text-gray-300">/</span>
                    <span className="font-medium text-gray-900 truncate max-w-[150px] sm:max-w-xs">{product.name}</span>
                </nav>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 lg:gap-16 mb-6 sm:mb-10 md:mb-16">
                    {/* Left: Gallery */}
                    <div className="space-y-3 sm:space-y-4">
                        <ProductGallery images={product.image_urls || []} />
                    </div>

                    {/* Right: Info & Actions */}
                    <div className="flex flex-col h-full">
                        {/* Info Block */}
                        <div className="mb-4 sm:mb-6">
                            <ProductInfo
                                name={product.name}
                                price={displayPrice}
                                originalPrice={displayOriginalPrice}
                                rating={product.rating_average || 0}
                                reviewCount={product.rating_count || 0}
                            />
                        </div>

                        {/* Variants Block */}
                        {uiVariants.length > 0 && (
                            <div className="border-t border-b border-gray-100 py-4 sm:py-8 space-y-4 sm:space-y-8">
                                <ProductVariants
                                    variants={uiVariants}
                                    selectedVariant={selectedVariant}
                                    onVariantChange={handleVariantChange}
                                />
                            </div>
                        )}

                        {/* Quantity & Actions (Desktop) */}
                        <div className="hidden md:flex items-center gap-4">
                            {/* Quantity */}
                            <div className="flex items-center border border-gray-400 rounded-xl h-14">
                                <button
                                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                    className="cursor-pointer px-4 text-gray-500 hover:text-primary transition-colors text-xl font-medium border-r border-gray-400"
                                >
                                    -
                                </button>
                                <span className="w-12 text-center font-semibold text-gray-900">{quantity}</span>
                                <button
                                    onClick={() => {
                                        if (selectedVariant) {
                                            if (quantity < selectedVariant.stock) {
                                                setQuantity(quantity + 1);
                                            } else {
                                                toast.error(`Only ${selectedVariant.stock} items available in stock`);
                                            }
                                        }
                                    }}
                                    className="cursor-pointer px-4 text-xl font-medium transition-colors text-gray-500 hover:text-primary border-l border-gray-400"
                                >
                                    +
                                </button>
                            </div>

                            {/* Add to Cart / Go to Cart */}
                            {isInCart ? (
                                <button
                                    onClick={() => router.push("/cart")}
                                    className="flex-1 cursor-pointer h-14 rounded-xl font-bold text-lg border-2 transition-all flex items-center justify-center gap-2 border-secondary text-secondary hover:bg-secondary hover:text-white"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                                        />
                                    </svg>
                                    Go to Cart
                                </button>
                            ) : (
                                <button
                                    onClick={handleAddToCart}
                                    disabled={!!isOutOfStock}
                                    className={`flex-1 cursor-pointer h-14 rounded-xl font-bold text-lg border-2 transition-all flex items-center justify-center gap-2 ${
                                        isOutOfStock
                                            ? "bg-gray-100 border-transparent text-gray-400 cursor-not-allowed"
                                            : "border-primary text-primary hover:bg-(--primary)/5"
                                    }`}
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                        />
                                    </svg>
                                    {isOutOfStock ? "Out of Stock" : "Add to Cart"}
                                </button>
                            )}

                            {/* Buy Now (Desktop) */}
                            {!isOutOfStock && (
                                <button
                                    onClick={handleBuyNow}
                                    className="flex-1 cursor-pointer h-14 rounded-xl font-bold text-lg shadow-lg shadow-(--primary)/20 transition-all flex items-center justify-center gap-2 bg-primary text-white hover:bg-(--primary)/90 hover:shadow-xl hover:-translate-y-0.5"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M13 10V3L4 14h7v7l9-11h-7z"
                                        />
                                    </svg>
                                    Buy Now
                                </button>
                            )}

                            {/* Wishlist */}
                            <button
                                onClick={() =>
                                    toggleWishlist({
                                        id: String(product.id),
                                        productId: String(product.id),
                                        name: product.name,
                                        price: product.base_price, // Fixed: usage of base_price
                                        originalPrice: product.compare_at_price || undefined,
                                        image: product.primary_image_url || product.image_urls?.[0] || "",
                                        slug: product.slug,
                                        inStock: product.total_stock > 0,
                                    })
                                }
                                className={`h-14 w-14 rounded-xl border flex items-center justify-center transition-all ${
                                    isInWishlist(String(product.id))
                                        ? "border-red-200 bg-red-50 text-red-500 hover:bg-red-100"
                                        : "border-gray-200 text-gray-400 hover:text-red-500 hover:bg-red-50 hover:border-red-100"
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
                        </div>
                    </div>
                </div>

                {/* Additional Sections */}
                <div className="space-y-8 sm:space-y-10 md:space-y-16">
                    {/* Seller Info */}
                    {vendor && (
                        <div className="max-w-4xl">
                            <SellerInfo
                                name={vendor.store_name}
                                logo={vendor.logo_url || undefined}
                                location={vendor.city ? `${vendor.city}, ${vendor.country}` : undefined}
                            />
                        </div>
                    )}

                    {/* Description & Details */}
                    {product.description && (
                        <div className="bg-gray-50 rounded-2xl p-6 sm:p-8">
                            <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                                <svg
                                    className="w-5 h-5 text-(--primary)"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                                    />
                                </svg>
                                Product Details
                            </h3>
                            <div className="prose prose-sm sm:prose-base text-gray-600 max-w-none">
                                <p className="whitespace-pre-line leading-relaxed">{product.description}</p>
                            </div>
                        </div>
                    )}

                    <div className="max-w-4xl">{reviews.length > 0 ? <ReviewsSection reviews={reviews} /> : null}</div>

                    {/* More from Seller */}
                    {vendorProducts.length > 0 && (
                        <ProductCarousel
                            title={`More from ${vendor?.store_name || "Seller"}`}
                            products={vendorProducts}
                            viewAllLink={vendor ? `/sellers/${vendor.id}` : "#"}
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

            {/* Mobile Sticky Action Bar */}
            <div className="fixed bottom-0 left-0 right-0 bg-background border-t border-gray-100 p-3 sm:p-4 md:hidden z-50 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                <div className="flex gap-2 sm:gap-3">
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
                        className={`h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-lg sm:rounded-xl border flex items-center justify-center transition-all ${
                            isInWishlist(String(product.id))
                                ? "border-red-200 bg-red-50 text-red-500"
                                : "border-gray-200 text-gray-400"
                        }`}
                        aria-label={isInWishlist(String(product.id)) ? "Remove from Wishlist" : "Add to Wishlist"}
                    >
                        <svg
                            className="w-5 h-5 sm:w-6 sm:h-6"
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
                            className="flex-1 h-10 sm:h-12 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm border transition-all border-secondary text-secondary bg-background"
                        >
                            Go to Cart
                        </button>
                    ) : (
                        <button
                            onClick={handleAddToCart}
                            disabled={!!isOutOfStock}
                            className={`flex-1 h-10 sm:h-12 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm border transition-all ${
                                isOutOfStock
                                    ? "bg-gray-100 border-transparent text-gray-400 cursor-not-allowed"
                                    : "border-primary text-primary bg-white"
                            }`}
                        >
                            {isOutOfStock ? "Out of Stock" : "Add to Cart"}
                        </button>
                    )}

                    {!isOutOfStock && (
                        <button
                            onClick={handleBuyNow}
                            className="flex-1 h-10 sm:h-12 rounded-lg sm:rounded-xl font-bold text-xs sm:text-sm shadow-lg shadow-(--primary)/20 transition-all bg-primary text-white"
                        >
                            Buy Now
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
