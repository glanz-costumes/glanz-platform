"use client";

import Image from "next/image";
import Link from "next/link";

export interface Category {
    id: string;
    name: string;
    image?: string;
    slug: string;
    productCount?: number;
}

interface CategoryGridProps {
    categories?: Category[];
}

export function CategoryGrid({ categories = [] }: CategoryGridProps) {
    // Use default categories if none provided
    const displayCategories = categories.length > 0 ? categories : [];
    return (
        <section className="py-6 md:py-24 bg-[var(--background)]">
            <div className="container mx-auto px-6">
                <div className="flex flex-col md:flex-row justify-between items-end mb-8 md:mb-12 gap-4">
                    <div>
                        <h2 className="text-2xl md:text-4xl font-bold mb-2 md:mb-3 tracking-tight text-gray-900">
                            Shop by Category
                        </h2>
                        <p className="text-gray-500 text-sm md:text-lg font-light">
                            Explore our curated collections for every occasion
                        </p>
                    </div>
                    <Link
                        href="/categories"
                        className="group flex items-center gap-2 text-sm md:text-base text-[var(--primary)] font-semibold hover:text-blue-700 transition-all px-4 py-2 md:px-6 md:py-3 rounded-full bg-[var(--primary)]/5 hover:bg-[var(--primary)]/10 whitespace-nowrap"
                    >
                        View All
                        <svg
                            className="w-4 h-4 transform group-hover:translate-x-1 transition-transform"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M17 8l4 4m0 0l-4 4m4-4H3"
                            />
                        </svg>
                    </Link>
                </div>

                {displayCategories.length > 0 ? (
                    <div className="flex overflow-x-auto pb-6 -mx-6 px-6 gap-4 snap-x md:grid md:grid-cols-3 lg:grid-cols-6 md:gap-6 md:pb-0 md:mx-0 md:px-0 scrollbar-hide">
                        {displayCategories.map((category) => (
                            <Link
                                key={category.id}
                                href={`/categories/${category.slug}`}
                                className="group block relative min-w-[150px] md:min-w-0 aspect-[3/4] overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--primary)]/10 to-[var(--secondary)]/10 shadow-md hover:shadow-xl transition-all duration-500 snap-center"
                            >
                                {category.image ? (
                                    <Image
                                        src={category.image}
                                        alt={category.name}
                                        fill
                                        className="object-cover transition-transform duration-700 group-hover:scale-110"
                                    />
                                ) : (
                                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[var(--primary)]/20 to-[var(--secondary)]/20">
                                        <div className="text-center p-4">
                                            <div className="w-16 h-16 mx-auto mb-2 rounded-full bg-white/20 flex items-center justify-center">
                                                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                                </svg>
                                            </div>
                                        </div>
                                    </div>
                                )}
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4 md:p-6 text-white opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all duration-500 backdrop-blur-[1px]">
                                    <h3 className="font-bold text-sm md:text-lg leading-tight translate-y-0 md:translate-y-4 md:group-hover:translate-y-0 transition-transform duration-500">
                                        {category.name}
                                    </h3>
                                    {category.productCount !== undefined && (
                                        <p className="text-xs md:text-sm text-white/80 mt-1">
                                            {category.productCount} {category.productCount === 1 ? 'product' : 'products'}
                                        </p>
                                    )}
                                </div>
                            </Link>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12 text-gray-500">
                        <p>No categories available at the moment.</p>
                        <p className="text-sm mt-2">Categories will appear here once they are added by the administrator.</p>
                    </div>
                )}
            </div>
        </section>
    );
}
