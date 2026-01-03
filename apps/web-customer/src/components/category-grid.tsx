"use client";

import Image from "next/image";
import Link from "next/link";

interface Category {
    id: number;
    name: string;
    image: string;
    slug: string;
    itemCount: number;
}

const CATEGORIES: Category[] = [
    {
        id: 1,
        name: "Summer Collection",
        image: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=2070&auto=format&fit=crop",
        slug: "summer-collection",
        itemCount: 124,
    },
    {
        id: 2,
        name: "Winter Wear",
        image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=2070&auto=format&fit=crop",
        slug: "winter-wear",
        itemCount: 86,
    },
    {
        id: 3,
        name: "Accessories",
        image: "https://images.unsplash.com/photo-1509319117193-518da7277289?q=80&w=2070&auto=format&fit=crop",
        slug: "accessories",
        itemCount: 215,
    },
    {
        id: 4,
        name: "Footwear",
        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=2070&auto=format&fit=crop",
        slug: "footwear",
        itemCount: 92,
    },
    {
        id: 5,
        name: "Activewear",
        image: "https://images.unsplash.com/photo-1518458028785-8fbcd101ebb9?q=80&w=2070&auto=format&fit=crop",
        slug: "activewear",
        itemCount: 65,
    },
    {
        id: 6,
        name: "Formal Wear",
        image: "https://images.unsplash.com/photo-1594938298603-c8148c47e356?q=80&w=2070&auto=format&fit=crop",
        slug: "formal-wear",
        itemCount: 78,
    },
];

export function CategoryGrid() {
    return (
        <section className="py-24 bg-[var(--background)]">
            <div className="container mx-auto px-6">
                <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-4">
                    <div>
                        <h2 className="text-3xl md:text-4xl font-bold mb-3 tracking-tight text-gray-900">
                            Shop by Category
                        </h2>
                        <p className="text-gray-500 text-lg font-light">
                            Explore our curated collections for every occasion
                        </p>
                    </div>
                    <Link
                        href="/categories"
                        className="group flex items-center gap-2 text-[var(--primary)] font-semibold hover:text-blue-700 transition-all px-6 py-3 rounded-full bg-[var(--primary)]/5 hover:bg-[var(--primary)]/10"
                    >
                        View All Collections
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

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
                    {CATEGORIES.map((category) => (
                        <Link
                            key={category.id}
                            href={`/category/${category.slug}`}
                            className="group block relative aspect-[3/4] overflow-hidden rounded-2xl bg-gray-100 shadow-md hover:shadow-xl transition-all duration-500"
                        >
                            <Image
                                src={category.image}
                                alt={category.name}
                                fill
                                className="object-cover transition-transform duration-700 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-6 text-white opacity-0 group-hover:opacity-100 transition-all duration-500">
                                <h3 className="font-bold text-lg leading-tight translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                                    {category.name}
                                </h3>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </section>
    );
}
