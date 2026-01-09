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
        <section className="relative w-full bg-white md:bg-gray-50 md:py-8">
            <div className="relative w-full aspect-video overflow-hidden md:mx-auto md:max-w-7xl md:rounded-3xl md:shadow-2xl md:border md:border-gray-200/50 group">
                {/* Banner Image Container with Fade Effect */}
                <div className="relative w-full h-full bg-gray-100">
                    {displayBanners.map((banner, index) => (
                        <div
                            key={banner.id}
                            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                                index === current ? "opacity-100 z-0" : "opacity-0 z-0"
                            }`}
                        >
                            {/* Desktop Image - Premium with subtle zoom effect */}
                            <div className="hidden md:block absolute inset-0 transform transition-transform duration-[10000ms] ease-out group-hover:scale-105">
                                <Image
                                    src={banner.image}
                                    alt={banner.title}
                                    fill
                                    className="object-cover object-center"
                                    priority={index === 0}
                                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 100vw, 1280px"
                                    quality={98}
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

                    {/* Premium Multi-Layer Gradient Overlay - Desktop Enhanced */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/10 md:from-black/80 md:via-black/50 md:via-black/30 md:to-black/10 pointer-events-none z-10" />
                    {/* Subtle radial overlay for depth - Desktop only */}
                    <div className="hidden md:block absolute inset-0 pointer-events-none z-10" style={{ background: 'radial-gradient(ellipse 80% 50% at 50% 100%, rgba(0,0,0,0.4) 0%, transparent 70%)' }} />
                    {/* Light vignette effect - Desktop only */}
                    <div className="hidden md:block absolute inset-0 pointer-events-none z-10" style={{ background: 'radial-gradient(circle at center, transparent 0%, rgba(0,0,0,0.1) 100%)' }} />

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

                        {/* Desktop Content - Premium Design */}
                        <div className="hidden md:block p-12 lg:p-16 xl:p-20 max-w-[600px] lg:max-w-[700px] xl:max-w-[800px] pointer-events-auto">
                            {/* Optional Badge - Premium */}
                            {currentBanner.badge && (
                                <div className="mb-6 lg:mb-8 animate-[fade-in_0.6s_ease-out]">
                                    <Badge
                                        variant="secondary"
                                        className="text-sm lg:text-base font-bold bg-white/98 text-gray-900 border-0 shadow-2xl backdrop-blur-sm px-5 py-2 lg:px-6 lg:py-2.5"
                                    >
                                        {currentBanner.badge}
                                    </Badge>
                                </div>
                            )}

                            {/* Heading - Premium Typography */}
                            <h1 className="text-white font-extrabold text-5xl lg:text-6xl xl:text-7xl leading-[1.1] mb-5 lg:mb-6 drop-shadow-[0_4px_20px_rgba(0,0,0,0.8)] md:drop-shadow-[0_6px_30px_rgba(0,0,0,0.9)] tracking-tight animate-[fade-in_0.8s_ease-out_0.2s_backwards]">
                                {currentBanner.title}
                            </h1>

                            {/* Optional Subtext - Premium */}
                            {currentBanner.subtitle && (
                                <p className="text-white/98 text-xl lg:text-2xl xl:text-3xl mb-8 lg:mb-10 xl:mb-12 font-semibold lg:font-bold drop-shadow-[0_2px_12px_rgba(0,0,0,0.7)] leading-relaxed animate-[fade-in_0.8s_ease-out_0.4s_backwards]">
                                    {currentBanner.subtitle}
                                </p>
                            )}

                            {/* CTA Button - Premium Design */}
                            <div className="animate-[fade-in_0.8s_ease-out_0.6s_backwards]">
                                <Link href={currentBanner.ctaLink || "/products"}>
                                    <Button
                                        className="!rounded-full !h-16 lg:!h-[72px] xl:!h-20 !px-10 lg:!px-12 xl:!px-14 !bg-white !text-gray-900 hover:!bg-gray-50 !font-extrabold !text-lg lg:!text-xl xl:!text-2xl !shadow-2xl hover:!shadow-[0_0_40px_rgba(255,255,255,0.4)] hover:!scale-110 active:!scale-105 !transition-all !duration-300 !border-0 relative overflow-hidden group/btn"
                                        variant="default"
                                    >
                                        <span className="relative z-10 flex items-center gap-3 lg:gap-4">
                                            {currentBanner.ctaText || "Shop now"}
                                            <svg className="w-6 h-6 lg:w-7 lg:h-7 xl:w-8 xl:h-8 transition-transform duration-300 group-hover/btn:translate-x-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                            </svg>
                                        </span>
                                        {/* Premium shine effect */}
                                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent translate-x-[-200%] group-hover/btn:translate-x-[200%] transition-transform duration-1000 ease-in-out" />
                                    </Button>
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Carousel Navigation - Premium Desktop Design */}
                    {displayBanners.length > 1 && (
                        <>
                            {/* Previous/Next buttons - Premium Desktop */}
                            <button
                                onClick={() => {
                                    setCurrent((prev) => (prev === 0 ? displayBanners.length - 1 : prev - 1));
                                }}
                                className="hidden md:flex absolute left-6 lg:left-8 top-1/2 -translate-y-1/2 bg-white/25 hover:bg-white/40 backdrop-blur-md p-3 lg:p-4 rounded-full text-white transition-all duration-300 opacity-0 group-hover:opacity-100 z-30 border border-white/30 hover:border-white/50 hover:scale-110 shadow-xl hover:shadow-2xl"
                                aria-label="Previous slide"
                                onMouseEnter={() => setIsPaused(true)}
                                onMouseLeave={() => setIsPaused(false)}
                            >
                                <svg className="w-6 h-6 lg:w-7 lg:h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <button
                                onClick={() => {
                                    setCurrent((prev) => (prev === displayBanners.length - 1 ? 0 : prev + 1));
                                }}
                                className="hidden md:flex absolute right-6 lg:right-8 top-1/2 -translate-y-1/2 bg-white/25 hover:bg-white/40 backdrop-blur-md p-3 lg:p-4 rounded-full text-white transition-all duration-300 opacity-0 group-hover:opacity-100 z-30 border border-white/30 hover:border-white/50 hover:scale-110 shadow-xl hover:shadow-2xl"
                                aria-label="Next slide"
                                onMouseEnter={() => setIsPaused(true)}
                                onMouseLeave={() => setIsPaused(false)}
                            >
                                <svg className="w-6 h-6 lg:w-7 lg:h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                </svg>
                            </button>

                            {/* Indicators - Premium Design */}
                            <div className="absolute bottom-4 md:bottom-8 lg:bottom-10 left-1/2 -translate-x-1/2 flex gap-3 z-30">
                                {displayBanners.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setCurrent(index)}
                                        className={`rounded-full transition-all duration-500 backdrop-blur-sm ${
                                            current === index
                                                ? "bg-white w-12 lg:w-14 h-3 shadow-2xl border border-white/50"
                                                : "bg-white/70 hover:bg-white/90 w-3 h-3 border border-white/40"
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
