"use client";

import { useRouter } from "next/navigation";

/**
 * Mobile Search Input - Fake input below header
 * Purpose: Fast discovery and intent capture
 */
export function MobileSearchInput() {
    const router = useRouter();

    const handleClick = () => {
        router.push("/search");
    };

    return (
        <div className="lg:hidden px-4 py-3 bg-white border-b border-gray-100">
            <div
                onClick={handleClick}
                className="relative flex items-center h-[44px] bg-gray-50 rounded-full px-4 cursor-pointer active:bg-gray-100 transition-colors"
            >
                <svg
                    className="w-4.5 h-4.5 text-gray-500 mr-3 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                </svg>
                <span className="text-sm text-gray-500 flex-1 truncate">Search for costumes, dresses...</span>
                {/* Optional: Voice icon */}
                <svg
                    className="w-4.5 h-4.5 text-gray-400 ml-2 flex-shrink-0"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
                    />
                </svg>
            </div>
        </div>
    );
}
