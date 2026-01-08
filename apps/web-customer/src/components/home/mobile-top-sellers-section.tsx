"use client";

import Link from "next/link";
import Image from "next/image";

interface Product {
    id: string;
    name: string;
    slug: string;
    image: string;
    price: number;
    originalPrice?: number;
    viewCount?: number; // Placeholder - would need to be fetched from analytics
}

interface MobileTopSellersSectionProps {
    title?: string;
    products: Product[];
    location?: string;
}

/**
 * Mobile Top Sellers Section - 2 Column Grid
 * Purpose: Social proof and high-conversion product discovery
 */
export function MobileTopSellersSection({
    title = "Top Sellers",
    products,
    location,
}: MobileTopSellersSectionProps) {
    if (!products || products.length === 0) {
        return null;
    }

    // Generate random view counts if not provided (placeholder)
    const productsWithViews = products.map((product) => ({
        ...product,
        viewCount: product.viewCount || Math.floor(Math.random() * 1000) + 50,
    }));

    const sectionTitle = location ? `${title} in ${location}` : title;

    return (
        <section className="py-6 px-4 bg-white">
            <h2 className="text-lg font-bold text-gray-900 mb-4">{sectionTitle}</h2>

            <div className="grid grid-cols-2 gap-3">
                {productsWithViews.map((product) => (
                    <Link
                        key={product.id}
                        href={`/products/${product.slug}`}
                        className="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                    >
                        {/* Product Image */}
                        <div className="relative aspect-square w-full">
                            <Image
                                src={product.image}
                                alt={product.name}
                                fill
                                className="object-cover"
                                sizes="(max-width: 768px) 50vw, 25vw"
                            />
                        </div>

                        {/* Product Info */}
                        <div className="p-3">
                            <h3 className="font-medium text-sm text-gray-900 mb-1.5 line-clamp-2 h-10">
                                {product.name}
                            </h3>

                            {/* Price */}
                            <div className="flex items-center gap-2 mb-2">
                                <span className="font-semibold text-base text-gray-900">
                                    ₹{product.price.toLocaleString("en-IN")}
                                </span>
                                {product.originalPrice && product.originalPrice > product.price && (
                                    <span className="text-xs text-gray-500 line-through">
                                        ₹{product.originalPrice.toLocaleString("en-IN")}
                                    </span>
                                )}
                            </div>

                            {/* Views Count */}
                            <div className="flex items-center gap-1 text-xs text-gray-500">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                                    />
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                                    />
                                </svg>
                                <span>{product.viewCount} views</span>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}
