"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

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
}

interface ProductCardProps {
    product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
    const [isHovered, setIsHovered] = useState(false);
    const isOutOfStock = product.inStock === false;

    return (
        <div
            className="group relative transition-all duration-300 hover:-translate-y-2"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-gray-100 relative mb-4 shadow-sm group-hover:shadow-xl transition-all duration-500">
                <Link href={`/products/${product.slug}`}>
                    <Image
                        src={product.image}
                        alt={product.name}
                        fill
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
                        <span className="px-3 py-1 bg-white/90 backdrop-blur-sm text-xs font-bold uppercase tracking-wider text-gray-900 rounded-full shadow-sm">
                            New
                        </span>
                    )}
                    {product.originalPrice && (
                        <span className="px-3 py-1 bg-[var(--secondary)] text-white text-xs font-bold uppercase tracking-wider rounded-full shadow-sm">
                            - {Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                        </span>
                    )}
                </div>

                {/* Quick Actions */}
                <div
                    className={`absolute bottom-4 left-4 right-4 md:bottom-6 md:left-6 md:right-6 flex gap-2 justify-end transition-all duration-300 opacity-100 translate-y-0 md:opacity-0 md:translate-y-4 ${
                        isHovered ? "md:opacity-100 md:translate-y-0" : ""
                    }`}
                >
                    {isOutOfStock ? (
                        <button
                            disabled
                            className="md:flex-1 bg-gray-400 text-white p-1.5 md:py-3 rounded-xl font-semibold text-sm shadow-lg cursor-not-allowed flex items-center justify-center gap-2"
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
                        <button className="md:flex-1 bg-white text-gray-900 p-1.5 md:py-3 rounded-xl font-semibold text-sm shadow-lg hover:bg-[var(--primary)] hover:text-white transition-colors flex items-center justify-center gap-2 cursor-pointer">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                />
                            </svg>
                            <span className="hidden md:inline">Add to Cart</span>
                        </button>
                    )}
                    <button
                        className="p-1.5 md:p-3 bg-white text-gray-900 rounded-xl shadow-lg hover:text-red-500 transition-colors cursor-pointer"
                        aria-label="Add to Wishlist"
                    >
                        <svg className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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

            {/* Product Info */}
            <div className="mt-2">
                <p className="text-xs text-gray-500 mb-1 uppercase tracking-wide">{product.category}</p>
                <Link href={`/products/${product.slug}`}>
                    <h3 className="font-semibold text-sm md:text-base text-gray-900 mb-1 group-hover:text-[var(--primary)] transition-colors line-clamp-2">
                        {product.name}
                    </h3>
                </Link>
                <div className="flex items-center gap-2">
                    <span className="font-bold text-sm md:text-base text-gray-900">₹{product.price.toLocaleString()}</span>
                    {product.originalPrice && (
                        <span className="text-sm text-gray-400 line-through">
                            ₹{product.originalPrice.toLocaleString()}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
}
