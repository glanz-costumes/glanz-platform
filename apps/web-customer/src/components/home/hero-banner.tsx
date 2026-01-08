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
 * - 4:5 aspect ratio on mobile, 21:9 on tablet, 21:8 on desktop for optimal sizing
 * - Clear image focus with subtle gradient overlay (10-25% darkness)
 * - Readable heading (2-4 words) and optional subtext (1 line)
 * - Single strong CTA button (44-48px height, pill shape)
 * - Optional slow fade carousel (8 seconds per slide)
 */
export function HeroBanner({ banners = [] }: HeroBannerProps) {
    const [current, setCurrent] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isTransitioning, setIsTransitioning] = useState(false);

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
            setIsTransitioning(true);
            setTimeout(() => {
                setCurrent((prev) => (prev === displayBanners.length - 1 ? 0 : prev + 1));
                setIsTransitioning(false);
            }, 300); // Fade transition duration
        }, 8000);
        return () => clearInterval(interval);
    }, [isPaused, displayBanners.length]);

    if (displayBanners.length === 0) return null;

    const currentBanner = displayBanners[current];

    return (
        <section className="relative w-full bg-black">
            <div className="relative w-full aspect-[4/5] md:aspect-[21/9] lg:aspect-[21/8] md:h-auto overflow-hidden md:rounded-xl md:mx-auto md:max-w-6xl md:shadow-lg group">
                {/* Banner Image Container with Fade Effect */}
                <div className="relative w-full h-full">
                    {displayBanners.map((banner, index) => (
                        <div
                            key={banner.id}
                            className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                                index === current ? "opacity-100 z-0" : "opacity-0 z-0"
                            }`}
                        >
                            {/* Desktop Image */}
                            <Image
                                src={banner.image}
                                alt={banner.title}
                                fill
                                className="hidden md:block object-cover object-center"
                                priority={index === 0}
                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 100vw, 1200px"
                                quality={90}
                            />
                            {/* Mobile Image */}
                            <Image
                                src={banner.mobileImage || banner.image}
                                alt={banner.title}
                                fill
                                className="md:hidden object-cover object-center"
                                priority={index === 0}
                                sizes="100vw"
                                quality={85}
                            />
                        </div>
                    ))}

                    {/* Subtle Gradient Overlay (10-25% effective darkness) */}
                    {/* Bottom-to-top gradient for text legibility */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent pointer-events-none z-10" />

                    {/* Content Block - Bottom Left */}
                    <div
                        className="absolute inset-0 flex items-end pointer-events-none z-20"
                        onMouseEnter={() => setIsPaused(true)}
                        onMouseLeave={() => setIsPaused(false)}
                    >
                        <div className="p-4 md:p-6 lg:p-8 max-w-[220px] sm:max-w-[280px] md:max-w-[320px] pointer-events-auto">
                            {/* Optional Badge */}
                            {currentBanner.badge && (
                                <Badge
                                    variant="secondary"
                                    className="mb-2 text-xs font-medium bg-white/90 text-gray-900 hover:bg-white/95 border-0"
                                >
                                    {currentBanner.badge}
                                </Badge>
                            )}

                            {/* Heading - 2-4 words, Title Case */}
                            <h1 className="text-white font-semibold text-[26px] md:text-4xl leading-tight mb-2 md:mb-3 drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
                                {currentBanner.title}
                            </h1>

                            {/* Optional Subtext - 1 line only */}
                            {currentBanner.subtitle && (
                                <p className="text-white/75 text-sm md:text-base mb-3 md:mb-4 line-clamp-1 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)]">
                                    {currentBanner.subtitle}
                                </p>
                            )}

                            {/* Single CTA Button - Pill shape, 44-48px height */}
                            <Link href={currentBanner.ctaLink || "/products"}>
                                <Button
                                    className="!rounded-full !h-11 md:!h-12 !px-5 md:!px-6 !bg-white !text-gray-900 hover:!bg-gray-50 !font-semibold !text-sm md:!text-base !shadow-lg hover:!shadow-xl !transition-all !duration-200 !border-0"
                                    variant="default"
                                >
                                    {currentBanner.ctaText || "Shop now"}
                                </Button>
                            </Link>
                        </div>
                    </div>

                    {/* Carousel Navigation (only for multiple banners) */}
                    {displayBanners.length > 1 && (
                        <>
                            {/* Previous/Next buttons - hidden on mobile, subtle on desktop */}
                            <button
                                onClick={() => {
                                    setCurrent((prev) => (prev === 0 ? displayBanners.length - 1 : prev - 1));
                                }}
                                className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 backdrop-blur-sm p-2 rounded-full text-white transition-all opacity-0 group-hover:opacity-100 z-30"
                                aria-label="Previous slide"
                                onMouseEnter={() => setIsPaused(true)}
                                onMouseLeave={() => setIsPaused(false)}
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <button
                                onClick={() => {
                                    setCurrent((prev) => (prev === displayBanners.length - 1 ? 0 : prev + 1));
                                }}
                                className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 bg-white/10 hover:bg-white/20 backdrop-blur-sm p-2 rounded-full text-white transition-all opacity-0 group-hover:opacity-100 z-30"
                                aria-label="Next slide"
                                onMouseEnter={() => setIsPaused(true)}
                                onMouseLeave={() => setIsPaused(false)}
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>

                            {/* Indicators - subtle dots at bottom */}
                            <div className="absolute bottom-4 md:bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-30">
                                {displayBanners.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setCurrent(index)}
                                        className={`rounded-full transition-all duration-500 ${
                                            current === index
                                                ? "bg-white w-8 h-1.5 shadow-sm"
                                                : "bg-white/40 hover:bg-white/60 w-1.5 h-1.5"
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
