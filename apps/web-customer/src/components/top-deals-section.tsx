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
}

interface TopDealsSectionProps {
    products: Product[];
    title?: string;
}

export function TopDealsSection({ products, title = "Top Deals" }: TopDealsSectionProps) {
    if (!products || products.length === 0) {
        return null;
    }

    return (
        <section className="bg-white py-6">
            <div className="px-4 mb-4">
                <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-gray-900">{title}</h2>
                    <div className="flex-1 h-[2px] bg-orange-500"></div>
                </div>
            </div>
            <div className="px-4 overflow-x-auto">
                <div className="flex gap-4 min-w-max pb-2">
                    {products.map((product) => (
                        <Link
                            key={product.id}
                            href={`/products/${product.slug}`}
                            className="flex-shrink-0 w-[160px] group"
                        >
                            <div className="relative w-full aspect-[3/4] rounded-lg overflow-hidden bg-gray-100 mb-2">
                                <Image
                                    src={product.image}
                                    alt={product.name}
                                    fill
                                    sizes="160px"
                                    className="object-cover group-hover:scale-105 transition-transform"
                                />
                            </div>
                            <h3 className="text-sm font-medium text-gray-900 mb-1 line-clamp-2">{product.name}</h3>
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-gray-900">₹{product.price.toLocaleString()}</span>
                                {product.originalPrice && product.originalPrice > product.price && (
                                    <span className="text-xs text-gray-500 line-through">
                                        ₹{product.originalPrice.toLocaleString()}
                                    </span>
                                )}
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
}
