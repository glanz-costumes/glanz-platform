"use client";

import Image from "next/image";
import { useState, useRef, useEffect } from "react";

interface ProductGalleryProps {
    images: string[];
}

export function ProductGallery({ images }: ProductGalleryProps) {
    const [activeIndex, setActiveIndex] = useState(0);
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const isScrollingRef = useRef(false);
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Sync Active Index -> Scroll Position (e.g. when clicking thumbnails)
    useEffect(() => {
        const container = scrollContainerRef.current;
        if (container && !isScrollingRef.current) {
            const width = container.clientWidth;
            container.scrollTo({
                left: activeIndex * width,
                behavior: "smooth",
            });
        }
    }, [activeIndex]);

    // Handle Mobile Scroll -> Update Active Index
    const handleScroll = () => {
        const container = scrollContainerRef.current;
        if (!container) return;

        isScrollingRef.current = true;

        const scrollLeft = container.scrollLeft;
        const width = container.clientWidth;

        // Calculate new index based on scroll position
        const newIndex = Math.round(scrollLeft / width);

        if (newIndex !== activeIndex) {
            setActiveIndex(newIndex);
        }

        // Reset scrolling flag after a delay
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => {
            isScrollingRef.current = false;
        }, 150);
    };

    return (
        <div className="flex flex-col-reverse md:flex-row gap-4 h-full">
            {/* Thumbnails (Desktop) */}
            <div className="hidden md:flex flex-col gap-3 w-20 overflow-y-auto scrollbar-hide h-[calc(100vh-200px)] max-h-[600px]">
                {images.map((img, idx) => (
                    <button
                        key={idx}
                        onClick={() => setActiveIndex(idx)}
                        className={`relative w-20 h-24 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                            activeIndex === idx
                                ? "border-[var(--primary)] ring-2 ring-[var(--primary)]/20"
                                : "border-transparent hover:border-gray-200"
                        }`}
                    >
                        <Image src={img} alt={`Product view ${idx + 1}`} fill className="object-cover" sizes="80px" />
                    </button>
                ))}
            </div>

            {/* Main Display Area */}
            {/* Changed mobile aspect ratio to aspect-square to minimize height as requested */}
            <div className="relative flex-1 aspect-square md:aspect-auto md:h-[calc(100vh-200px)] md:max-h-[600px] bg-gray-50 rounded-2xl overflow-hidden group">
                {/* Desktop: Static Image with fade */}
                <div className="hidden md:block w-full h-full relative">
                    <Image
                        src={images[activeIndex]}
                        alt="Product Main View"
                        fill
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                        priority
                        sizes="(max-width: 768px) 100vw, 50vw"
                    />
                </div>

                {/* Mobile: Swipeable Carousel */}
                <div
                    ref={scrollContainerRef}
                    onScroll={handleScroll}
                    className="md:hidden flex overflow-x-auto snap-x snap-mandatory scrollbar-hide w-full h-full"
                >
                    {images.map((img, idx) => (
                        <div key={idx} className="w-full h-full flex-shrink-0 snap-center relative">
                            <Image
                                src={img}
                                alt={`Product view ${idx + 1}`}
                                fill
                                className="object-cover"
                                sizes="100vw"
                                priority={idx === 0}
                            />
                        </div>
                    ))}
                </div>

                {/* Mobile Indicators */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex md:hidden gap-2 z-10 p-2 bg-black/10 backdrop-blur-[2px] rounded-full">
                    {images.map((_, idx) => (
                        <div
                            key={idx}
                            className={`h-1.5 rounded-full transition-all duration-300 ${
                                activeIndex === idx ? "bg-white w-6 shadow-sm" : "bg-white/50 w-1.5"
                            }`}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
