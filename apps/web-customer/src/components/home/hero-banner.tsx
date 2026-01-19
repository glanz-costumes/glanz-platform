"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@glanz/ui";
import { Badge } from "@glanz/ui";

export interface HeroBannerData {
    id: string;
    image: string;
    mobileImage?: string;
    title: string;
    subtitle?: string;
    ctaText?: string | null;
    ctaLink?: string;
    badge?: string;
}

interface HeroBannerProps {
    banners?: HeroBannerData[];
}

/**
 * Premium, sales-optimized hero banner component (mobile-first)
 * - 16:9 aspect ratio on all screen sizes for consistent, professional appearance
 * - Clear image focus with subtle gradient overlay (10-25% darkness)
 * - Readable heading (2-4 words) and optional subtext (1 line)
 * - Single strong CTA button (44-48px height, pill shape)
 * - Optional slow fade carousel (8 seconds per slide)
 */
export function HeroBanner({ banners = [] }: HeroBannerProps) {
    const [current, setCurrent] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    // Use default banner if none provided
    const displayBanners =
        banners.length > 0
            ? banners
            : [
                  {
                      id: "default-1",
                      image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=2070&auto=format&fit=crop",
                      title: "Premium Costumes",
                      subtitle: "Starting from ₹999",
                      ctaText: "Shop now",
                      ctaLink: "/products",
                  },
              ];

    // Slow fade carousel (only if multiple banners, optional)
    useEffect(() => {
        if (isPaused || displayBanners.length <= 1) return;
        // Slow fade: 8 seconds per slide
        const interval = setInterval(() => {
            setCurrent((prev) => (prev === displayBanners.length - 1 ? 0 : prev + 1));
        }, 8000);
        return () => clearInterval(interval);
    }, [isPaused, displayBanners.length]);

    if (displayBanners.length === 0) return null;

    const currentBanner = displayBanners[current];

    return (
        <>
            {/* Mobile Hero Section - Keep exactly as is */}
            <section className="relative w-full lg:hidden">
                <div className="relative w-full aspect-video overflow-hidden group">
                    <div className="relative w-full h-full">
                        {displayBanners.map((banner, index) => (
                            <div
                                key={banner.id}
                                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                                    index === current ? "opacity-100 z-0" : "opacity-0 z-0"
                                }`}
                            >
                                <div className="absolute inset-0">
                                    <Image
                                        src={banner.mobileImage || banner.image}
                                        alt={banner.title}
                                        fill
                                        className="object-contain object-center"
                                        priority={index === 0}
                                        sizes="100vw"
                                        quality={90}
                                    />
                                </div>
                            </div>
                        ))}
                        {/* <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/40 to-black/10 pointer-events-none z-10" /> */}
                        <div className="absolute inset-0 flex items-end pointer-events-none z-20">
                            <div className="p-4 sm:p-6 md:p-8 max-w-[90%] sm:max-w-[400px] pointer-events-auto">
                                {currentBanner.badge && (
                                    <div className="mb-2 sm:mb-3 md:mb-4">
                                        <Badge
                                            variant="secondary"
                                            className="text-[10px] sm:text-xs md:text-sm font-semibold bg-background/95 text-gray-900 border-0 shadow-lg px-3 sm:px-4 py-1 sm:py-1.5"
                                        >
                                            {currentBanner.badge}
                                        </Badge>
                                    </div>
                                )}
                                <h1 className="text-white font-bold text-xl sm:text-2xl md:text-3xl lg:text-4xl leading-tight mb-1.5 sm:mb-2 md:mb-3 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
                                    {currentBanner.title}
                                </h1>
                                {currentBanner.subtitle && (
                                    <p className="text-white/95 text-xs sm:text-sm md:text-base lg:text-lg mb-3 sm:mb-4 md:mb-6 font-medium drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                                        {currentBanner.subtitle}
                                    </p>
                                )}
                                {currentBanner.ctaText && (
                                    <div>
                                        <Link href={currentBanner.ctaLink || "/products"}>
                                            <Button
                                                className="rounded-full! h-10! sm:h-11! md:h-12! px-5! sm:px-6! md:px-8! bg-background! text-gray-900! font-bold! text-xs! sm:text-sm! md:text-base! shadow-xl! hover:shadow-2xl! hover:scale-105! transition-all! duration-200! border-0!"
                                                variant="default"
                                            >
                                                <span className="flex items-center gap-1.5 sm:gap-2">
                                                    {currentBanner.ctaText || "Shop now"}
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
                                                            d="M13 7l5 5m0 0l-5 5m5-5H6"
                                                        />
                                                    </svg>
                                                </span>
                                            </Button>
                                        </Link>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Desktop Hero Section - Full Width Redesign */}
            <section className="hidden lg:block relative w-full group h-[500px] xl:h-[600px]">
                <div
                    className="relative w-full h-full overflow-hidden"
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                >
                    {/* Background Images - Full Width */}
                    {displayBanners.map((banner, index) => (
                        <div
                            key={banner.id}
                            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                                index === current ? "opacity-100 z-10" : "opacity-0 z-0"
                            }`}
                        >
                            <Image
                                src={banner.image}
                                alt={banner.title}
                                fill
                                className="object-cover object-center"
                                priority={index === 0}
                                sizes="100vw"
                                quality={95}
                            />
                            {/* Gradient Overlay for Text Readability */}
                            {/* <div className="absolute inset-0 bg-linear-to-r from-black/80 via-black/40 to-transparent" /> */}
                        </div>
                    ))}

                    {/* Content Container - Overlaid on Image */}
                    <div className="relative z-20 h-full max-w-7xl mx-auto px-8 xl:px-12 flex items-center">
                        <div className="max-w-xl space-y-6">
                            {/* Eyebrow Text */}
                            {currentBanner.badge && (
                                <Badge
                                    variant="secondary"
                                    className="bg-white/10 text-white border-white/20 backdrop-blur-md px-3 py-1 text-sm font-medium tracking-wide uppercase"
                                >
                                    {currentBanner.badge}
                                </Badge>
                            )}

                            <div className="space-y-4">
                                {/* Primary Headline */}
                                <h1 className="text-5xl xl:text-7xl font-bold leading-tight text-white drop-shadow-lg">
                                    {currentBanner.title}
                                </h1>

                                {/* Subtext */}
                                {currentBanner.subtitle && (
                                    <p className="text-lg xl:text-xl text-gray-200 font-medium max-w-lg drop-shadow-md">
                                        {currentBanner.subtitle}
                                    </p>
                                )}
                            </div>

                            {/* CTA Button */}
                            {currentBanner.ctaText && (
                                <div className="pt-2">
                                    <Link href={currentBanner.ctaLink || "/products"}>
                                        <Button
                                            className="h-12 px-8 rounded-full bg-background text-gray-900 font-bold text-base shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105 border-0"
                                            variant="default"
                                        >
                                            {currentBanner.ctaText || "Shop now"}
                                        </Button>
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Carousel Navigation - Desktop */}
                    {displayBanners.length > 1 && (
                        <>
                            <button
                                onClick={() => {
                                    setCurrent((prev) => (prev === 0 ? displayBanners.length - 1 : prev - 1));
                                }}
                                className="absolute left-8 top-1/2 -translate-y-1/2 z-30 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white p-3 rounded-full transition-all duration-200 opacity-0 group-hover:opacity-100 border border-white/20"
                                aria-label="Previous slide"
                            >
                                <svg
                                    className="w-6 h-6"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    strokeWidth={2}
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <button
                                onClick={() => {
                                    setCurrent((prev) => (prev === displayBanners.length - 1 ? 0 : prev + 1));
                                }}
                                className="absolute right-8 top-1/2 -translate-y-1/2 z-30 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white p-3 rounded-full transition-all duration-200 opacity-0 group-hover:opacity-100 border border-white/20"
                                aria-label="Next slide"
                            >
                                <svg
                                    className="w-6 h-6"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    strokeWidth={2}
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                </svg>
                            </button>

                            {/* Indicators */}
                            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex gap-3 z-30">
                                {displayBanners.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setCurrent(index)}
                                        className={`h-1.5 rounded-full transition-all duration-500 ${
                                            current === index ? "bg-white w-8" : "bg-white/40 w-2 hover:bg-white/60"
                                        }`}
                                        aria-label={`Go to slide ${index + 1}`}
                                    />
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </section>
        </>
    );
}
