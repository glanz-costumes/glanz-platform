"use client";

import { createBrowserClient } from "@glanz/supabase-client";
import { useState, useEffect, useRef } from "react";
import { getTopReviews } from "@/services/home";
import { ReviewCard } from "@/components/home/review-card";

export function ReviewsSection() {
    const [reviews, setReviews] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [current, setCurrent] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        async function fetchReviews() {
            try {
                const supabase = createBrowserClient();
                const data = await getTopReviews(supabase, 6);
                setReviews(data);
            } catch (error) {
                console.error("Error fetching reviews:", error);
            } finally {
                setLoading(false);
            }
        }
        fetchReviews();
    }, []);

    // Autoplay logic
    useEffect(() => {
        if (loading || reviews.length <= 1 || isPaused) return;

        const interval = setInterval(() => {
            const scrollContainer = scrollRef.current;
            if (!scrollContainer || reviews.length <= 1) return;
            
            const nextIndex = (current + 1) % reviews.length;
            const targetElement = scrollContainer.children[nextIndex] as HTMLElement;
            
            if (targetElement) {
                // Use scrollTo on the container instead of scrollIntoView on the element
                // to prevent the entire page from scrolling.
                const containerWidth = scrollContainer.offsetWidth;
                const elementWidth = targetElement.offsetWidth;
                const elementOffset = targetElement.offsetLeft;
                
                // Center the element in the container
                const scrollToX = elementOffset - (containerWidth - elementWidth) / 2;
                
                scrollContainer.scrollTo({
                    left: scrollToX,
                    behavior: "smooth"
                });
                setCurrent(nextIndex);
            }
        }, 5000); // 5 second gap

        return () => clearInterval(interval);
    }, [loading, reviews.length, isPaused, current]);

    // Track scroll position for manual swipes
    useEffect(() => {
        const scrollContainer = scrollRef.current;
        if (!scrollContainer) return;

        const handleScroll = () => {
            const scrollLeft = scrollContainer.scrollLeft;
            const containerWidth = scrollContainer.offsetWidth;
            
            // Find the index of the child closest to the center
            const children = Array.from(scrollContainer.children) as HTMLElement[];
            let closestIndex = 0;
            let minDistance = Infinity;
            
            children.forEach((child, index) => {
                const childCenter = child.offsetLeft + child.offsetWidth / 2;
                const containerCenter = scrollLeft + containerWidth / 2;
                const distance = Math.abs(childCenter - containerCenter);
                
                if (distance < minDistance) {
                    minDistance = distance;
                    closestIndex = index;
                }
            });

            if (closestIndex !== current) {
                setCurrent(closestIndex);
            }
        };

        scrollContainer.addEventListener("scroll", handleScroll, { passive: true });
        return () => scrollContainer.removeEventListener("scroll", handleScroll);
    }, [current]);

    if (loading) return <ReviewsSkeleton />;
    if (reviews.length === 0) return null;

    return (
        <section className="py-6 sm:py-8 bg-gray-50/50">
            <div className="container mx-auto px-4">
                <div className="flex flex-col items-center text-center gap-2 mb-6 sm:mb-10">
                    <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 tracking-tight font-playfair-custom">
                        What Our Customers Say
                    </h2>
                    <p className="text-gray-500 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] mt-2">
                        Real experiences from our community
                    </p>
                </div>
                
                {/* Desktop Grid Layout */}
                <div className="hidden md:grid grid-cols-2 lg:grid-cols-3 gap-6">
                    {reviews.map((review: any) => (
                        <ReviewCard key={review.id} review={review} />
                    ))}
                </div>

                {/* Mobile Carousel Layout */}
                <div 
                    className="md:hidden"
                    onTouchStart={() => setIsPaused(true)}
                    onTouchEnd={() => setIsPaused(false)}
                >
                    <div 
                        ref={scrollRef}
                        className="flex overflow-x-auto gap-4 snap-x snap-mandatory no-scrollbar pb-6"
                    >
                        {reviews.map((review: any) => (
                            <div key={review.id} className="min-w-[85%] w-[85%] snap-center">
                                <ReviewCard review={review} />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    );
}

export function ReviewsSkeleton() {
    return (
        <section className="py-6 sm:py-8 bg-gray-50/50">
            <div className="container mx-auto px-4">
                <div className="flex flex-col items-center text-center gap-2 mb-6 sm:mb-10">
                    <div className="h-10 sm:h-16 w-64 sm:w-96 bg-gray-200 shimmer-premium rounded-xl" />
                    <div className="h-4 w-48 bg-gray-100 shimmer-premium rounded-lg mt-3" />
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3].map((i) => (
                        <div key={i} className="h-48 bg-white rounded-2xl shimmer-premium border border-gray-100 shadow-sm" />
                    ))}
                </div>
            </div>
        </section>
    );
}
