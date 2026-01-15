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
            className="group block relative min-w-[150px] md:min-w-0 aspect-3/4 overflow-hidden rounded-2xl bg-gray-100 shadow-md hover:shadow-xl transition-all duration-500"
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
            <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-4 md:p-6 text-white opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-all duration-500 backdrop-blur-[1px]">
                <h3 className="font-bold text-sm md:text-lg leading-tight translate-y-0 md:translate-y-4 md:group-hover:translate-y-0 transition-transform duration-500">
                    {category.name}
                </h3>
            </div>
        </Link>
    );
}
