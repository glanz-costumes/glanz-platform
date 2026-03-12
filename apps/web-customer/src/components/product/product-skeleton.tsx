"use client";

import React from "react";

export function ProductSkeleton() {
    return (
        <div className="group relative rounded-2xl bg-white shadow-sm overflow-hidden border border-gray-100">
            {/* Image Skeleton with Aspect Ratio Wrapper */}
            <div className="aspect-[4/5] w-full bg-gray-100 relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full animate-[shimmer_1.5s_infinite]" />
            </div>

            {/* Content Skeleton */}
            <div className="p-4 flex flex-col gap-3">
                <div className="space-y-2">
                    {/* Category Skeleton */}
                    <div className="h-3 bg-gray-100 rounded-full w-1/3" />
                    {/* Title Skeleton */}
                    <div className="h-4 bg-gray-100 rounded-full w-full" />
                    <div className="h-4 bg-gray-100 rounded-full w-2/3" />
                </div>
                
                {/* Price and Rating Skeleton */}
                <div className="flex items-center justify-between mt-2 pt-3 border-t border-gray-50">
                    <div className="h-5 bg-gray-100 rounded-full w-1/4" />
                    <div className="flex gap-1">
                        {[...Array(3)].map((_, i) => (
                            <div key={i} className="w-3 h-3 bg-gray-100 rounded-full" />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2 sm:gap-4 md:gap-6">
            {[...Array(count)].map((_, i) => (
                <ProductSkeleton key={i} />
            ))}
        </div>
    );
}
