"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
import { useCartStore } from "@/stores/use-cart-store";
import { useWishlistStore } from "@/stores/use-wishlist-store";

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
    // Variant info for smart add-to-cart
    variantCount?: number;
    singleVariant?: ProductVariantInfo;
}

interface ProductCardProps {
    product: Product;
    hideActions?: boolean;
}

export function ProductCard({ product, hideActions = false }: ProductCardProps) {
    const router = useRouter();
    const [isHovered, setIsHovered] = useState(false);
    const [isAdding, setIsAdding] = useState(false);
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
        () => false // getServerSnapshot (server)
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

        setIsAdding(true);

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

        setIsAdding(false); // Removed timeout for snappier feel, or keep it if desired
    };

    return (
        <div
            className="group relative transition-all duration-300 sm:hover:-translate-y-2"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className="aspect-3/4 w-full overflow-hidden rounded-2xl bg-gray-100 relative mb-4 shadow-sm group-hover:shadow-xl transition-all duration-500">
                <Link href={`/products/${product.slug}`} className="relative block w-full h-full">
                    <Image
                        src={product.image}
                        alt={product.name}
                        fill
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        className={`object-cover transition-all duration-700 ease-out ${
                            isHovered ? "scale-110" : "scale-100"
                        } ${isOutOfStock ? "opacity-60" : ""}`}
                    />
                </Link>

                {/* Badges */}
                <div className="absolute top-3 left-3 flex flex-col gap-2">
                    {isOutOfStock && (
                        <span className="px-3 py-1 bg-gray-800 text-white text-xs font-bold uppercase tracking-wider rounded-full shadow-sm">
                            Out of Stock
                        </span>
                    )}
                    {product.isNew && !isOutOfStock && (
                        <span className="px-3 py-1 w-max bg-white/90 backdrop-blur-sm text-xs font-bold uppercase tracking-wider text-gray-900 rounded-full shadow-sm">
                            New
                        </span>
                    )}
                    {product.originalPrice && (
                        <span className="px-3 w-max py-1 bg-secondary text-white text-xs font-bold uppercase tracking-wider rounded-full shadow-sm">
                            {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}% Off
                        </span>
                    )}
                </div>

                {/* Quick Actions */}
                {!hideActions && (
                    <div
                        className={`absolute bottom-4 left-4 right-4 md:bottom-6 md:left-6 md:right-6 flex gap-2 justify-end transition-all duration-300 opacity-100 translate-y-0 md:opacity-0 md:translate-y-4 ${
                            isHovered ? "md:opacity-100 md:translate-y-0" : ""
                        }`}
                    >
                        {isOutOfStock ? (
                            <button
                                disabled
                                className="md:flex-1 bg-gray-400 text-white p-1.5 md:py-3 rounded-xl font-semibold text-sm shadow-lg cursor-not-allowed sm:flex hidden items-center justify-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
                                    />
                                </svg>
                                <span className="hidden md:inline">Out of Stock</span>
                            </button>
                        ) : (
                            <button
                                onClick={handleAddToCart}
                                disabled={isAdding}
                                className="md:flex-1 bg-white text-gray-900 p-1.5 md:py-3 rounded-xl font-semibold text-sm shadow-lg hover:bg-primary hover:text-white transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                            >
                                {isAdding ? (
                                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                        <circle
                                            className="opacity-25"
                                            cx="12"
                                            cy="12"
                                            r="10"
                                            stroke="currentColor"
                                            strokeWidth="4"
                                        />
                                        <path
                                            className="opacity-75"
                                            fill="currentColor"
                                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                        />
                                    </svg>
                                ) : (
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                        />
                                    </svg>
                                )}
                                <span className="hidden md:inline">{isAdding ? "Adding..." : "Add to Cart"}</span>
                            </button>
                        )}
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
                            className={`p-1.5 md:p-3 bg-white rounded-xl shadow-lg transition-colors cursor-pointer ${
                                isWishlisted ? "text-red-500 hover:text-red-600" : "text-gray-900 hover:text-red-500"
                            }`}
                            aria-label={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
                        >
                            <svg
                                className="w-4 h-4 md:w-5 md:h-5"
                                fill={isWishlisted ? "currentColor" : "none"}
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
                )}
            </div>

            {/* Product Info */}
            <div className="mt-2">
                <p className="text-xs text-gray-500 mb-1 uppercase tracking-wide">{product.category}</p>
                <Link href={`/products/${product.slug}`}>
                    <h3 className="font-semibold text-sm md:text-base text-gray-900 mb-1 group-hover:text-primary transition-colors line-clamp-2">
                        {product.name}
                    </h3>
                </Link>
                <div className="flex items-center gap-2">
                    <span className="font-bold text-sm md:text-base text-primary">₹{product.price.toFixed(2)}</span>
                    {product.originalPrice && (
                        <span className="text-sm text-gray-400 line-through">₹{product.originalPrice.toFixed(2)}</span>
                    )}
                </div>
            </div>
        </div>
    );
}
