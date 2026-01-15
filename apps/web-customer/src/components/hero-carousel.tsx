"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";

export interface Banner {
    id: string;
    image: string;
    mobileImage?: string;
    title: string;
    subtitle?: string;
}

interface HeroCarouselProps {
    banners?: Banner[];
}

export function HeroCarousel({ banners = [] }: HeroCarouselProps) {
    const [current, setCurrent] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    // Use default banners if none provided
    const displayBanners =
        banners.length > 0
            ? banners
            : [
                  {
                      id: "default-1",
                      image: "https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=2070&auto=format&fit=crop",
                      title: "Welcome to Glanz Costumes",
                      subtitle: "Discover our exclusive collection",
                  },
              ];

    const nextSlide = useCallback(() => {
        setCurrent((prev) => (prev === displayBanners.length - 1 ? 0 : prev + 1));
    }, [displayBanners.length]);

    const prevSlide = () => {
        setCurrent((prev) => (prev === 0 ? displayBanners.length - 1 : prev - 1));
    };

    const goToSlide = (index: number) => {
        setCurrent(index);
    };

    useEffect(() => {
        if (isPaused || displayBanners.length <= 1) return;
        const interval = setInterval(nextSlide, 5000);
        return () => clearInterval(interval);
    }, [isPaused, nextSlide, displayBanners.length]);

    if (displayBanners.length === 0) return null;

    return (
        <div
            className="relative w-full aspect-4/5 sm:aspect-3/2 md:aspect-21/9 lg:aspect-21/8 overflow-hidden group"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
        >
            {/* Slides - Fade Animation */}
            <div className="relative w-full h-full">
                {displayBanners.map((banner, index) => (
                    <div
                        key={banner.id}
                        className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                            index === current ? "opacity-100 z-10" : "opacity-0 z-0"
                        }`}
                    >
                        {/* Desktop Image */}
                        <Image
                            src={banner.image}
                            alt={banner.title}
                            fill
                            className="hidden md:block object-cover object-center"
                            priority={index === 0}
                            sizes="100vw"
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
                        {/* Gradient Overlay */}
                        <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/30 to-transparent md:bg-linear-to-r md:from-black/70 md:via-black/40 md:to-transparent flex items-end sm:items-center">
                            <div className="w-full px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 pb-16 sm:pb-0">
                                <div className="max-w-xl md:max-w-2xl lg:max-w-3xl text-white">
                                    <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl xl:text-6xl font-bold mb-2 sm:mb-3 md:mb-4 leading-tight drop-shadow-lg">
                                        {banner.title}
                                    </h1>
                                    {banner.subtitle && (
                                        <p className="text-sm sm:text-base md:text-lg lg:text-xl mb-4 sm:mb-5 md:mb-6 text-white/90 font-light leading-relaxed max-w-lg md:max-w-2xl">
                                            {banner.subtitle}
                                        </p>
                                    )}
                                    <button className="px-5 sm:px-6 md:px-8 py-2.5 sm:py-3 md:py-3.5 bg-white text-gray-900 font-semibold rounded-full hover:bg-gray-50 active:bg-gray-100 transition-all duration-200 text-xs sm:text-sm md:text-base shadow-xl hover:scale-105 active:scale-100 whitespace-nowrap">
                                        Shop Now
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Navigation Arrows - Hidden on mobile, visible on hover for larger screens */}
            {displayBanners.length > 1 && (
                <>
                    <button
                        onClick={prevSlide}
                        className="absolute left-2 sm:left-4 md:left-6 lg:left-8 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white backdrop-blur-sm p-2 sm:p-2.5 md:p-3 rounded-full text-gray-900 transition-all duration-200 opacity-0 group-hover:opacity-100 shadow-lg hover:shadow-xl hover:scale-110 active:scale-100 z-10"
                        aria-label="Previous slide"
                    >
                        <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <button
                        onClick={nextSlide}
                        className="absolute right-2 sm:right-4 md:right-6 lg:right-8 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white backdrop-blur-sm p-2 sm:p-2.5 md:p-3 rounded-full text-gray-900 transition-all duration-200 opacity-0 group-hover:opacity-100 shadow-lg hover:shadow-xl hover:scale-110 active:scale-100 z-10"
                        aria-label="Next slide"
                    >
                        <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                </>
            )}

            {/* Indicators */}
            {displayBanners.length > 1 && (
                <div className="absolute bottom-4 sm:bottom-5 md:bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 sm:gap-2 z-10">
                    {displayBanners.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => goToSlide(index)}
                            className={`rounded-full transition-all duration-300 ${
                                current === index
                                    ? "bg-white w-6 sm:w-8 h-1.5 sm:h-2 shadow-md"
                                    : "bg-white/50 hover:bg-white/70 w-1.5 sm:w-2 h-1.5 sm:h-2"
                            }`}
                            aria-label={`Go to slide ${index + 1}`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
