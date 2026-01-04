"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductInfo } from "@/components/product/product-info";
import { ProductVariants, Variant } from "@/components/product/product-variants";
import { SellerInfo } from "@/components/product/seller-info";
import { ReviewsSection } from "@/components/product/reviews-section";
import { ProductCarousel } from "@/components/product/product-carousel";
import { Product } from "@/components/product-card";

interface ProductDetail {
    id: string;
    name: string;
    description: string;
    shortDescription?: string;
    price: number;
    originalPrice?: number;
    images: string[];
    category?: { id: string; name: string; slug: string };
    vendor?: { id: string; storeName: string; businessName?: string; rating: number; totalSales: number };
    variants: Variant[];
    reviews: Array<{
        id: string;
        rating: number;
        comment: string;
        customerName: string;
        createdAt: string;
    }>;
    relatedProducts: Product[];
    rating: number;
    reviewCount: number;
}

export default function ProductDetailsPage() {
    const params = useParams();
    const slug = params.slug as string;

    const [product, setProduct] = useState<ProductDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
    const [quantity, setQuantity] = useState(1);

    useEffect(() => {
        const fetchProduct = async () => {
            try {
                setLoading(true);
                const res = await fetch(`/api/products/${slug}`);
                if (!res.ok) {
                    throw new Error("Product not found");
                }

                const data = await res.json();
                const productData = data.product;

                // Transform variants to match Variant interface
                const transformedVariants: Variant[] = productData.variants.map((v: any) => {
                    // Map color to color code (simple mapping - you might want to enhance this)
                    const colorMap: Record<string, string> = {
                        blue: "#2563EB",
                        red: "#E11D48",
                        black: "#111827",
                        white: "#FFFFFF",
                        green: "#10B981",
                        yellow: "#F59E0B",
                    };

                    return {
                        id: v.id,
                        color: v.color || "",
                        colorCode: colorMap[(v.color || "").toLowerCase()] || "#000000",
                        size: v.size || "",
                        price: v.price,
                        originalPrice: v.originalPrice,
                        stock: v.stock || 0,
                    };
                });

                setProduct({
                    ...productData,
                    variants: transformedVariants,
                });

                // Set first variant as default if available
                if (transformedVariants.length > 0) {
                    setSelectedVariant(transformedVariants[0]);
                }
            } catch (error) {
                console.error("Error fetching product:", error);
            } finally {
                setLoading(false);
            }
        };

        if (slug) {
            fetchProduct();
        }
    }, [slug]);

    const handleAddToCart = () => {
        if (!selectedVariant) return;
        console.log("Adding to cart:", { ...selectedVariant, quantity, productId: product?.id });
        // TODO: Implement cart functionality
    };

    const handleBuyNow = () => {
        if (!selectedVariant) return;
        console.log("Buy Now:", { ...selectedVariant, quantity, productId: product?.id });
        // TODO: Implement checkout functionality
    };

    if (loading) {
        return (
            <div className="bg-white min-h-screen pb-20 md:pb-12">
                <div className="container mx-auto px-6 py-12">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-16">
                        <div className="animate-pulse">
                            <div className="aspect-square bg-gray-200 rounded-2xl"></div>
                        </div>
                        <div className="space-y-4">
                            <div className="h-8 bg-gray-200 rounded w-3/4"></div>
                            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                            <div className="h-20 bg-gray-200 rounded"></div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!product) {
        return (
            <div className="bg-white min-h-screen pb-20 md:pb-12">
                <div className="container mx-auto px-6 py-12 text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Product not found</h1>
                    <p className="text-gray-500 mb-8">The product you're looking for doesn't exist.</p>
                    <Link
                        href="/products"
                        className="px-6 py-3 bg-[var(--primary)] text-white font-semibold rounded-lg hover:bg-[var(--primary)]/90 transition-colors"
                    >
                        Browse Products
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white min-h-screen pb-20 md:pb-12">
            <div className="container mx-auto px-6 py-6 md:py-12">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-16 mb-10 md:mb-16">
                    {/* Left: Gallery */}
                    <div className="space-y-4">
                        <ProductGallery images={product.images.length > 0 ? product.images : ["/placeholder.jpg"]} />
                    </div>

                    {/* Right: Info & Actions */}
                    <div className="flex flex-col h-full">
                        {/* Info Block */}
                        <div className="mb-6">
                            <ProductInfo
                                name={product.name}
                                price={selectedVariant?.price || product.price}
                                originalPrice={selectedVariant?.originalPrice || product.originalPrice}
                                rating={product.rating}
                                reviewCount={product.reviewCount}
                                description={product.description || product.shortDescription || ""}
                            />
                        </div>

                        {/* Seller Info */}
                        {product.vendor && (
                            <div className="mb-8">
                                <SellerInfo
                                    name={product.vendor.storeName}
                                    rating={product.vendor.rating}
                                    totalSales={`${Math.floor(product.vendor.totalSales / 1000)}k+`}
                                />
                            </div>
                        )}

                        {/* Variants Block */}
                        {product.variants.length > 0 && (
                            <div className="border-t border-b border-gray-100 py-8 mb-8 space-y-8">
                                <ProductVariants
                                    variants={product.variants}
                                    selectedVariant={selectedVariant}
                                    onVariantChange={setSelectedVariant}
                                />
                            </div>
                        )}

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
                                    Buy Now
                                </button>
                            )}
                        </div>

                        {/* Mobile Actions */}
                        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 z-40 shadow-lg">
                            <div className="flex items-center gap-3">
                                {/* Quantity (Mobile) */}
                                <div className="flex items-center border border-gray-200 rounded-lg h-12">
                                    <button
                                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                                        className="px-3 text-gray-500 hover:text-[var(--primary)] transition-colors text-lg"
                                    >
                                        -
                                    </button>
                                    <span className="w-10 text-center font-semibold text-gray-900 text-sm">{quantity}</span>
                                    <button
                                        onClick={() => setQuantity(quantity + 1)}
                                        className="px-3 text-gray-500 hover:text-[var(--primary)] transition-colors text-lg"
                                    >
                                        +
                                    </button>
                                </div>

                                {/* Add to Cart (Mobile) */}
                                <button
                                    onClick={handleAddToCart}
                                    disabled={selectedVariant?.stock === 0}
                                    className={`flex-1 h-12 rounded-lg font-bold text-sm border-2 transition-all flex items-center justify-center gap-2 ${
                                        selectedVariant?.stock === 0
                                            ? "bg-gray-100 border-transparent text-gray-400 cursor-not-allowed"
                                            : "border-[var(--primary)] text-[var(--primary)]"
                                    }`}
                                >
                                    {selectedVariant?.stock === 0 ? "Out of Stock" : "Add to Cart"}
                                </button>

                                {/* Buy Now (Mobile) */}
                                {selectedVariant?.stock !== 0 && (
                                    <button
                                        onClick={handleBuyNow}
                                        className="flex-1 h-12 rounded-lg font-bold text-sm bg-[var(--primary)] text-white hover:bg-[var(--primary)]/90 transition-colors"
                                    >
                                        Buy Now
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Reviews Section */}
                {product.reviews && product.reviews.length > 0 && (
                    <div className="mb-16">
                        <ReviewsSection 
                            reviews={product.reviews.map(r => ({
                                id: r.id,
                                author: r.customerName,
                                rating: r.rating,
                                date: new Date(r.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
                                comment: r.comment,
                            }))}
                        />
                    </div>
                )}

                {/* Related Products */}
                {product.relatedProducts && product.relatedProducts.length > 0 && (
                    <div>
                        <ProductCarousel
                            title="You may also like"
                            products={product.relatedProducts.map((p) => ({
                                id: p.id,
                                name: p.name,
                                price: p.price,
                                originalPrice: p.originalPrice,
                                image: p.image,
                                category: p.category,
                                slug: p.slug,
                            }))}
                        />
                    </div>
                )}
            </div>
        </div>
    );
}
