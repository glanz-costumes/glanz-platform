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
    ctaText?: string;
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
            <section className="relative w-full bg-white lg:hidden">
                <div className="relative w-full aspect-video overflow-hidden group">
                    <div className="relative w-full h-full bg-gray-100">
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
                        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/40 to-black/10 pointer-events-none z-10" />
                        <div className="absolute inset-0 flex items-end pointer-events-none z-20">
                            <div className="p-4 sm:p-6 md:p-8 max-w-[90%] sm:max-w-[400px] pointer-events-auto">
                                {currentBanner.badge && (
                                    <div className="mb-2 sm:mb-3 md:mb-4">
                                        <Badge
                                            variant="secondary"
                                            className="text-[10px] sm:text-xs md:text-sm font-semibold bg-white/95 text-gray-900 border-0 shadow-lg px-3 sm:px-4 py-1 sm:py-1.5"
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
                                <div>
                                    <Link href={currentBanner.ctaLink || "/products"}>
                                        <Button
                                            className="rounded-full! h-10! sm:h-11! md:h-12! px-5! sm:px-6! md:px-8! bg-white! text-gray-900! hover:bg-gray-50! font-bold! text-xs! sm:text-sm! md:text-base! shadow-xl! hover:shadow-2xl! hover:scale-105! transition-all! duration-200! border-0!"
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
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Desktop Hero Section - Meesho Style (ONLY DESKTOP) */}
            <section className="hidden lg:block relative w-full bg-gray-50">
                <div
                    className="relative w-full h-[460px] overflow-hidden group"
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                >
                    {/* Background with gradient */}
                    <div className="absolute inset-0 bg-linear-to-br from-(--primary)/10 via-gray-50 to-gray-100" />

                    {/* Container */}
                    <div className="relative max-w-7xl mx-auto h-full px-8 xl:px-12 flex items-center justify-between">
                        {/* Left Content - Text */}
                        <div className="flex-1 max-w-xl space-y-4">
                            {/* Eyebrow Text (Optional) */}
                            {currentBanner.badge && (
                                <p className="text-sm font-medium text-gray-600 uppercase tracking-wide">
                                    {currentBanner.badge}
                                </p>
                            )}

                            {/* Primary Headline */}
                            <h1 className="text-5xl lg:text-6xl font-bold leading-tight text-gray-900">
                                {currentBanner.title}
                            </h1>

                            {/* Subtext */}
                            {currentBanner.subtitle && (
                                <p className="text-lg text-gray-600 font-medium">{currentBanner.subtitle}</p>
                            )}

                            {/* CTA Button */}
                            <div className="pt-2">
                                <Link href={currentBanner.ctaLink || "/products"}>
                                    <Button
                                        className="h-12 px-8 rounded-xl bg-(--primary) hover:bg-(--primary)/90 text-white font-semibold text-base shadow-lg hover:shadow-xl transition-all duration-200"
                                        variant="default"
                                    >
                                        {currentBanner.ctaText || "Shop now"}
                                    </Button>
                                </Link>
                            </div>
                        </div>

                        {/* Right Content - Image */}
                        <div className="flex-1 flex justify-end items-center">
                            <div className="relative w-full max-w-[500px] lg:max-w-[600px] h-[420px]">
                                {displayBanners.map((banner, index) => (
                                    <div
                                        key={banner.id}
                                        className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                                            index === current ? "opacity-100 z-0" : "opacity-0 z-0"
                                        }`}
                                    >
                                        <Image
                                            src={banner.image}
                                            alt={banner.title}
                                            fill
                                            className="object-contain object-center"
                                            priority={index === 0}
                                            sizes="(min-width: 1024px) 600px, 500px"
                                            quality={95}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Carousel Navigation - Desktop Only */}
                    {displayBanners.length > 1 && (
                        <>
                            <button
                                onClick={() => {
                                    setCurrent((prev) => (prev === 0 ? displayBanners.length - 1 : prev - 1));
                                }}
                                className="absolute left-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white backdrop-blur-sm p-2.5 rounded-full text-gray-700 transition-all duration-200 opacity-0 group-hover:opacity-100 z-30 shadow-lg hover:shadow-xl"
                                aria-label="Previous slide"
                                onMouseEnter={() => setIsPaused(true)}
                                onMouseLeave={() => setIsPaused(false)}
                            >
                                <svg
                                    className="w-5 h-5"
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
                                className="absolute right-4 top-1/2 -translate-y-1/2 bg-white/80 hover:bg-white backdrop-blur-sm p-2.5 rounded-full text-gray-700 transition-all duration-200 opacity-0 group-hover:opacity-100 z-30 shadow-lg hover:shadow-xl"
                                aria-label="Next slide"
                                onMouseEnter={() => setIsPaused(true)}
                                onMouseLeave={() => setIsPaused(false)}
                            >
                                <svg
                                    className="w-5 h-5"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                    strokeWidth={2}
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                </svg>
                            </button>

                            {/* Indicators */}
                            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-30">
                                {displayBanners.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setCurrent(index)}
                                        className={`rounded-full transition-all duration-300 ${
                                            current === index
                                                ? "bg-(--primary) w-8 h-2 shadow-md"
                                                : "bg-gray-400 hover:bg-gray-500 w-2 h-2"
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
