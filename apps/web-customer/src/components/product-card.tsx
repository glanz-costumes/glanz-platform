"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, memo } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { Heart, ShoppingCart, Star, ImageIcon } from "lucide-react";
import { getEstimatedDeliveryDate } from "@/lib/utils";

// Variant info for single-variant quick add
export interface ProductVariantInfo {
    id: string;
    price: number;
    originalPrice?: number;
    color?: string;
    size?: string;
    stock: number;
}

export interface Product {
    id: string | number;
    productId?: string;
    name: string;
    price: number;
    originalPrice?: number;
    image: string;
    category?: string;
    slug: string;
    isNew?: boolean;
    inStock?: boolean;
    isActive?: boolean;
    // Rating info
    ratingAverage?: number;
    ratingCount?: number;
    // Stock for urgency badge
    stockQuantity?: number;
    // Variant info for smart add-to-cart
    variantCount?: number;
    singleVariant?: ProductVariantInfo;
    colorId?: string;
    colorName?: string;
    isFeatured?: boolean;
}

interface ProductCardProps {
    product: Product;
    hideActions?: boolean;
    showDiscount?: boolean; // Default to true
}

function ProductCardInner({ product, hideActions = false, showDiscount = true }: ProductCardProps) {
    const router = useRouter();
    const [isHovered, setIsHovered] = useState(false);
    const [imgError, setImgError] = useState(false);
    const [isImgLoading, setIsImgLoading] = useState(true);
    const isOutOfStock = product.inStock === false;
    const isUnavailable = product.isActive === false;

    const { user, isLoading: isAuthLoading } = useAuth();
    const isAuthenticated = !!user;
    const { addItem } = useCartStore();
    const { toggleWishlist, isInWishlist } = useWishlistStore();
    const [isMounted, setIsMounted] = useState(false);
    useEffect(() => {
        setIsMounted(true);
    }, []);

    const isWishlisted = isMounted && isInWishlist(String(product.productId || product.id), product.colorId);

    // Smart Add to Cart handler
    const handleAddToCart = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        // If multiple variants or no variant info, redirect to product page
        if (!product.singleVariant || (product.variantCount && product.variantCount > 1)) {
            router.push(`/products/${product.slug}`);
            toast.error("Please select a variant");
            return;
        }

        // Check if user is authenticated
        if (!isAuthLoading && !isAuthenticated) {
            toast.error("Please login to add items to cart");
            router.push("/login");
            return;
        }

        if (isUnavailable) {
            toast.error("This product is no longer available");
            return;
        }

        // Single variant - add directly to cart
        const variant = product.singleVariant;
        const variantLabel = `${variant.color || "Default"}${variant.size && variant.size !== "One Size" ? ` / ${variant.size}` : ""}`;

        const success = await addItem({
            id: variant.id,
            productId: String(product.productId || product.id),
            variantId: variant.id,
            name: product.name,
            price: variant.price,
            originalPrice: variant.originalPrice,
            image: product.image,
            variant: variantLabel,
            color: variant.color,
            size: variant.size,
            quantity: 1,
            slug: product.slug,
            stock: variant.stock,
            isAvailable: !isUnavailable,
        });

        if (success) {
            toast.success(`${product.name} added to cart!`);
        } else {
            toast.error("Cart is full! Maximum 15 products allowed.");
        }
    };

    return (
        <div
            className="group relative rounded-xl bg-white transition-all duration-300 hover:-translate-y-1"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className="aspect-[3/4] w-full overflow-hidden relative rounded-xl bg-gray-50 border border-gray-100 shadow-sm">
                <Link 
                    href={`/products/${product.slug}${product.colorName ? `?color=${product.colorName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : ""}`} 
                    className="relative block w-full h-full"
                    onClick={() => {
                        /*
                        console.log(`[ProductCard] Navigating to ${product.name}`, { 
                            slug: product.slug, 
                            colorName: product.colorName,
                            image: product.image 
                        });
                        */
                    }}
                >
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-gray-100 group-hover:bg-gray-200 transition-colors duration-500">
                        {product.image ? (
                            <Image
                                src={imgError ? "" : product.image}
                                alt={product.name}
                                fill
                                className={`object-cover transition-all duration-700 group-hover:scale-110 ${
                                    imgError ? "opacity-0" : "opacity-100"
                                }`}
                                sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 25vw"
                                onLoad={() => setIsImgLoading(false)}
                                onError={() => setImgError(true)}
                                priority={product.isFeatured}
                            />
                        ) : (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 gap-2">
                                <ImageIcon size={40} strokeWidth={1.5} className="opacity-50" />
                                <span className="text-[10px] uppercase tracking-wider font-bold opacity-30">No Image</span>
                            </div>
                        )}

                        {/* Error State Placeholder */}
                        {imgError && product.image && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 gap-2 bg-gray-100">
                                <ImageIcon size={40} strokeWidth={1.5} className="opacity-50" />
                                <span className="text-[10px] uppercase tracking-wider font-bold opacity-30">Image Unavailable</span>
                            </div>
                        )}
                    </div>
                </Link>

                {/* Internal Rating Badge - Extremely Compact */}
                {product.ratingAverage !== undefined && product.ratingAverage > 0 && (
                    <div className="absolute bottom-2 left-2 z-20">
                        <div className="flex items-center gap-0.5 bg-white/95 backdrop-blur-xs px-1.5 py-0.5 rounded shadow-sm border border-white/20">
                            <span className="text-[9px] font-black text-gray-900">{product.ratingAverage.toFixed(1)}</span>
                            <Star size={8} className="text-green-600 fill-green-600" />
                        </div>
                    </div>
                )}

                {/* Status Badges */}
                <div className="absolute top-2 left-2 flex flex-col gap-1 z-20">
                    {product.isNew && (
                        <span className="px-1.5 py-0.5 bg-primary text-white text-[7px] font-black uppercase tracking-widest rounded shadow-md">
                            New
                        </span>
                    )}
                    {isOutOfStock && !isUnavailable && (
                        <span className="px-1.5 py-0.5 bg-gray-500 text-white text-[7px] font-black uppercase tracking-widest rounded shadow-md">
                            Out of Stock
                        </span>
                    )}
                    {isUnavailable && (
                        <span className="px-1.5 py-0.5 bg-red-600 text-white text-[7px] font-black uppercase tracking-widest rounded shadow-md">
                            Unavailable
                        </span>
                    )}
                </div>

                {/* Wishlist Button - Boxy Style */}
                <button
                    suppressHydrationWarning
                    onClick={(e) => {
                        e.preventDefault();
                        toggleWishlist({
                            id: `${product.productId || product.id}-${product.colorId || "default"}`,
                            productId: String(product.productId || product.id),
                            name: product.name,
                            price: product.price,
                            originalPrice: product.originalPrice,
                            image: product.image,
                            slug: product.slug,
                            colorId: product.colorId,
                            colorName: product.colorName,
                            inStock: product.inStock !== false,
                        });
                    }}
                    aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
                    className={`absolute top-2 right-2 w-7 h-7 flex items-center justify-center rounded-md shadow-lg transition-all z-20 ${
                        isWishlisted ? "bg-primary text-white" : "bg-white/80 backdrop-blur-md text-gray-900 hover:bg-white"
                    }`}
                >
                    <Heart size={14} fill={isWishlisted ? "currentColor" : "none"} className={isWishlisted ? "" : "text-gray-400"} />
                </button>
            </div>

            {/* Product Info - Sleek & Dense */}
            <div className="p-2 sm:p-3 flex flex-col items-center text-center gap-0.5 sm:gap-1.5">
                <Link 
                    href={`/products/${product.slug}${product.colorName ? `?color=${product.colorName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` : ""}`} 
                    className="block w-full group/title"
                >
                    <h3 className={`text-sm sm:text-[15px] font-bold text-gray-900 truncate leading-snug group-hover/title:text-primary transition-colors uppercase tracking-tight ${isUnavailable ? "opacity-40" : ""}`}>
                        {product.name}
                        {product.colorName ? ` - ${product.colorName}` : ""}
                    </h3>
                </Link>
                
                {/* Price Display */}
                <div className="flex flex-col sm:flex-row items-center gap-0.5 sm:gap-2">
                    <span className="text-[13px] sm:text-lg font-black text-gray-900">
                        ₹{product.price.toLocaleString()}
                    </span>
                    {product.originalPrice && product.originalPrice > product.price && (
                        <span className="text-[9px] sm:text-xs font-medium text-gray-600 line-through">
                            ₹{product.originalPrice.toLocaleString()}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}

export const ProductCard = memo(ProductCardInner);
ProductCard.displayName = "ProductCard";
