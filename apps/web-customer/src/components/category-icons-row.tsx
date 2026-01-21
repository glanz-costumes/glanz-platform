"use client";

import Link from "next/link";
import Image from "next/image";
import type { Category } from "@glanz/supabase-client";

interface CategoryIconsRowProps {
    categories: Category[];
}

export function CategoryIconsRow({ categories }: CategoryIconsRowProps) {
    if (!categories || categories.length === 0) {
        return null;
    }

    return (
        <div className="py-4 px-4 overflow-x-auto">
            <div className="flex gap-4 min-w-max">
                {categories.map((category) => (
                    <Link
                        key={category.id}
                        href={`/products?category=${category.slug}`}
                        className="flex flex-col items-center gap-2 min-w-[80px] group"
                    >
                        <div className="relative w-16 h-16 rounded-full overflow-hidden border-2 border-gray-200 group-hover:border-(--primary) transition-colors">
                            {category.image_url ? (
                                <Image
                                    src={category.image_url}
                                    alt={category.name}
                                    fill
                                    sizes="64px"
                                    className="object-cover group-hover:scale-110 transition-transform"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                    <svg
                                        className="w-8 h-8 text-gray-400"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M4 6h16M4 12h16M4 18h16"
                                        />
                                    </svg>
                                </div>
                            )}
                        </div>
                        <span className="text-xs text-gray-700 text-center font-medium group-hover:text-(--primary) transition-colors">
                            {category.name}
                        </span>
                    </Link>
                ))}
            </div>
        </div>
    );
}
