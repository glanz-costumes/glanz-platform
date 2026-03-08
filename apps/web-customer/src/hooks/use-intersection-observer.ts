"use client";

import { useEffect, useRef, useState } from "react";

export function useIntersectionObserver(options = {}) {
    const [isIntersecting, setIsIntersecting] = useState(false);
    const targetRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const currentTarget = targetRef.current;
        if (!currentTarget) return;

        const observer = new IntersectionObserver(([entry]) => {
            setIsIntersecting(entry.isIntersecting);
        }, options);

        observer.observe(currentTarget);

        return () => {
            observer.unobserve(currentTarget);
        };
    }, [options]);

    return { targetRef, isIntersecting };
}
