"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductInfo } from "@/components/product/product-info";
import { ProductVariants, Variant } from "@/components/product/product-variants";
import { SellerInfo } from "@/components/product/seller-info";
import { ReviewsSection } from "@/components/product/reviews-section";
import { ProductCarousel } from "@/components/product/product-carousel";
import { Product } from "@/components/product-card";

// Mock Variant Data
const MOCK_VARIANTS: Variant[] = [
    { id: "1", color: "Ocean Blue", colorCode: "#2563EB", size: "S", price: 1299, originalPrice: 1999, stock: 10 },
    { id: "2", color: "Ocean Blue", colorCode: "#2563EB", size: "M", price: 1299, originalPrice: 1999, stock: 15 },
    { id: "3", color: "Ocean Blue", colorCode: "#2563EB", size: "L", price: 1299, originalPrice: 1999, stock: 8 },
    { id: "4", color: "Ocean Blue", colorCode: "#2563EB", size: "XL", price: 1399, originalPrice: 2099, stock: 5 },

    { id: "5", color: "Rose Red", colorCode: "#E11D48", size: "S", price: 1299, originalPrice: 1999, stock: 12 },
    { id: "6", color: "Rose Red", colorCode: "#E11D48", size: "M", price: 1299, originalPrice: 1999, stock: 0 },
    { id: "7", color: "Rose Red", colorCode: "#E11D48", size: "L", price: 1299, originalPrice: 1999, stock: 20 },

    { id: "8", color: "Classic Black", colorCode: "#111827", size: "S", price: 1299, originalPrice: 1999, stock: 25 },
    { id: "9", color: "Classic Black", colorCode: "#111827", size: "M", price: 1299, originalPrice: 1999, stock: 30 },
    { id: "10", color: "Classic Black", colorCode: "#111827", size: "L", price: 1299, originalPrice: 1999, stock: 10 },
];

const IMAGES = [
    "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&q=80&w=800",
    "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&q=80&w=800",
];

const MOCK_RELATED_PRODUCTS: Product[] = [
    {
        id: 2,
        name: "Slim Fit Denim Jeans",
        price: 3499,
        image: "https://images.unsplash.com/photo-1542272454315-4c01d7abdf4a?auto=format&fit=crop&q=80&w=800",
        category: "Summer Collection",
        slug: "slim-fit-denim-jeans",
    },
    {
        id: 3,
        name: "Classic White Sneakers",
        price: 4999,
        originalPrice: 6999,
        image: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&q=80&w=800",
        category: "Footwear",
        slug: "classic-white-sneakers",
    },
    {
        id: 4,
        name: "Leather Crossbody Bag",
        price: 2499,
        image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&q=80&w=800",
        category: "Accessories",
        slug: "leather-crossbody-bag",
        isNew: true,
    },
    {
        id: 5,
        name: "Floral Summer Dress",
        price: 2999,
        originalPrice: 3999,
        image: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?auto=format&fit=crop&q=80&w=800",
        category: "Summer Collection",
        slug: "floral-summer-dress",
    },
];

