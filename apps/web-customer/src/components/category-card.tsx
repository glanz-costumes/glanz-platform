"use client";

import Image from "next/image";
import Link from "next/link";
import type { Category } from "@glanz/supabase-client";

interface CategoryCardProps {
    category: Category;
    vendorId?: string;
}

export function CategoryCard({ category, vendorId }: CategoryCardProps) {
    // Build URL with optional vendor filter
    const href = vendorId
        ? `/products?category=${category.slug}&vendor=${vendorId}`
        : `/products?category=${category.slug}`;

    return (
        <Link
            href={href}
            className="group block relative min-w-[150px] md:min-w-0 aspect-3/4 overflow-hidden rounded-2xl shadow-md hover:shadow-xl transition-all duration-500"
        >
            {category.image_url && (
                <Image
                    src={category.image_url}
                    alt={category.name}
                    fill
                    sizes="(max-width: 768px) 150px, 200px"
                    className="object-cover transition-transform duration-700 group-hover:scale-110"
                />
            )}
            {/* Text with blurry capsule background - Always visible on mobile, hover on desktop */}
            <div className="absolute inset-x-0 bottom-0 flex flex-col justify-end p-3 md:p-4 md:opacity-0 md:group-hover:opacity-100 transition-all duration-500">
                <div className="inline-flex items-center">
                    <div className="px-3 py-1.5 bg-black/60 backdrop-blur-md rounded-full">
                        <h3 className="font-black text-xs sm:text-sm md:text-base text-white leading-tight whitespace-nowrap">
                            {category.name}
                        </h3>
                    </div>
                </div>
            </div>
        </Link>
    );
}
