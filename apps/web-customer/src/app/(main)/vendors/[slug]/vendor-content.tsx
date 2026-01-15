"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useIntersectionObserver } from "@/hooks/use-intersection-observer";
import { ProductCard, Product } from "@/components/product-card";
import { CategoryCard } from "@/components/category-card";
import type { Category } from "@glanz/supabase-client";

interface VendorContentProps {
    vendorId: string;
    initialProducts: Product[];
    initialCategories: Category[];
    totalProducts: number;
}

const LIMIT = 8;
const CATEGORY_LIMIT = 10;

export function VendorContent({ vendorId, initialProducts, initialCategories, totalProducts }: VendorContentProps) {
    const [products, setProducts] = useState<Product[]>(initialProducts);
    const [categories, setCategories] = useState<Category[]>(initialCategories);
    const [productsLoading, setProductsLoading] = useState(false);
    const [categoriesLoading, setCategoriesLoading] = useState(false);
    const [hasMoreProducts, setHasMoreProducts] = useState(initialProducts.length < totalProducts);
    const [hasMoreCategories, setHasMoreCategories] = useState(initialCategories.length >= CATEGORY_LIMIT);

    const { targetRef: productsRef, isIntersecting: productsIntersecting } = useIntersectionObserver({
        rootMargin: "200px",
    });

    const { targetRef: categoriesRef, isIntersecting: categoriesIntersecting } = useIntersectionObserver({
        rootMargin: "200px",
    });

    // Fetch more products
    const fetchMoreProducts = async () => {
        if (productsLoading || !hasMoreProducts) return;
        setProductsLoading(true);

        try {
            const response = await fetch(`/api/vendors/${vendorId}/products?offset=${products.length}&limit=${LIMIT}`);
            const data = await response.json();

            if (data.products && data.products.length > 0) {
                setProducts((prev) => [...prev, ...data.products]);
                setHasMoreProducts(data.products.length >= LIMIT);
            } else {
                setHasMoreProducts(false);
            }
        } catch (error) {
            console.error("Error fetching more products:", error);
        } finally {
            setProductsLoading(false);
        }
    };

    // Fetch more categories
    const fetchMoreCategories = async () => {
        if (categoriesLoading || !hasMoreCategories) return;
        setCategoriesLoading(true);

        try {
            const response = await fetch(
                `/api/vendors/${vendorId}/categories?offset=${categories.length}&limit=${CATEGORY_LIMIT}`
            );
            const data = await response.json();

            if (data.categories && data.categories.length > 0) {
                setCategories((prev) => [...prev, ...data.categories]);
                setHasMoreCategories(data.categories.length >= CATEGORY_LIMIT);
            } else {
                setHasMoreCategories(false);
            }
        } catch (error) {
            console.error("Error fetching more categories:", error);
        } finally {
            setCategoriesLoading(false);
        }
    };

    // Infinite scroll for products
    useEffect(() => {
        if (productsIntersecting && hasMoreProducts && !productsLoading) {
            fetchMoreProducts();
        }
    }, [productsIntersecting, hasMoreProducts, productsLoading]);

    // Infinite scroll for categories
    useEffect(() => {
        if (categoriesIntersecting && hasMoreCategories && !categoriesLoading) {
            fetchMoreCategories();
        }
    }, [categoriesIntersecting, hasMoreCategories, categoriesLoading]);

    return (
        <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-8">
            {/* Categories Section */}
            {categories.length > 0 && (
                <div className="mb-8 sm:mb-12">
                    <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 mb-4 sm:mb-6">
                        Shop by Category
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2 sm:gap-4 md:gap-8">
                        {categories.map((category) => (
                            <CategoryCard key={category.id} category={category} vendorId={vendorId} />
                        ))}
                    </div>

                    {hasMoreCategories && (
                        <div ref={categoriesRef} className="py-8 sm:py-12 flex justify-center">
                            {categoriesLoading && (
                                <div className="w-6 h-6 sm:w-8 sm:h-8 border-4 border-(--primary) border-t-transparent rounded-full animate-spin"></div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Products Section */}
            <div>
                <div className="flex items-center justify-between mb-4 sm:mb-6">
                    <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900">All Products</h2>
                    <div className="flex items-center gap-3 sm:gap-4">
                        <span className="text-gray-500 text-xs sm:text-sm">{totalProducts} products</span>
                        <Link
                            href={`/products?vendor=${vendorId}`}
                            className="text-xs sm:text-sm font-medium text-(--primary) hover:underline"
                        >
                            View All →
                        </Link>
                    </div>
                </div>

                {products.length > 0 ? (
                    <>
                        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4 md:gap-6">
                            {products.map((product) => (
                                <ProductCard key={product.id} product={product} />
                            ))}
                        </div>

                        {hasMoreProducts && (
                            <div ref={productsRef} className="py-8 sm:py-12 flex justify-center">
                                {productsLoading && (
                                    <div className="w-6 h-6 sm:w-8 sm:h-8 border-4 border-(--primary) border-t-transparent rounded-full animate-spin"></div>
                                )}
                            </div>
                        )}
                    </>
                ) : (
                    <div className="bg-white rounded-2xl p-12 text-center border border-gray-100 shadow-sm">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                                />
                            </svg>
                        </div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">No products available</h3>
                        <p className="text-gray-500">This vendor hasn&apos;t added any products yet.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
