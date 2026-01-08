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
            className="relative w-full h-[50vh] sm:h-[55vh] md:aspect-[21/9] lg:aspect-[21/8] md:h-auto overflow-hidden group"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
        >
            {/* Slides */}
            <div
                className="flex h-full transition-transform duration-700 ease-out"
                style={{ transform: `translateX(-${current * 100}%)` }}
            >
                {displayBanners.map((banner, index) => (
                    <div key={banner.id} className="w-full h-full flex-shrink-0 relative">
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
                        {/* Gradient Overlay - Professional with better opacity control */}
                        {/* Mobile: Lighter gradient for better visibility, Desktop: Standard gradient */}
                        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/45 to-black/50 md:bg-gradient-to-r md:from-black/80 md:via-black/60 md:to-black/40 flex items-center">
                            <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 w-full">
                                <div className="max-w-xl md:max-w-2xl lg:max-w-3xl text-white">
                                    <h1 className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl xl:text-7xl font-bold mb-2 sm:mb-3 md:mb-5 lg:mb-6 leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                                        {banner.title}
                                    </h1>
                                    {banner.subtitle && (
                                        <p className="text-sm sm:text-base md:text-xl lg:text-2xl mb-4 sm:mb-5 md:mb-8 lg:mb-10 text-white font-light leading-relaxed drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)] max-w-2xl">
                                            {banner.subtitle}
                                        </p>
                                    )}
                                    <button className="px-5 sm:px-7 md:px-10 py-2 sm:py-2.5 md:py-3.5 lg:py-4 bg-white text-gray-900 font-semibold rounded-full hover:bg-gray-50 active:bg-gray-100 transition-all duration-200 text-xs sm:text-sm md:text-lg shadow-2xl hover:shadow-white/20 hover:scale-105 active:scale-100 whitespace-nowrap">
                                        Shop Now
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Navigation Arrows */}
            {displayBanners.length > 1 && (
                <>
                    <button
                        onClick={prevSlide}
                        className="absolute left-3 sm:left-4 md:left-6 lg:left-8 top-1/2 -translate-y-1/2 bg-white/95 hover:bg-white backdrop-blur-md p-2.5 sm:p-3 md:p-3.5 lg:p-4 rounded-full text-gray-900 transition-all duration-200 opacity-0 group-hover:opacity-100 shadow-xl hover:shadow-2xl hover:scale-110 active:scale-100 z-10 border border-gray-200/50"
                        aria-label="Previous slide"
                    >
                        <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <button
                        onClick={nextSlide}
                        className="absolute right-3 sm:right-4 md:right-6 lg:right-8 top-1/2 -translate-y-1/2 bg-white/95 hover:bg-white backdrop-blur-md p-2.5 sm:p-3 md:p-3.5 lg:p-4 rounded-full text-gray-900 transition-all duration-200 opacity-0 group-hover:opacity-100 shadow-xl hover:shadow-2xl hover:scale-110 active:scale-100 z-10 border border-gray-200/50"
                        aria-label="Next slide"
                    >
                        <svg className="w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                </>
            )}

            {/* Indicators */}
            {displayBanners.length > 1 && (
                <div className="absolute bottom-4 sm:bottom-5 md:bottom-6 lg:bottom-8 left-1/2 -translate-x-1/2 flex gap-2 sm:gap-2.5 z-10">
                    {displayBanners.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => goToSlide(index)}
                            className={`rounded-full transition-all duration-300 ${
                                current === index 
                                    ? "bg-white w-8 sm:w-10 h-2 sm:h-2.5 shadow-lg" 
                                    : "bg-white/60 hover:bg-white/80 w-2 sm:w-2.5 h-2 sm:h-2.5"
                            }`}
                            aria-label={`Go to slide ${index + 1}`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
