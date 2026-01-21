"use client";

import Link from "next/link";
import Image from "next/image";
import type { Category } from "@glanz/supabase-client";

interface CategoryGridProps {
    categories: Category[];
}

export function CategoryGrid({ categories }: CategoryGridProps) {
    if (!categories || categories.length === 0) {
        return null;
    }

    // Take first 4 categories for the bento grid layout
    const displayCategories = categories.slice(0, 4);
    const [first, second, third, fourth] = displayCategories;

    return (
        <section className="py-8 sm:py-12 md:py-16 lg:py-24">
            <div className="container mx-auto px-4 sm:px-6">
                {/* Header */}
                <div className="flex flex-row justify-between items-center gap-2 mb-6 sm:mb-8 md:mb-12">
                    <div>
                        <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-semibold mb-1 sm:mb-2 md:mb-3 text-gray-900">
                            Shop by Category
                        </h2>
                        <p className="text-gray-500 text-xs sm:text-sm md:text-base">
                            Explore our curated costume collections for every occasion
                        </p>
                    </div>
                    <Link
                        href="/categories"
                        className="group flex items-center gap-1.5 sm:gap-2 font-bold text-xs sm:text-sm md:text-base text-(--primary) whitespace-nowrap shrink-0"
                    >
                        See All
                        <svg
                            className="w-4 h-4 sm:w-5 sm:h-5 transition-transform group-hover:translate-x-1"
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

                {/* Bento Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6 h-auto md:h-[500px] lg:h-[600px] xl:h-[700px]">
                    {/* First Category - Large (spans 2 cols and 2 rows on md+) */}
                    {first && (
                        <Link
                            href={`/products?category=${first.slug}`}
                            className="col-span-2 md:row-span-2 relative overflow-hidden rounded-xl sm:rounded-2xl cursor-pointer group aspect-square md:aspect-auto"
                        >
                            {first.image_url ? (
                                <Image
                                    src={first.image_url}
                                    alt={first.name}
                                    fill
                                    sizes="(max-width: 768px) 100vw, 50vw"
                                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                />
                            ) : (
                                <div className="absolute inset-0 bg-linear-to-br from-gray-200 to-gray-400" />
                            )}
                            <div className="absolute inset-0 bg-linear-to-t from-black/80 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                            <div className="absolute bottom-4 sm:bottom-6 md:bottom-8 left-4 sm:left-6 md:left-8">
                                <h3 className="text-white text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold mb-1 sm:mb-2">
                                    {first.name}
                                </h3>
                                <span className="text-slate-200 text-[10px] sm:text-xs md:text-sm font-medium">
                                    Shop Now →
                                </span>
                            </div>
                        </Link>
                    )}

                    {/* Second Category - Small */}
                    {second && (
                        <Link
                            href={`/products?category=${second.slug}`}
                            className="relative overflow-hidden rounded-xl sm:rounded-2xl cursor-pointer group aspect-square md:aspect-auto"
                        >
                            {second.image_url ? (
                                <Image
                                    src={second.image_url}
                                    alt={second.name}
                                    fill
                                    sizes="(max-width: 768px) 50vw, 25vw"
                                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                />
                            ) : (
                                <div className="absolute inset-0 bg-linear-to-br from-gray-200 to-gray-400" />
                            )}
                            <div className="absolute inset-0 bg-linear-to-t from-black/70 to-transparent" />
                            <div className="absolute bottom-3 sm:bottom-4 md:bottom-6 left-3 sm:left-4 md:left-6">
                                <h3 className="text-white text-sm sm:text-base md:text-lg lg:text-xl font-bold">
                                    {second.name}
                                </h3>
                            </div>
                        </Link>
                    )}

                    {/* Third Category - Small */}
                    {third && (
                        <Link
                            href={`/products?category=${third.slug}`}
                            className="relative overflow-hidden rounded-xl sm:rounded-2xl cursor-pointer group aspect-square md:aspect-auto"
                        >
                            {third.image_url ? (
                                <Image
                                    src={third.image_url}
                                    alt={third.name}
                                    fill
                                    sizes="(max-width: 768px) 50vw, 25vw"
                                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                />
                            ) : (
                                <div className="absolute inset-0 bg-linear-to-br from-gray-200 to-gray-400" />
                            )}
                            <div className="absolute inset-0 bg-linear-to-t from-black/70 to-transparent" />
                            <div className="absolute bottom-3 sm:bottom-4 md:bottom-6 left-3 sm:left-4 md:left-6">
                                <h3 className="text-white text-sm sm:text-base md:text-lg lg:text-xl font-bold">
                                    {third.name}
                                </h3>
                            </div>
                        </Link>
                    )}

                    {/* Fourth Category - Wide (spans 2 cols on md+) */}
                    {fourth && (
                        <Link
                            href={`/products?category=${fourth.slug}`}
                            className="col-span-2 relative overflow-hidden rounded-xl sm:rounded-2xl cursor-pointer group aspect-2/1 md:aspect-auto"
                        >
                            {fourth.image_url ? (
                                <Image
                                    src={fourth.image_url}
                                    alt={fourth.name}
                                    fill
                                    sizes="(max-width: 768px) 100vw, 50vw"
                                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                />
                            ) : (
                                <div className="absolute inset-0 bg-linear-to-br from-gray-200 to-gray-400" />
                            )}
                            <div className="absolute inset-0 bg-linear-to-t from-black/70 to-transparent" />
                            <div className="absolute bottom-4 sm:bottom-6 md:bottom-8 left-4 sm:left-6 md:left-8">
                                <h3 className="text-white text-base sm:text-lg md:text-xl lg:text-2xl font-bold">
                                    {fourth.name}
                                </h3>
                            </div>
                        </Link>
                    )}
                </div>
            </div>
        </section>
    );
}
