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
        <section className="relative w-full bg-gradient-to-b from-gray-900 via-black to-gray-900">
            <div className="relative w-full aspect-video overflow-hidden rounded-xl md:rounded-2xl md:mx-auto md:max-w-7xl shadow-xl md:shadow-2xl border border-white/5 md:border-white/10 group">
                {/* Banner Image Container with Fade Effect */}
                <div className="relative w-full h-full">
                    {displayBanners.map((banner, index) => (
                        <div
                            key={banner.id}
                            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                                index === current ? "opacity-100 z-0" : "opacity-0 z-0"
                            }`}
                        >
                            {/* Desktop Image with subtle scale effect - Fill container properly */}
                            <div className="hidden md:block absolute inset-0 scale-105 group-hover:scale-100 transition-transform duration-[8000ms] ease-out">
                                <Image
                                    src={banner.image}
                                    alt={banner.title}
                                    fill
                                    className="object-cover object-center"
                                    priority={index === 0}
                                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 100vw, 1280px"
                                    quality={95}
                                    style={{ objectPosition: 'center center' }}
                                />
                            </div>
                            {/* Mobile Image - Fill container properly */}
                            <div className="md:hidden absolute inset-0">
                                <Image
                                    src={banner.mobileImage || banner.image}
                                    alt={banner.title}
                                    fill
                                    className="object-cover object-center"
                                    priority={index === 0}
                                    sizes="100vw"
                                    quality={90}
                                    style={{ objectPosition: 'center center' }}
                                />
                            </div>
                        </div>
                    ))}

                    {/* Premium Multi-Layer Gradient Overlay - Enhanced for both Mobile and Desktop */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 via-black/35 to-transparent md:from-black/75 md:via-black/50 md:via-black/35 md:to-black/10 pointer-events-none z-10" />
                    {/* Subtle radial gradient for depth */}
                    <div className="absolute inset-0 pointer-events-none z-10" style={{ background: 'radial-gradient(circle at center, transparent 0%, rgba(0,0,0,0.15) 100%)' }} />
                    {/* Shimmer effect overlay */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />

                    {/* Content Block - Enhanced for Desktop */}
                    <div
                        className="absolute inset-0 flex items-end md:items-center md:justify-start pointer-events-none z-20"
                        onMouseEnter={() => setIsPaused(true)}
                        onMouseLeave={() => setIsPaused(false)}
                    >
                        <div className="p-5 sm:p-6 md:p-8 lg:p-12 max-w-[280px] sm:max-w-[320px] md:max-w-[500px] lg:max-w-[600px] pointer-events-auto animate-[slide-up_0.8s_ease-out]">
                            {/* Optional Badge - Premium Enhanced for Mobile & Desktop */}
                            {currentBanner.badge && (
                                <div className="mb-4 md:mb-5 animate-[fade-in_0.6s_ease-out_0.2s_backwards]">
                                    <Badge
                                        variant="secondary"
                                        className="text-xs sm:text-sm font-semibold bg-white/95 text-gray-900 hover:bg-white border-0 shadow-xl backdrop-blur-sm px-3 py-1.5 sm:px-4 sm:py-2"
                                    >
                                        {currentBanner.badge}
                                    </Badge>
                                </div>
                            )}

                            {/* Heading - Premium Typography for Mobile & Desktop */}
                            <h1 className="text-white font-bold text-3xl sm:text-4xl leading-[1.15] md:text-5xl lg:text-6xl md:leading-[1.15] mb-3 sm:mb-4 md:mb-4 lg:mb-5 drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)] md:drop-shadow-[0_6px_20px_rgba(0,0,0,0.9)] tracking-tight animate-[fade-in_0.8s_ease-out_0.3s_backwards]">
                                <span className="block">{currentBanner.title}</span>
                            </h1>

                            {/* Optional Subtext - Premium Enhanced */}
                            {currentBanner.subtitle && (
                                <p className="text-white/95 text-base sm:text-lg md:text-lg lg:text-xl mb-5 sm:mb-6 md:mb-6 lg:mb-8 line-clamp-2 md:line-clamp-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)] font-semibold sm:font-medium animate-[fade-in_0.8s_ease-out_0.5s_backwards]">
                                    {currentBanner.subtitle}
                                </p>
                            )}

                            {/* Premium CTA Button - Enhanced for Mobile & Desktop */}
                            <div className="animate-[fade-in_0.8s_ease-out_0.7s_backwards]">
                                <Link href={currentBanner.ctaLink || "/products"}>
                                    <Button
                                        className="!rounded-full !h-12 sm:!h-13 md:!h-14 lg:!h-16 !px-6 sm:!px-7 md:!px-8 lg:!px-10 !bg-white !text-gray-900 hover:!bg-gray-50 !font-bold !text-sm sm:!text-base md:!text-base lg:!text-lg !shadow-2xl hover:!shadow-[0_0_30px_rgba(255,255,255,0.3)] hover:!scale-105 active:!scale-95 !transition-all !duration-300 !border-0 relative overflow-hidden group/btn"
                                        variant="default"
                                    >
                                        <span className="relative z-10 flex items-center gap-2">
                                            {currentBanner.ctaText || "Shop now"}
                                            <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-5 md:h-5 transition-transform group-hover/btn:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                            </svg>
                                        </span>
                                        {/* Shine effect on hover */}
                                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-200%] group-hover/btn:translate-x-[200%] transition-transform duration-1000 ease-in-out" />
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Carousel Navigation - Premium Enhanced for Desktop */}
                    {displayBanners.length > 1 && (
                        <>
                            {/* Previous/Next buttons - Premium styling */}
                            <button
                                onClick={() => {
                                    setCurrent((prev) => (prev === 0 ? displayBanners.length - 1 : prev - 1));
                                }}
                                className="hidden md:flex absolute left-6 top-1/2 -translate-y-1/2 bg-white/15 hover:bg-white/25 backdrop-blur-md p-3 rounded-full text-white transition-all duration-300 opacity-0 group-hover:opacity-100 z-30 border border-white/20 hover:border-white/40 hover:scale-110 shadow-lg hover:shadow-xl"
                                aria-label="Previous slide"
                                onMouseEnter={() => setIsPaused(true)}
                                onMouseLeave={() => setIsPaused(false)}
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <button
                                onClick={() => {
                                    setCurrent((prev) => (prev === displayBanners.length - 1 ? 0 : prev + 1));
                                }}
                                className="hidden md:flex absolute right-6 top-1/2 -translate-y-1/2 bg-white/15 hover:bg-white/25 backdrop-blur-md p-3 rounded-full text-white transition-all duration-300 opacity-0 group-hover:opacity-100 z-30 border border-white/20 hover:border-white/40 hover:scale-110 shadow-lg hover:shadow-xl"
                                aria-label="Next slide"
                                onMouseEnter={() => setIsPaused(true)}
                                onMouseLeave={() => setIsPaused(false)}
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                </svg>
                            </button>

                            {/* Premium Indicators - Enhanced design for Mobile & Desktop */}
                            <div className="absolute bottom-5 sm:bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 flex gap-2 sm:gap-3 z-30">
                                {displayBanners.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setCurrent(index)}
                                        className={`rounded-full transition-all duration-500 backdrop-blur-sm ${
                                            current === index
                                                ? "bg-white w-8 sm:w-10 h-2 shadow-xl border border-white/40"
                                                : "bg-white/50 hover:bg-white/70 w-2 h-2 border border-white/30"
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
