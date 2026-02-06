"use client";

import Link from "next/link";
import Image from "next/image";
import type { Category } from "@glanz/supabase-client";

interface CategoryGridProps {
    categories: Category[];
    variant?: "bento" | "icons";
}

export function CategoryGrid({ categories, variant = "bento" }: CategoryGridProps) {
    if (!categories || categories.length === 0) {
        return null;
    }

    if (variant === "icons") {
        return (
            <div className="py-6 px-4 sm:px-6">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 text-center mb-6">
                    Shop by Category
                </h2>
                <div className="flex overflow-x-auto gap-6 hide-scrollbar sm:flex sm:justify-center sm:flex-wrap sm:gap-8">
                    {categories.map((category) => (
                        <Link
                            key={category.id}
                            href={`/products?category=${category.slug}`}
                            className="flex flex-col items-center gap-2.5 min-w-[80px] group"
                        >
                            <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-gray-200 group-hover:border-primary transition-all bg-white shadow-sm">
                                <Image
                                    src={category.image_url || "/placeholder-category.png"}
                                    alt={category.name}
                                    fill
                                    sizes="80px"
                                    className="object-cover transition-transform group-hover:scale-110"
                                />
                            </div>
                            <span className="text-xs sm:text-sm font-medium text-gray-700 text-center line-clamp-1 group-hover:text-primary transition-colors">
                                {category.name}
                            </span>
                        </Link>
                    ))}
                </div>
            </div>
        );
    }

    // Default Bento Grid Layout
    const displayCategories = categories.slice(0, 4);
    const [first, second, third, fourth] = displayCategories;

    return (
        <section className="py-8 sm:py-12">
            <div className="container mx-auto">
                <div className="flex flex-row justify-between items-center gap-2 mb-6">
                    <div>
                        <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                            Shop by Category
                        </h2>
                    </div>
                    <Link
                        href="/categories"
                        className="group flex items-center gap-1.5 font-bold text-xs sm:text-sm text-(--primary) whitespace-nowrap"
                    >
                        See All
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                    </Link>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 h-auto md:h-[400px]">
                    {first && (
                        <Link
                            href={`/products?category=${first.slug}`}
                            className="col-span-2 md:col-span-1 md:row-span-2 relative overflow-hidden rounded-xl cursor-pointer group aspect-square md:aspect-auto"
                        >
                            <Image
                                src={first.image_url || ""}
                                alt={first.name}
                                fill
                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                                sizes="(max-width: 768px) 100vw, 25vw"
                            />
                            <div className="absolute inset-x-0 bottom-0 p-4 bg-linear-to-t from-black/80 to-transparent">
                                <h3 className="text-white font-bold text-lg">{first.name}</h3>
                                <p className="text-white/80 text-xs">Explore All →</p>
                            </div>
                        </Link>
                    )}
                    {second && (
                         <Link
                            href={`/products?category=${second.slug}`}
                            className="relative overflow-hidden rounded-xl cursor-pointer group aspect-square"
                        >
                            <Image
                                src={second.image_url || ""}
                                alt={second.name}
                                fill
                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                                sizes="25vw"
                            />
                            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors" />
                            <div className="absolute inset-0 flex items-center justify-center p-2 text-center">
                                <h3 className="text-white font-bold text-sm sm:text-base drop-shadow-md">{second.name}</h3>
                            </div>
                        </Link>
                    )}
                    {third && (
                         <Link
                            href={`/products?category=${third.slug}`}
                            className="relative overflow-hidden rounded-xl cursor-pointer group aspect-square"
                        >
                            <Image
                                src={third.image_url || ""}
                                alt={third.name}
                                fill
                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                                sizes="25vw"
                            />
                            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors" />
                            <div className="absolute inset-0 flex items-center justify-center p-2 text-center">
                                <h3 className="text-white font-bold text-sm sm:text-base drop-shadow-md">{third.name}</h3>
                            </div>
                        </Link>
                    )}
                    {fourth && (
                         <Link
                            href={`/products?category=${fourth.slug}`}
                            className="col-span-2 md:col-span-1 relative overflow-hidden rounded-xl cursor-pointer group aspect-2/1 md:aspect-square"
                        >
                            <Image
                                src={fourth.image_url || ""}
                                alt={fourth.name}
                                fill
                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                                sizes="(max-width: 768px) 100vw, 25vw"
                            />
                            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors" />
                            <div className="absolute inset-0 flex items-center justify-center p-2 text-center">
                                <h3 className="text-white font-bold text-sm sm:text-base drop-shadow-md">{fourth.name}</h3>
                            </div>
                        </Link>
                    )}
                </div>
            </div>
        </section>
    );
}
