"use client";

import { useRef, useState, useEffect, useCallback } from "react";

interface UseScrollCarouselOptions {
    /** Dependencies that should trigger a re-check of scroll state */
    deps?: unknown[];
}

/**
 * Reusable hook for horizontal scroll carousels.
 * Encapsulates scroll state, arrow visibility, and debounced scroll listeners.
 */
export function useScrollCarousel({ deps = [] }: UseScrollCarouselOptions = {}) {
    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const rafRef = useRef<number | null>(null);

    const checkScroll = useCallback(() => {
        const container = scrollContainerRef.current;
        if (!container) return;

        setCanScrollLeft(container.scrollLeft > 0);
        setCanScrollRight(
            Math.ceil(container.scrollLeft + container.clientWidth) < container.scrollWidth
        );
    }, []);

    // Debounced scroll handler using requestAnimationFrame
    const handleScroll = useCallback(() => {
        if (rafRef.current) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(checkScroll);
    }, [checkScroll]);

    useEffect(() => {
        const container = scrollContainerRef.current;
        if (!container) return;

        checkScroll();
        container.addEventListener("scroll", handleScroll, { passive: true });
        window.addEventListener("resize", handleScroll);

        // Initial check with slight delay to ensure rendering is complete
        const timer = setTimeout(checkScroll, 100);

        return () => {
            container.removeEventListener("scroll", handleScroll);
            window.removeEventListener("resize", handleScroll);
            clearTimeout(timer);
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps);

    const scroll = useCallback((direction: "left" | "right") => {
        const container = scrollContainerRef.current;
        if (!container) return;

        const scrollAmount = 300;
        const targetScroll =
            direction === "left"
                ? container.scrollLeft - scrollAmount
                : container.scrollLeft + scrollAmount;

        container.scrollTo({ left: targetScroll, behavior: "smooth" });
    }, []);

    return {
        scrollContainerRef,
        canScrollLeft,
        canScrollRight,
        scroll,
        checkScroll,
    };
}