export default function ProductDetailsPage({ params }: { params: { slug: string } }) {
    const [selectedVariant, setSelectedVariant] = useState<Variant | null>(MOCK_VARIANTS[1]); // Default to Blue M
    const [quantity, setQuantity] = useState(1);

    const handleAddToCart = () => {
        if (!selectedVariant) return;
        console.log("Adding to cart:", { ...selectedVariant, quantity });
    };

    const handleBuyNow = () => {
        if (!selectedVariant) return;
        console.log("Buy Now:", { ...selectedVariant, quantity });
    };

    return (
        <div className="bg-white min-h-screen pb-20 md:pb-12">
            <div className="container mx-auto px-6 py-6 md:py-12">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-16 mb-10 md:mb-16">
                    {/* Left: Gallery */}
                    <div className="space-y-4">
                        <ProductGallery images={IMAGES} />
                    </div>

                    {/* Right: Info & Actions */}
                    <div className="flex flex-col h-full">
                        {/* Info Block */}
                        <div className="mb-6">
                            <ProductInfo
                                name="Premium Cotton T-Shirt"
                                price={selectedVariant?.price || 1299}
                                originalPrice={selectedVariant?.originalPrice}
                                rating={4.8}
                                reviewCount={124}
                                description="Crafted from 100% organic cotton, this premium t-shirt offers an exceptionally soft feel and structured fit. Perfect for high-end events or casual luxury."
                            />
                        </div>

                        {/* Seller Info */}
                        <div className="mb-8">
                            <SellerInfo name="Glanz Official Store" rating={4.9} totalSales="5.2k+" />
                        </div>

                        {/* Variants Block */}
                        <div className="border-t border-b border-gray-100 py-8 mb-8 space-y-8">
                            <ProductVariants
                                variants={MOCK_VARIANTS}
                                selectedVariant={selectedVariant}
                                onVariantChange={setSelectedVariant}
                            />
                        </div>

                        {/* Quantity & Actions (Desktop) */}
                        <div className="hidden md:flex items-center gap-4">
                            {/* Quantity */}
                            <div className="flex items-center border border-gray-200 rounded-xl h-14">
                                <button
                                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                    className="px-4 text-gray-500 hover:text-[var(--primary)] transition-colors text-xl font-medium"
                                >
                                    -
                                </button>
                                <span className="w-12 text-center font-semibold text-gray-900">{quantity}</span>
                                <button
                                    onClick={() => setQuantity(quantity + 1)}
                                    className="px-4 text-gray-500 hover:text-[var(--primary)] transition-colors text-xl font-medium"
                                >
                                    +
                                </button>
                            </div>

                            {/* Add to Cart */}
                            <button
                                onClick={handleAddToCart}
                                disabled={selectedVariant?.stock === 0}
                                className={`flex-1 h-14 rounded-xl font-bold text-lg border-2 transition-all flex items-center justify-center gap-2 ${
                                    selectedVariant?.stock === 0
                                        ? "bg-gray-100 border-transparent text-gray-400 cursor-not-allowed"
                                        : "border-[var(--primary)] text-[var(--primary)] hover:bg-[var(--primary)]/5"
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
                                {selectedVariant?.stock === 0 ? "Out of Stock" : "Add to Cart"}
                            </button>

                            {/* Buy Now (Desktop) */}
                            {selectedVariant?.stock !== 0 && (
                                <button
                                    onClick={handleBuyNow}
                                    className="flex-1 h-14 rounded-xl font-bold text-lg shadow-lg shadow-[var(--primary)]/20 transition-all flex items-center justify-center gap-2 bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 hover:shadow-xl hover:-translate-y-0.5"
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
                            <button className="h-14 w-14 rounded-xl border border-gray-200 flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-50 hover:border-red-100 transition-all">
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                <div className="space-y-10 md:space-y-16">
                    {/* Reviews */}
                    <div className="max-w-4xl">
                        <ReviewsSection />
                    </div>

                    {/* More from Seller */}
                    <ProductCarousel
                        title="More from Glanz Official"
                        products={MOCK_RELATED_PRODUCTS}
                        viewAllLink="/products?seller=glanz"
                    />

                    {/* Similar Products */}
                    <ProductCarousel
                        title="You May Also Like"
                        products={[...MOCK_RELATED_PRODUCTS].reverse()}
                        viewAllLink="/products?category=summer"
                    />
                </div>
            </div>

            {/* Mobile Sticky Action Bar */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 p-4 md:hidden z-40 safe-area-pb">
                <div className="flex gap-3">
                    <button className="h-12 w-12 shrink-0 rounded-xl border border-gray-200 flex items-center justify-center text-gray-400">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                            />
                        </svg>
                    </button>
                    <button
                        onClick={handleAddToCart}
                        disabled={selectedVariant?.stock === 0}
                        className={`flex-1 h-12 rounded-xl font-bold text-sm border transition-all ${
                            selectedVariant?.stock === 0
                                ? "bg-gray-100 border-transparent text-gray-400 cursor-not-allowed"
                                : "border-[var(--primary)] text-[var(--primary)] bg-white"
                        }`}
                    >
                        {selectedVariant?.stock === 0 ? "Out of Stock" : "Add to Cart"}
                    </button>

                    {selectedVariant?.stock !== 0 && (
                        <button
                            onClick={handleBuyNow}
                            className="flex-1 h-12 rounded-xl font-bold text-sm shadow-lg shadow-[var(--primary)]/20 transition-all bg-[var(--primary)] text-white"
                        >
                            Buy Now
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
