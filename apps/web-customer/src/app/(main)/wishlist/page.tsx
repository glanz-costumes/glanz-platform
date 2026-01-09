"use client";

import Link from "next/link";
import { useEffect } from "react";
import { ProductCard } from "@/components/product-card";
import { useWishlistStore } from "@/stores/use-wishlist-store";
import { useAuth } from "@/hooks/use-auth";

export default function WishlistPage() {
    const { items, fetchWishlist } = useWishlistStore();
    const { user } = useAuth();

    // Sync remote wishlist on mount if user is logged in
    useEffect(() => {
        if (user) {
            fetchWishlist();
        }
    }, [user, fetchWishlist]);

    return (
        <div className="container mx-auto px-4 py-8 min-h-[60vh]">
            <h1 className="text-3xl font-bold mb-8 text-gray-900">My Wishlist</h1>

            {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 bg-gray-50 rounded-2xl">
                    <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-6">
                        <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                            />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 mb-2">Your wishlist is empty</h2>
                    <p className="text-gray-500 mb-8 max-w-md text-center">
                        Explore our collection and add your favorite items to your wishlist to save them for later.
                    </p>
                    <Link
                        href="/products"
                        className="px-8 py-3 bg-primary text-white font-semibold rounded-xl hover:opacity-90 transition-opacity shadow-lg shadow-primary/25"
                    >
                        Start Shopping
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6 lg:gap-8">
                    {items.map((item) => (
                        <ProductCard
                            key={item.id}
                            product={{
                                id: item.productId,
                                name: item.name,
                                price: item.price,
                                originalPrice: item.originalPrice,
                                image: item.image,
                                slug: item.slug,
                                inStock: item.inStock,
                                // Assuming basic product structure for card display
                                // Ideally fetch full product data or store enough in wishlist
                            }}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
