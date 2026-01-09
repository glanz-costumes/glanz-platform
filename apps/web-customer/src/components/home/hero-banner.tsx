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
        <section className="relative w-full bg-white">
            <div className="relative w-full aspect-video overflow-hidden md:mx-auto md:max-w-7xl md:rounded-lg md:shadow-md group">
                {/* Banner Image Container */}
                <div className="relative w-full h-full bg-gray-100">
                    {displayBanners.map((banner, index) => (
                        <div
                            key={banner.id}
                            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                                index === current ? "opacity-100 z-0" : "opacity-0 z-0"
                            }`}
                        >
                            {/* Desktop Image - Simple, no effects */}
                            <div className="hidden md:block absolute inset-0">
                                <Image
                                    src={banner.image}
                                    alt={banner.title}
                                    fill
                                    className="object-cover object-center"
                                    priority={index === 0}
                                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 100vw, 1280px"
                                    quality={95}
                                />
                            </div>
                            {/* Mobile Image - Full image visible (keep as is) */}
                            <div className="md:hidden absolute inset-0">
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

                    {/* Simple Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/40 to-black/10 md:from-black/60 md:via-black/30 md:to-transparent pointer-events-none z-10" />

                    {/* Content Block - Premium Desktop Design */}
                    <div
                        className="absolute inset-0 flex items-end md:items-center md:justify-start pointer-events-none z-20"
                        onMouseEnter={() => setIsPaused(true)}
                        onMouseLeave={() => setIsPaused(false)}
                    >
                        {/* Mobile Content - Keep as is */}
                        <div className="md:hidden p-6 sm:p-8 max-w-[90%] sm:max-w-[400px] pointer-events-auto">
                            {currentBanner.badge && (
                                <div className="mb-4">
                                    <Badge
                                        variant="secondary"
                                        className="text-xs sm:text-sm font-semibold bg-white/95 text-gray-900 border-0 shadow-lg px-4 py-1.5"
                                    >
                                        {currentBanner.badge}
                                    </Badge>
                                </div>
                            )}
                            <h1 className="text-white font-bold text-3xl sm:text-4xl leading-tight mb-3 sm:mb-4 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
                                {currentBanner.title}
                            </h1>
                            {currentBanner.subtitle && (
                                <p className="text-white/95 text-base sm:text-lg mb-6 sm:mb-8 font-medium drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]">
                                    {currentBanner.subtitle}
                                </p>
                            )}
                            <div>
                                <Link href={currentBanner.ctaLink || "/products"}>
                                    <Button
                                        className="!rounded-full !h-12 !px-8 !bg-white !text-gray-900 hover:!bg-gray-50 !font-bold !text-base !shadow-xl hover:!shadow-2xl hover:!scale-105 !transition-all !duration-200 !border-0"
                                        variant="default"
                                    >
                                        <span className="flex items-center gap-2">
                                            {currentBanner.ctaText || "Shop now"}
                                            <svg className="w-5 h-5 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                            </svg>
                                        </span>
                                    </Button>
                                </Link>
                            </div>
                        </div>

                        {/* Desktop Content - Simple & Clean */}
                        <div className="hidden md:block p-10 lg:p-14 xl:p-16 max-w-[550px] lg:max-w-[650px] xl:max-w-[700px] pointer-events-auto">
                            {/* Optional Badge */}
                            {currentBanner.badge && (
                                <div className="mb-5 lg:mb-6">
                                    <Badge
                                        variant="secondary"
                                        className="text-sm font-semibold bg-white/95 text-gray-900 border-0 shadow-md px-4 py-1.5"
                                    >
                                        {currentBanner.badge}
                                    </Badge>
                                </div>
                            )}

                            {/* Heading - Clean Typography */}
                            <h1 className="text-white font-bold text-4xl lg:text-5xl xl:text-6xl leading-tight mb-4 lg:mb-5 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
                                {currentBanner.title}
                            </h1>

                            {/* Optional Subtext */}
                            {currentBanner.subtitle && (
                                <p className="text-white/95 text-lg lg:text-xl xl:text-2xl mb-6 lg:mb-8 font-medium drop-shadow-[0_1px_4px_rgba(0,0,0,0.4)]">
                                    {currentBanner.subtitle}
                                </p>
                            )}

                            {/* CTA Button - Simple Design */}
                            <div>
                                <Link href={currentBanner.ctaLink || "/products"}>
                                    <Button
                                        className="!rounded-full !h-12 lg:!h-14 !px-8 lg:!px-10 !bg-white !text-gray-900 hover:!bg-gray-50 !font-semibold !text-base lg:!text-lg !shadow-lg hover:!shadow-xl !transition-all !duration-200 !border-0"
                                        variant="default"
                                    >
                                        <span className="flex items-center gap-2">
                                            {currentBanner.ctaText || "Shop now"}
                                            <svg className="w-5 h-5 lg:w-6 lg:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                            </svg>
                                        </span>
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Carousel Navigation - Simple & Clean */}
                    {displayBanners.length > 1 && (
                        <>
                            {/* Previous/Next buttons */}
                            <button
                                onClick={() => {
                                    setCurrent((prev) => (prev === 0 ? displayBanners.length - 1 : prev - 1));
                                }}
                                className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 backdrop-blur-sm p-2.5 rounded-full text-white transition-colors duration-200 opacity-0 group-hover:opacity-100 z-30"
                                aria-label="Previous slide"
                                onMouseEnter={() => setIsPaused(true)}
                                onMouseLeave={() => setIsPaused(false)}
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <button
                                onClick={() => {
                                    setCurrent((prev) => (prev === displayBanners.length - 1 ? 0 : prev + 1));
                                }}
                                className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/30 backdrop-blur-sm p-2.5 rounded-full text-white transition-colors duration-200 opacity-0 group-hover:opacity-100 z-30"
                                aria-label="Next slide"
                                onMouseEnter={() => setIsPaused(true)}
                                onMouseLeave={() => setIsPaused(false)}
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                </svg>
                            </button>

                            {/* Indicators - Simple Design */}
                            <div className="absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-30">
                                {displayBanners.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setCurrent(index)}
                                        className={`rounded-full transition-all duration-300 ${
                                            current === index
                                                ? "bg-white w-8 h-2 shadow-md"
                                                : "bg-white/60 hover:bg-white/80 w-2 h-2"
                                        }`}
                                        aria-label={`Go to slide ${index + 1}`}
                                    />
                                ))}
                            </div>
                        </>
                    )}
                </div>
            </div>
        </section>
    );
}
