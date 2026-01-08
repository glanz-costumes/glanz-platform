"use client";

import { useRouter } from "next/navigation";

export function MobileSearchBar() {
    const router = useRouter();

    const handleFocus = () => {
        router.push("/search");
    };

    return (
        <div className="relative bg-white px-3 py-2.5 border-b border-gray-100">
            <div className="relative">
                <input
                    type="text"
                    onFocus={handleFocus}
                    placeholder="Search for products..."
                    readOnly
                    className="w-full pl-10 pr-10 py-2.5 bg-gray-100 border-0 rounded-md text-sm outline-none focus:bg-white focus:ring-1 focus:ring-gray-300 transition-all placeholder:text-gray-500 cursor-pointer"
                />
                <svg
                    className="w-4.5 h-4.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                    />
                </svg>
            </div>
        </div>
    );
}
