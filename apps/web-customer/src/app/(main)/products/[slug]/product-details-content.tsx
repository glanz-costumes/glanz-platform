"use client";

import Link from "next/link";
import Image from "next/image";
import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

import { ProductGallery } from "@/components/product/product-gallery";
import { ProductInfo } from "@/components/product/product-info";
import { ProductVariants, Variant } from "@/components/product/product-variants";
import { SizeChartDialog } from "@/components/product/size-chart-dialog";
import { SellerInfo } from "@/components/product/seller-info";
import { ReviewsSection } from "@/components/product/reviews-section";
import { ProductCarousel } from "@/components/product/product-carousel";
import { Product as ProductType } from "@/components/product-card";
import { Clock, Heart, Share2 } from "lucide-react";
import { getEstimatedDeliveryDate } from "@/lib/utils";
import { getColorCode } from "@/lib/color-utils";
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
    totalReviews?: number;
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
    totalReviews = 0,
}: ProductDetailsContentProps) {
    const router = useRouter();
    const { user, isLoading: isAuthLoading } = useAuth();
    const isAuthenticated = !!user;
    const { addItem, setCheckoutItems, setIsFullCartCheckout } = useCartStore();
    const { toggleWishlist, isInWishlist } = useWishlistStore();

    // Map DB variants to UI variants with all fields
    // If no variants exist, create a default variant from product base data
    const uiVariants: Variant[] = useMemo(() => {
        if (variants.length === 0) {
            return [{
                id: `default-${product.id}`,
                color: "Default",
                colorCode: "#111827",
                size: "One Size",
                style: null,
                material: null,
                price: product.base_price,
                originalPrice: product.compare_at_price || undefined,
                stock: product.total_stock || 0,
                imageUrl: null,
            }];
        }
        return variants.map((v: any) => ({
            id: v?.id || `v-${Math.random().toString(36).substr(2, 9)}`,
            color: v?.color_details?.color_name || v?.color || "Default",
            colorCode: getColorCode(v?.color_details?.color_name || v?.color),
            size: v?.size_details?.size_name || v?.size || "One Size",
            style: v?.style || null,
            material: v?.material || null,
            price: v?.price_override || v?.price || product.base_price || 0,
            originalPrice: v?.compare_at_price || v?.original_price || undefined,
            stock: typeof v?.stock_quantity === 'number' ? v.stock_quantity : 0,
            imageUrl: v?.image_url || 
                     v?.color_details?.product_color_images?.sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.image_url || 
                     null,
        }));
    }, [variants, product.id, product.base_price, product.compare_at_price, product.total_stock]);

    const searchParams = useSearchParams();
    const initialColorSlug = searchParams.get("color");

    const [selectedVariant, setSelectedVariant] = useState<Variant | null>(() => {
        if (initialColorSlug) {
            const match = uiVariants.find(v => v.color.toLowerCase().replace(/[^a-z0-9]+/g, "-") === initialColorSlug);
            if (match) return match;
        }
        return uiVariants[0] || null;
    });
    const [quantity, setQuantity] = useState(1);

    // Get images for display - use color-specific gallery if available, otherwise variant image, fallback to product images
    const getDisplayImages = (): string[] => {
        // 1. Check if we have color-specific images from the new normalized structure
        const currentColor = (product as any).product_colors?.find((c: any) => 
            c.color_name.toLowerCase() === selectedVariant?.color.toLowerCase()
        );

        if (currentColor?.product_color_images?.length > 0) {
            return currentColor.product_color_images
                .sort((a: any, b: any) => a.sort_order - b.sort_order)
                .map((img: any) => img.image_url);
        }

        // 2. Legacy fallback
        const productImages = [
            ...(product.primary_image_url ? [product.primary_image_url] : []),
            ...(product.image_urls || [])
        ].filter(Boolean);

        if (selectedVariant?.imageUrl) {
            const allImages = [selectedVariant.imageUrl, ...productImages];
            return Array.from(new Set(allImages));
        }
        return productImages.length > 0 ? productImages : [];
    };

    const displayImages = getDisplayImages();

    // Sync URL when variant changes
    useEffect(() => {
        if (selectedVariant?.color && selectedVariant.color !== "Default") {
            const colorSlug = selectedVariant.color.toLowerCase().replace(/[^a-z0-9]+/g, "-");
            const currentParams = new URLSearchParams(window.location.search);
            if (currentParams.get("color") !== colorSlug) {
                currentParams.set("color", colorSlug);
                router.replace(`${window.location.pathname}?${currentParams.toString()}`, { scroll: false });
            }
        }
    }, [selectedVariant, router]);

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

        // Add to cart - build comprehensive variant label
        const variantParts = [
            selectedVariant.color !== "Default" ? selectedVariant.color : null,
            selectedVariant.size !== "One Size" ? selectedVariant.size : null,
            selectedVariant.style || null,
            selectedVariant.material || null,
        ].filter(Boolean);
        const variantLabel = variantParts.length > 0 ? variantParts.join(" / ") : "Default";

        // For products without variants, use product ID as variant ID
        const variantId = variants.length > 0 ? selectedVariant.id : product.id;

        const success = await addItem({
            id: variantId,
            productId: product.id,
            variantId: variantId,
            vendorId: product.vendor_id,
            vendorName: vendor?.store_name,
            name: product.name,
            price: selectedVariant.price,
            originalPrice: selectedVariant.originalPrice,
            image: selectedVariant.imageUrl || product.primary_image_url || product.image_urls?.[0] || "",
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
            setSessionAddedVariants((prev) => [...prev, variantId]); // Mark as added in this session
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

        // Build comprehensive variant label for buy now
        const variantParts = [
            selectedVariant.color !== "Default" ? selectedVariant.color : null,
            selectedVariant.size !== "One Size" ? selectedVariant.size : null,
            selectedVariant.style || null,
            selectedVariant.material || null,
        ].filter(Boolean);
        const variantLabel = variantParts.length > 0 ? variantParts.join(" / ") : "Default";

        // For products without variants, use product ID as variant ID
        const variantId = variants.length > 0 ? selectedVariant.id : product.id;

        // Set checkout items directly WITHOUT adding to cart
        setCheckoutItems([
            {
                id: variantId,
                productId: product.id,
                variantId: variantId,
                vendorId: product.vendor_id,
                vendorName: vendor?.store_name,
                name: product.name,
                price: selectedVariant.price,
                originalPrice: selectedVariant.originalPrice,
                image: selectedVariant.imageUrl || product.primary_image_url || product.image_urls?.[0] || "",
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
            <div className="container mx-auto px-4 sm:px-6 py-6 sm:py-8 md:py-12 max-w-7xl">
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
                <nav className="flex items-center gap-2 text-xs text-gray-500 mb-6 overflow-x-auto whitespace-nowrap pb-2 uppercase tracking-wider font-bold">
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
                    <span className="text-gray-900 truncate max-w-[200px] sm:max-w-md">{product.name}</span>
                </nav>

                {/* Main Product Layout - Redesigned */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8 lg:gap-12 items-start">
                    {/* Left: Gallery */}
                    <div className="lg:sticky lg:top-32 self-start">
                        <ProductGallery images={displayImages.length > 0 ? displayImages : (product.image_urls || [])} />
                    </div>

                    {/* Right: Info, Actions & Details */}
                    <div className="space-y-4 md:space-y-6">
                        {/* Product Info Block */}
                        <div className="space-y-2 md:space-y-3">
                            {/* Product Name with Share Button - Mobile */}
                            <div className="flex items-start justify-between gap-3 md:hidden">
                                <h1 className="text-base font-bold text-gray-900 leading-tight flex-1">
                                    {product.name}
                                </h1>
                                <button
                                    onClick={() => {
                                        if (navigator.share) {
                                            navigator.share({
                                                title: product.name,
                                                text: product.short_description || product.name,
                                                url: window.location.href,
                                            }).catch(() => {});
                                        } else {
                                            navigator.clipboard.writeText(window.location.href);
                                            toast.success("Link copied to clipboard!");
                                        }
                                    }}
                                    className="h-8 w-8 flex items-center justify-center text-gray-500 hover:text-primary transition-colors shrink-0 rounded-lg hover:bg-gray-100"
                                    aria-label="Share product"
                                >
                                    <Share2 size={18} />
                                </button>
                            </div>

                            {/* Desktop Product Info */}
                            <div className="hidden md:block">
                                <div className="flex items-start justify-between gap-3 mb-2">
                                    <ProductInfo
                                        name={product.name}
                                        shortDescription={product.short_description}
                                        price={displayPrice}
                                        originalPrice={displayOriginalPrice}
                                        rating={product.rating_average || 0}
                                        reviewCount={product.rating_count || 0}
                                    />
                                    <button
                                        onClick={() => {
                                            if (navigator.share) {
                                                navigator.share({
                                                    title: product.name,
                                                    text: product.short_description || product.name,
                                                    url: window.location.href,
                                                }).catch(() => {});
                                            } else {
                                                navigator.clipboard.writeText(window.location.href);
                                                toast.success("Link copied to clipboard!");
                                            }
                                        }}
                                        className="h-10 w-10 flex items-center justify-center text-gray-500 hover:text-primary transition-colors shrink-0 mt-1 rounded-lg hover:bg-gray-100"
                                        aria-label="Share product"
                                    >
                                        <Share2 size={20} />
                                    </button>
                                </div>
                            </div>

                            {/* Mobile Product Info (without name) */}
                            <div className="md:hidden space-y-2">
                                <div className="flex items-center gap-1.5">
                                    <div className="flex text-yellow-400">
                                        {[...Array(5)].map((_, i) => (
                                            <span key={i} className={`text-xs ${i < Math.floor(product.rating_average || 0) ? "text-yellow-400" : "text-gray-200"}`}>★</span>
                                        ))}
                                    </div>
                                    {product.rating_count > 0 ? (
                                        <span className="text-xs text-gray-600 font-semibold">
                                            {product.rating_average?.toFixed(1) || "0"} • {product.rating_count} {product.rating_count === 1 ? "Rating" : "Ratings"}
                                        </span>
                                    ) : (
                                        <span className="text-xs text-gray-400 font-medium">No ratings yet</span>
                                    )}
                                </div>

                                {/* Mobile Short Description */}
                                {product.short_description && (
                                    <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">
                                        {product.short_description}
                                    </p>
                                )}
                                <div className="flex flex-wrap items-baseline gap-2">
                                    <div className="flex items-baseline gap-0.5">
                                        <span className="text-base font-semibold text-gray-700">₹</span>
                                        <span className="text-2xl font-bold text-gray-900 tracking-tight">
                                            {(displayPrice || 0).toLocaleString()}
                                        </span>
                                    </div>
                                    {displayOriginalPrice && (
                                        <div className="flex items-center gap-2 bg-green-50 px-2.5 py-1 rounded-lg border border-green-100">
                                            <span className="text-xs text-gray-500 line-through">
                                                ₹{(displayOriginalPrice || 0).toLocaleString()}
                                            </span>
                                            <span className="text-[10px] font-bold text-green-600 uppercase">
                                                ({Math.round(((displayOriginalPrice - displayPrice) / displayOriginalPrice) * 100)}% OFF)
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>


                            {/* Stock Info */}
                            {!isOutOfStock && selectedVariant && selectedVariant.stock > 0 && selectedVariant.stock <= 5 && (
                                <div className="py-1 md:py-2">
                                    <p className="text-[10px] md:text-xs font-bold text-orange-600 animate-pulse">
                                        Only {selectedVariant.stock} left in stock - order soon!
                                    </p>
                                </div>
                            )}
                        </div>

                        {/* Variants Block with Size Chart Button */}
                        {uiVariants.length > 0 && (
                            <div className="bg-white rounded-lg border border-gray-200 p-4 md:p-6 shadow-sm space-y-4 md:space-y-5">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-sm md:text-base font-bold text-gray-900 uppercase tracking-wide">Select Options</h3>
                                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                    <SizeChartDialog
                                        sizeChartUrl={(product as any).size_chart_url}
                                        sizeChartTable={(product as any).size_chart_table}
                                        sizeChartColumns={(product as any).size_chart_columns}
                                        sizeChartGuidelines={(product as any).size_chart_guidelines}
                                    />
                                </div>
                                <ProductVariants
                                    variants={uiVariants}
                                    selectedVariant={selectedVariant}
                                    onVariantChange={handleVariantChange}
                                    productImage={product.primary_image_url || product.image_urls?.[0] || ""}
                                />
                                
                                {/* Quantity Adjuster */}
                                <div className="flex items-center gap-3 pt-2 border-t border-gray-100">
                                    <span className="text-xs md:text-sm font-bold text-gray-700">Quantity:</span>
                                    <div className="flex items-center bg-gray-50 border border-gray-100 rounded-lg h-10 px-2 justify-between">
                                        <button
                                            onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                            className="h-8 w-8 flex items-center justify-center text-gray-500 hover:text-primary transition-all text-lg font-bold rounded-lg hover:bg-white hover:shadow-sm"
                                        >
                                            −
                                        </button>
                                        <div className="flex flex-col items-center min-w-[40px]">
                                            <span className="font-extrabold text-gray-900 leading-none text-sm">{quantity}</span>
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
                                            className="h-8 w-8 flex items-center justify-center text-gray-500 hover:text-primary transition-all text-lg font-bold rounded-lg hover:bg-white hover:shadow-sm"
                                        >
                                            +
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Action Buttons (Desktop) */}
                        <div className="hidden md:flex flex-col gap-3 py-2">
                            <div className="flex items-center gap-3">
                                {/* Wishlist Button */}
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
                                    className={`h-12 px-4 rounded-lg border-2 transition-all flex items-center justify-center gap-2 ${
                                        isInWishlist(String(product.id))
                                            ? "border-primary bg-primary/10 text-primary"
                                            : "border-gray-200 text-gray-600 hover:border-primary/50 hover:text-primary"
                                    }`}
                                >
                                    <Heart size={18} fill={isInWishlist(String(product.id)) ? "currentColor" : "none"} />
                                    <span className="text-sm font-bold">WISHLIST</span>
                                </button>

                                {/* Add to Cart / Go to Cart */}
                                {isInCart ? (
                                    <button
                                        onClick={() => router.push("/cart")}
                                        className="flex-1 h-12 rounded-lg font-bold text-sm border-2 transition-all flex items-center justify-center gap-2 border-primary text-primary hover:bg-primary/5 active:scale-95"
                                    >
                                        Go to Cart
                                    </button>
                                ) : (
                                    <button
                                        onClick={handleAddToCart}
                                        disabled={!!isOutOfStock}
                                        className={`flex-1 h-12 rounded-lg font-bold text-sm border-2 transition-all flex items-center justify-center gap-2 ${
                                            isOutOfStock
                                                ? "bg-gray-50 border-transparent text-gray-300 cursor-not-allowed"
                                                : "bg-primary text-white hover:bg-primary/90 active:scale-95"
                                        }`}
                                    >
                                        {isOutOfStock ? "Out of Stock" : "ADD TO BAG"}
                                    </button>
                                )}

                                {/* Buy Now */}
                                {!isOutOfStock && (
                                    <button
                                        onClick={handleBuyNow}
                                        className="flex-1 h-12 rounded-lg font-bold text-sm border-2 transition-all items-center justify-center gap-2 bg-primary text-white hover:bg-primary/90 active:scale-95"
                                    >
                                        Buy Now
                                    </button>
                                )}
                            </div>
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
                            <section className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
                                <h2 className="text-xl font-black font-playfair-custom text-gray-900 mb-4">Product Details</h2>
                                <div className="prose prose-neutral prose-sm max-w-none text-gray-700 leading-relaxed whitespace-pre-line">
                                    {product.description}
                                </div>
                            </section>
                        )}

                        {/* Frequently Bought Together */}
                        {!isOutOfStock && similarProducts.length > 0 && (
                            <section className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
                                <h2 className="text-sm font-bold tracking-[0.2em] uppercase text-gray-500 mb-4">
                                    Frequently Bought Together
                                </h2>
                                <div className="flex flex-col sm:flex-row items-center gap-4">
                                    <div className="flex items-center gap-3">
                                        <div className="relative w-20 h-24 rounded-lg overflow-hidden border border-neutral-100 shrink-0">
                                            <Image
                                                src={product.primary_image_url || product.image_urls?.[0] || (displayImages.length > 0 ? displayImages[0] : "")}
                                                alt={product.name}
                                                fill
                                                className="object-cover"
                                            />
                                        </div>
                                        <span className="text-xl font-light text-neutral-300 group-hover:text-primary transition-colors">
                                            +
                                        </span>
                                        <div className="relative w-24 h-24 group cursor-pointer shrink-0">
                                            <div className="absolute inset-0 rounded-lg overflow-hidden border border-neutral-100">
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
                                                className="rounded-lg border-primary text-primary hover:bg-primary/5 font-bold text-[11px] h-9"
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
                <div className="mt-6 md:mt-8 space-y-6 md:space-y-8">
                    {/* Reviews Section */}
                    <section id="reviews" className="scroll-mt-32 max-w-4xl mx-auto w-full">
                        <ReviewsSection reviews={reviews} productId={product.id} totalReviews={totalReviews} />
                    </section>

                    {/* Carousels */}
                    <div className="space-y-4 md:space-y-6">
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

            {/* Mobile Bottom Bar */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 md:hidden z-50 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] safe-area-bottom">
                <div className="flex items-center gap-2.5">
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
                        className={`h-12 w-12 shrink-0 rounded-lg border-2 flex items-center justify-center transition-all active:scale-90 ${
                            isInWishlist(String(product.id))
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-gray-200 text-gray-400 hover:border-primary/50"
                        }`}
                        aria-label={isInWishlist(String(product.id)) ? "Remove from Wishlist" : "Add to Wishlist"}
                    >
                        <Heart size={18} fill={isInWishlist(String(product.id)) ? "currentColor" : "none"} />
                    </button>
                    {isInCart ? (
                        <button
                            onClick={() => router.push("/cart")}
                            className="flex-1 h-12 rounded-lg font-bold text-xs border-2 transition-all border-primary text-primary bg-white hover:bg-primary/5 active:scale-95 flex items-center justify-center"
                        >
                            Go to Cart
                        </button>
                    ) : (
                        <button
                            onClick={handleAddToCart}
                            disabled={!!isOutOfStock}
                            className={`flex-1 h-12 rounded-lg font-bold text-xs border-2 transition-all flex items-center justify-center ${
                                isOutOfStock
                                    ? "bg-gray-50 border-gray-200 text-gray-400 cursor-not-allowed"
                                    : "bg-primary text-white hover:bg-primary/90 active:scale-95"
                            }`}
                        >
                            {isOutOfStock ? "Out of Stock" : "Add to Bag"}
                        </button>
                    )}
                    {!isOutOfStock && (
                        <button
                            onClick={handleBuyNow}
                            className="flex-1 h-12 rounded-lg font-bold text-xs transition-all bg-primary text-white hover:bg-primary/90 active:scale-95 flex items-center justify-center"
                        >
                            Buy Now
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
