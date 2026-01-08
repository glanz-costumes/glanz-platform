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
            className="relative w-full h-[60vh] md:h-[70vh] lg:h-[80vh] overflow-hidden group"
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
                        <Image 
                            src={banner.image} 
                            alt={banner.title} 
                            fill 
                            className="object-cover" 
                            priority={index === 0}
                            sizes="100vw"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-black/30 flex items-center">
                            <div className="container mx-auto px-6 md:px-12">
                                <div className="max-w-2xl text-white">
                                    <h1 className="text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold mb-4 md:mb-6 leading-tight">
                                        {banner.title}
                                    </h1>
                                    {banner.subtitle && (
                                        <p className="text-lg md:text-xl lg:text-2xl mb-8 md:mb-10 text-white/90">
                                            {banner.subtitle}
                                        </p>
                                    )}
                                    <button className="px-8 md:px-10 py-3 md:py-4 bg-white text-gray-900 font-semibold rounded-full hover:bg-gray-100 transition-all text-base md:text-lg shadow-xl">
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
                        className="absolute left-4 md:left-8 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white backdrop-blur-sm p-3 md:p-4 rounded-full text-gray-900 transition-all opacity-0 group-hover:opacity-100 shadow-lg hover:scale-110"
                        aria-label="Previous slide"
                    >
                        <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <button
                        onClick={nextSlide}
                        className="absolute right-4 md:right-8 top-1/2 -translate-y-1/2 bg-white/90 hover:bg-white backdrop-blur-sm p-3 md:p-4 rounded-full text-gray-900 transition-all opacity-0 group-hover:opacity-100 shadow-lg hover:scale-110"
                        aria-label="Next slide"
                    >
                        <svg className="w-5 h-5 md:w-6 md:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                </>
            )}

            {/* Indicators */}
            {displayBanners.length > 1 && (
                <div className="absolute bottom-6 md:bottom-8 left-1/2 -translate-x-1/2 flex gap-2">
                    {displayBanners.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => goToSlide(index)}
                            className={`h-2 rounded-full transition-all duration-300 ${
                                current === index ? "bg-white w-8" : "bg-white/50 hover:bg-white/80 w-2"
                            }`}
                            aria-label={`Go to slide ${index + 1}`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
