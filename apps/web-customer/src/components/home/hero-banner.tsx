"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface HeroBannerData {
    id: string;
    image?: string | null;
    mobileImage?: string;
    title: string;
    subtitle?: string;
    ctaText?: string | null;
    ctaLink?: string;
    badge?: string;
    video?: string;
}

interface HeroBannerProps {
    banners?: HeroBannerData[];
}

/**
 * Premium, sales-optimized hero banner component (mobile-first)
 * - 16:9 aspect ratio on mobile for consistent, professional appearance
 * - Sleek typography and high-contrast neutral CTA buttons
 * - Mobile swipe functionality and indicator dots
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

    // Slow fade carousel
    useEffect(() => {
        if (isPaused || displayBanners.length <= 1) return;
        const interval = setInterval(() => {
            setCurrent((prev) => (prev === displayBanners.length - 1 ? 0 : prev + 1));
        }, 8000);
        return () => clearInterval(interval);
    }, [isPaused, displayBanners.length]);

    const [touchStart, setTouchStart] = useState<number | null>(null);
    const [touchEnd, setTouchEnd] = useState<number | null>(null);
    const minSwipeDistance = 50;

    const onTouchStart = (e: React.TouchEvent) => {
        setTouchEnd(null);
        setTouchStart(e.targetTouches[0].clientX);
    };

    const onTouchMove = (e: React.TouchEvent) => {
        setTouchEnd(e.targetTouches[0].clientX);
    };

    const onTouchEnd = () => {
        if (!touchStart || !touchEnd) return;
        const distance = touchStart - touchEnd;
        const isLeftSwipe = distance > minSwipeDistance;
        const isRightSwipe = distance < -minSwipeDistance;

        if (isLeftSwipe) {
            setCurrent((prev) => (prev === displayBanners.length - 1 ? 0 : prev + 1));
        } else if (isRightSwipe) {
            setCurrent((prev) => (prev === 0 ? displayBanners.length - 1 : prev - 1));
        }
    };

    if (displayBanners.length === 0) return null;

    const currentBanner = displayBanners[current];

    return (
        <>
            {/* Mobile Hero Section - Sleek & Premium */}
            <section className="px-4 pt-4 lg:hidden">
                <div 
                    className="relative w-full aspect-[16/9] overflow-hidden rounded-2xl shadow-xl group"
                    onTouchStart={onTouchStart}
                    onTouchMove={onTouchMove}
                    onTouchEnd={onTouchEnd}
                >
                    <div className="relative w-full h-full">
                        {displayBanners.map((banner, index) => {
                            const slideContent = (
                                <div
                                    key={banner.id}
                                    className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                                        index === current ? "opacity-100 z-0" : "opacity-0 z-0"
                                    }`}
                                >
                                    <div className="absolute inset-0">
                                        {banner.video ? (
                                                <video
                                                    src={banner.video}
                                                    className="w-full h-full object-cover"
                                                    autoPlay
                                                    muted
                                                    loop
                                                    playsInline
                                                    aria-hidden="true"
                                                />
                                        ) : banner.image || banner.mobileImage ? (
                                             <Image
                                                src={banner.mobileImage || banner.image || ""}
                                                alt={banner.title || "Glanz Costumes Banner"}
                                                fill
                                                className="object-cover"
                                                priority={index === 0}
                                                {...(index === 0 ? { fetchPriority: "high" } : {})}
                                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 1200px"
                                                quality={75}
                                            />
                                        ) : (
                                            <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-black" />
                                        )}
                                    </div>
                                </div>
                            );

                            return banner.ctaLink ? (
                                <Link key={banner.id} href={banner.ctaLink}>
                                    {slideContent}
                                </Link>
                            ) : slideContent;
                        })}
                        <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/20 to-transparent pointer-events-none z-10" />
                        <div className="absolute inset-x-0 bottom-0 flex items-end z-20 pointer-events-none">
                            <div className="p-6 w-full flex justify-between items-end">
                                <div className="flex-1">
                                    {currentBanner.title && (
                                        <h2 className="text-white font-black text-2xl leading-tight mb-4 drop-shadow-lg font-playfair-custom tracking-tight">
                                            {currentBanner.title}
                                        </h2>
                                    )}
                                    {currentBanner.ctaText && (
                                        <div className="inline-flex items-center gap-2 bg-white text-black px-5 py-2.5 rounded-full text-[10px] font-black uppercase tracking-[0.15em] shadow-xl active:scale-95 transition-all pointer-events-auto">
                                            {currentBanner.ctaText}
                                            <ArrowRight size={10} strokeWidth={3} />
                                        </div>
                                    )}
                                </div>

                                {displayBanners.length > 1 && (
                                    <div className="flex gap-1.5 mb-1.5 ml-4">
                                        {displayBanners.map((_, index) => (
                                            <div
                                                key={index}
                                                className={`h-1 rounded-full transition-all duration-300 ${
                                                    current === index ? "bg-white w-4" : "bg-white/40 w-1"
                                                }`}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Desktop Hero Section */}
            <section className="hidden lg:block px-4 pt-8 xl:px-8 xl:pt-10">
                <div
                    className="relative w-full h-[380px] xl:h-[480px] overflow-hidden rounded-2xl shadow-2xl group"
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                >
                    {displayBanners.map((banner, index) => {
                        const slideContent = (
                            <div
                                key={banner.id}
                                className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                                    index === current ? "opacity-100 z-10" : "opacity-0 z-0"
                                }`}
                            >
                                {banner.video ? (
                                    <video
                                        src={banner.video}
                                        className="w-full h-full object-cover"
                                        autoPlay
                                        muted
                                        loop
                                        playsInline
                                    />
                                ) : banner.image ? (
                                     <Image
                                        src={banner.image}
                                        alt={banner.title || "Glanz Costumes Banner"}
                                        fill
                                        className="object-cover"
                                        priority={index === 0}
                                        {...(index === 0 ? { fetchPriority: "high" } : {})}
                                        sizes="100vw"
                                        quality={75}
                                    />
                                ) : (
                                    <div className="absolute inset-0 bg-gradient-to-br from-gray-800 to-black" />
                                )}
                                <div className="absolute inset-0 bg-linear-to-r from-black/80 via-black/20 to-transparent" />
                            </div>
                        );

                        return banner.ctaLink ? (
                            <Link key={banner.id} href={banner.ctaLink}>
                                {slideContent}
                            </Link>
                        ) : slideContent;
                    })}
 
                    <div className="relative z-20 h-full max-w-7xl mx-auto px-16 xl:px-24 flex items-center pointer-events-none">
                        <div className="max-w-xl space-y-8">
                            {currentBanner.badge && (
                                <div className="inline-block bg-white text-black px-5 py-2 text-xs font-black tracking-[0.2em] uppercase rounded-full shadow-xl">
                                    {currentBanner.badge}
                                </div>
                            )}
 
                            <div className="space-y-6">
                                {currentBanner.title && (
                                    <h2 className="text-4xl lg:text-4xl xl:text-5xl font-black leading-[1.05] text-white drop-shadow-2xl font-playfair-custom tracking-tight">
                                        {currentBanner.title}
                                    </h2>
                                )}
 
                                {currentBanner.subtitle && (
                                    <p className="text-lg xl:text-xl text-white/90 font-medium max-w-lg drop-shadow-lg leading-relaxed">
                                        {currentBanner.subtitle}
                                    </p>
                                )}
                            </div>
 
                            {currentBanner.ctaText && (
                                <div className="pt-4 pointer-events-auto">
                                    <div className="inline-block">
                                        <Button
                                            className="h-12 px-8 rounded-full bg-white text-black font-black text-sm shadow-xl hover:bg-gray-50 hover:scale-105 active:scale-95 transition-all duration-300 border-0 uppercase tracking-[0.15em]"
                                            aria-label={currentBanner.ctaText || "Shop now"}
                                        >
                                            {currentBanner.ctaText || "Shop now"}
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
 
                    {displayBanners.length > 1 && (
                        <>
                            <button
                                onClick={() => setCurrent((prev) => (prev === 0 ? displayBanners.length - 1 : prev - 1))}
                                className="absolute left-8 top-1/2 -translate-y-1/2 z-30 bg-white/10 backdrop-blur-md border border-white/20 text-white p-4 rounded-full transition-all duration-300 opacity-0 group-hover:opacity-100 hover:bg-white hover:text-black hover:scale-110 active:scale-95"
                                aria-label="Previous slide"
                            >
                                <ChevronLeft size={24} strokeWidth={3} />
                            </button>
                            <button
                                onClick={() => setCurrent((prev) => (prev === displayBanners.length - 1 ? 0 : prev + 1))}
                                className="absolute right-8 top-1/2 -translate-y-1/2 z-30 bg-white/10 backdrop-blur-md border border-white/20 text-white p-4 rounded-full transition-all duration-300 opacity-0 group-hover:opacity-100 hover:bg-white hover:text-black hover:scale-110 active:scale-95"
                                aria-label="Next slide"
                            >
                                <ChevronRight size={24} strokeWidth={3} />
                            </button>
 
                            <div className="absolute bottom-12 left-1/2 -translate-x-1/2 flex gap-3 z-30">
                                {displayBanners.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => setCurrent(index)}
                                        className={`h-2 rounded-full transition-all duration-500 ${
                                            current === index ? "bg-white w-12" : "bg-white/40 w-3 hover:bg-white/60"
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
