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
            className="relative w-full aspect-[16/9] md:aspect-[21/9] overflow-hidden group"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
        >
            {/* Slides */}
            <div
                className="flex h-full transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${current * 100}%)` }}
            >
                {displayBanners.map((banner, index) => (
                    <div key={banner.id} className="w-full h-full flex-shrink-0 relative">
                        <Image src={banner.image} alt={banner.title} fill className="object-cover" priority={index === 0} />
                        <div className="absolute cursor-pointer inset-0 bg-black/30 flex items-center justify-center">
                            <div className="text-center text-white px-4">
                                <h1 className="text-4xl md:text-6xl font-bold mb-4 drop-shadow-md">{banner.title}</h1>
                                {banner.subtitle && <p className="text-xl md:text-2xl drop-shadow-md">{banner.subtitle}</p>}
                                {/* <button className="mt-8 px-8 py-3 bg-[var(--primary)] text-white rounded-full font-semibold hover:bg-blue-700 transition-colors">
                                    Shop Now
                                </button> */}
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
                        className="absolute cursor-pointer left-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 backdrop-blur-sm p-3 rounded-full text-white transition-all opacity-0 group-hover:opacity-100"
                        aria-label="Previous slide"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <button
                        onClick={nextSlide}
                        className="absolute cursor-pointer right-4 top-1/2 -translate-y-1/2 bg-white/20 hover:bg-white/40 backdrop-blur-sm p-3 rounded-full text-white transition-all opacity-0 group-hover:opacity-100"
                        aria-label="Next slide"
                    >
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                </>
            )}

            {/* Indicators */}
            {displayBanners.length > 1 && (
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
                    {displayBanners.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => goToSlide(index)}
                            className={`w-3 h-3 rounded-full transition-all ${
                                current === index ? "bg-white w-8" : "bg-white/50 hover:bg-white/80"
                            }`}
                            aria-label={`Go to slide ${index + 1}`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
