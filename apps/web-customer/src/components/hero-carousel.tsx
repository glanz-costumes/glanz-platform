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
        <div className="relative w-full overflow-hidden bg-white">
            {/* Slides */}
            <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${current * 100}%)` }}
            >
                {displayBanners.map((banner, index) => (
                    <div key={banner.id} className="w-full flex-shrink-0 relative">
                        <div className="relative w-full aspect-[4/3] md:aspect-[16/9]">
                            <Image 
                                src={banner.mobileImage || banner.image} 
                                alt={banner.title} 
                                fill 
                                className="object-cover" 
                                priority={index === 0}
                                sizes="100vw"
                            />
                            {/* Text Overlay at Bottom - Lifestyle Style */}
                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-4 md:p-6">
                                <h2 className="text-white text-xl md:text-2xl font-bold">{banner.title}</h2>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Pagination Dots - Lifestyle Style */}
            {displayBanners.length > 1 && (
                <div className="flex justify-center gap-2 py-4 bg-white">
                    {displayBanners.map((_, index) => (
                        <button
                            key={index}
                            onClick={() => goToSlide(index)}
                            className={`h-2 rounded-full transition-all duration-300 ${
                                current === index ? "bg-orange-500 w-6" : "bg-gray-300 w-2 hover:bg-gray-400"
                            }`}
                            aria-label={`Go to slide ${index + 1}`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
