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

export function PromotionalBanner({ image, title, subtitle, ctaText = "Shop Now", ctaLink = "/products", position = "left" }: PromotionalBannerProps) {
    const positionClasses = {
        left: "items-start text-left pl-8 md:pl-16",
        center: "items-center text-center",
        right: "items-end text-right pr-8 md:pr-16",
    };

    return (
        <div className="relative w-full h-[300px] md:h-[400px] lg:h-[500px] overflow-hidden rounded-2xl group">
            <Image src={image} alt={title} fill className="object-cover transition-transform duration-700 group-hover:scale-105" />
            <div className={`absolute inset-0 bg-gradient-to-r from-black/60 via-black/40 to-transparent flex flex-col justify-center ${positionClasses[position]}`}>
                <div className="max-w-md">
                    <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-white mb-3 md:mb-4">{title}</h2>
                    {subtitle && <p className="text-lg md:text-xl text-white/90 mb-6 md:mb-8">{subtitle}</p>}
                    <Link
                        href={ctaLink}
                        className="inline-block px-6 md:px-8 py-3 md:py-4 bg-white text-gray-900 font-semibold rounded-full hover:bg-gray-100 transition-colors text-sm md:text-base"
                    >
                        {ctaText}
                    </Link>
                </div>
            </div>
        </div>
    );
}
