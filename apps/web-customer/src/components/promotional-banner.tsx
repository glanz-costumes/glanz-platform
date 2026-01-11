"use client";

import Image from "next/image";
import Link from "next/link";

interface PromotionalBannerProps {
    image: string;
    title: string;
    subtitle?: string;
    ctaText?: string;
    ctaLink?: string;
    position?: "left" | "center" | "right";
}

export function PromotionalBanner({
    image,
    title,
    subtitle,
    ctaText = "Shop Now",
    ctaLink = "/products",
    position = "left",
}: PromotionalBannerProps) {
    const positionClasses = {
        left: "items-start text-left pl-4 sm:pl-6 md:pl-8 lg:pl-16",
        center: "items-center text-center",
        right: "items-end text-right pr-4 sm:pr-6 md:pr-8 lg:pr-16",
    };

    return (
        <div className="relative w-full h-[180px] sm:h-[220px] md:h-[300px] lg:h-[400px] xl:h-[500px] overflow-hidden rounded-lg sm:rounded-xl md:rounded-2xl group">
            <Image
                src={image}
                alt={title}
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div
                className={`absolute inset-0 bg-gradient-to-r from-black/60 via-black/40 to-transparent flex flex-col justify-center ${positionClasses[position]}`}
            >
                <div className="max-w-[85%] sm:max-w-md">
                    <h2 className="text-lg sm:text-xl md:text-3xl lg:text-4xl xl:text-5xl font-bold text-white mb-1.5 sm:mb-2 md:mb-3 lg:mb-4">
                        {title}
                    </h2>
                    {subtitle && (
                        <p className="text-xs sm:text-sm md:text-lg lg:text-xl text-white/90 mb-3 sm:mb-4 md:mb-6 lg:mb-8">
                            {subtitle}
                        </p>
                    )}
                    <Link
                        href={ctaLink}
                        className="inline-block px-4 sm:px-5 md:px-6 lg:px-8 py-2 sm:py-2.5 md:py-3 lg:py-4 bg-white text-gray-900 font-semibold rounded-full hover:bg-gray-100 transition-colors text-xs sm:text-sm md:text-base"
                    >
                        {ctaText}
                    </Link>
                </div>
            </div>
        </div>
    );
}
