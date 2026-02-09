"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { Heart, ShoppingCart, Star } from "lucide-react";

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
}

interface ProductCardProps {
    product: Product;
    hideActions?: boolean;
    isPromotion?: boolean; // Show discount badge for Special Deals
}

export function ProductCard({ product, hideActions = false, isPromotion = false }: ProductCardProps) {
    const router = useRouter();
    const [isHovered, setIsHovered] = useState(false);
    const isOutOfStock = product.inStock === false;

    const { user, isLoading: isAuthLoading } = useAuth();
    const isAuthenticated = !!user;
    const { addItem } = useCartStore();
    const { toggleWishlist, isInWishlist } = useWishlistStore();
    // Use useSyncExternalStore for hydration-safe client detection
    // This avoids the "setState in useEffect" lint warning
    const isMounted = useSyncExternalStore(
        () => () => {}, // subscribe (noop)
        () => true, // getSnapshot (client)
        () => false, // getServerSnapshot (server)
    );

    const isWishlisted = isMounted && isInWishlist(String(product.id));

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

        // Single variant - add directly to cart
        const variant = product.singleVariant;
        const variantLabel = `${variant.color || "Default"}${variant.size && variant.size !== "One Size" ? ` / ${variant.size}` : ""}`;

        const success = await addItem({
            id: variant.id,
            productId: String(product.id),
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
            isAvailable: product.isActive !== false,
        });

        if (success) {
            toast.success(`${product.name} added to cart!`);
        } else {
            toast.error("Cart is full! Maximum 15 products allowed.");
        }
    };

    return (
        <div
            className="group relative rounded-2xl bg-white shadow-md overflow-hidden transition-all hover:shadow-lg"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className="aspect-4/5 w-full overflow-hidden relative">
                <Link href={`/products/${product.slug}`} className="relative block w-full h-full">
                    <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 20vw"
                        className={`object-cover transition-transform duration-300 ${
                            isHovered ? "scale-105" : "scale-100"
                        } ${isOutOfStock ? "opacity-60" : ""}`}
                    />
                </Link>

                {/* Status Badges */}
                {isOutOfStock && (
                    <div className="absolute top-2 left-2 pointer-events-none">
                        <span className="px-2 py-1 bg-gray-800/90 backdrop-blur-sm text-white text-[9px] font-bold uppercase tracking-wider rounded-md shadow-sm">
                            Sold Out
                        </span>
                    </div>
                )}

                {/* Discount Badge - Only for Special Deals (promotions) */}
                {isPromotion && !isOutOfStock && product.originalPrice && product.originalPrice > product.price && (
                    <div className="absolute top-2 left-2 pointer-events-none">
                        <span className="px-2 py-1 bg-red-500 text-white text-[9px] font-bold uppercase tracking-wider rounded-md shadow-sm">
                            {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% OFF
                        </span>
                    </div>
                )}

                {/* Wishlist Button - Pink circle like rorcostumes */}
                <button
                    onClick={(e) => {
                        e.preventDefault();
                        toggleWishlist({
                            id: String(product.id),
                            productId: String(product.id),
                            name: product.name,
                            price: product.price,
                            originalPrice: product.originalPrice,
                            image: product.image,
                            slug: product.slug,
                            inStock: product.inStock !== false,
                        });
                    }}
                    className={`absolute top-3 right-3 w-8 h-8 flex items-center justify-center rounded-full shadow-md transition-all z-20 ${
                        isWishlisted ? "bg-primary text-white" : "bg-primary/70 text-white hover:bg-primary"
                    }`}
                >
                    <Heart size={16} fill={isWishlisted ? "currentColor" : "none"} />
                </button>
            </div>

            {/* Product Info - rorcostumes style */}
            <div className="p-3 flex flex-col gap-1 bg-white">
                {product.category && (
                    <span className="text-[10px] font-semibold text-slate-800 uppercase tracking-wider">
                        {product.category}
                    </span>
                )}
                <Link href={`/products/${product.slug}`} className="block hover:text-primary transition-colors">
                    <h3 className="text-sm font-medium text-gray-900 line-clamp-1 leading-snug">
                        {product.name}
                    </h3>
                </Link>
                <div className="flex items-baseline gap-1.5 mt-1">
                    <span className="text-base font-bold text-gray-900">₹{Math.floor(product.price)}</span>
                    {product.originalPrice && product.originalPrice > product.price && (
                        <span className="text-xs text-gray-400 line-through">₹{Math.floor(product.originalPrice)}</span>
                    )}
                </div>
                {/* Rating and Urgency Row */}
                <div className="flex items-center justify-between mt-1">
                    {/* Star Rating */}
                    {product.ratingAverage && product.ratingAverage > 0 ? (
                        <div className="flex items-center gap-1">
                            <div className="flex bg-green-50 px-1.5 py-0.5 rounded text-[10px] font-bold text-green-700 items-center gap-0.5">
                                {product.ratingAverage.toFixed(1)} <Star size={10} fill="currentColor" />
                            </div>
                            {product.ratingCount && product.ratingCount > 0 && (
                                <span className="text-[9px] text-gray-400">({product.ratingCount})</span>
                            )}
                        </div>
                    ) : (
                        <div /> /* Empty div for flex spacing */
                    )}
                    {/* Urgency Badge - Only X left */}
                    {product.stockQuantity && product.stockQuantity > 0 && product.stockQuantity <= 5 && !isOutOfStock && (
                        <span className="text-[9px] font-semibold text-orange-600">
                            Only {product.stockQuantity} left!
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}
