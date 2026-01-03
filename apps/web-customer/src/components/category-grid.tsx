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
        image: "https://images.unsplash.com/3/www.madebyvadim.com.jpg?q=80&w=2082&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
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
        image: "https://images.unsplash.com/photo-1760545182596-ccf7d7bb0634?q=80&w=986&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
        slug: "formal-wear",
        itemCount: 78,
    },
];

export function CategoryGrid() {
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

                <div className="flex overflow-x-auto pb-6 -mx-6 px-6 gap-4 snap-x md:grid md:grid-cols-3 lg:grid-cols-6 md:gap-6 md:pb-0 md:mx-0 md:px-0 scrollbar-hide">
                    {CATEGORIES.map((category) => (
                        <Link
                            key={category.id}
                            href={`/category/${category.slug}`}
                            className="group block relative min-w-[150px] md:min-w-0 aspect-[3/4] overflow-hidden rounded-2xl bg-gray-100 shadow-md hover:shadow-xl transition-all duration-500 snap-center"
                        >
                            <Image
                                src={category.image}
                                alt={category.name}
                                fill
                                className="object-cover transition-transform duration-700 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4 md:p-6 text-white opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all duration-500 backdrop-blur-[1px]">
                                <h3 className="font-bold text-sm md:text-lg leading-tight translate-y-0 md:translate-y-4 md:group-hover:translate-y-0 transition-transform duration-500">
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
