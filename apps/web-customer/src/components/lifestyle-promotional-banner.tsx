"use client";

import Link from "next/link";

interface LifestylePromotionalBannerProps {
    text: string;
    href?: string;
}

export function LifestylePromotionalBanner({ text, href = "#" }: LifestylePromotionalBannerProps) {
    return (
        <Link
            href={href}
            className="block bg-orange-500 text-white px-4 py-3 flex items-center justify-between group"
        >
            <span className="text-sm font-semibold">{text}</span>
            <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
        </Link>
    );
}
