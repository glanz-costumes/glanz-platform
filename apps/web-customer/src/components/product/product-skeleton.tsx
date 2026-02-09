"use client";

import React from "react";

export function ProductSkeleton() {
    return (
        <div className="group relative rounded-2xl bg-white shadow-md overflow-hidden animate-pulse">
            {/* Image Skeleton */}
            <div className="aspect-4/5 w-full bg-gray-200" />

            {/* Content Skeleton */}
            <div className="p-3 flex flex-col gap-2">
                {/* Category Skeleton */}
                <div className="h-3 bg-gray-200 rounded w-1/4" />
                
                {/* Title Skeleton */}
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                
                {/* Price Skeleton */}
                <div className="flex items-center gap-2 mt-1">
                    <div className="h-5 bg-gray-200 rounded w-1/3" />
                    <div className="h-3 bg-gray-200 rounded w-1/4" />
                </div>
                
                {/* Rating/Stock Skeleton */}
                <div className="flex items-center justify-between mt-1">
                    <div className="h-4 bg-gray-200 rounded w-1/4" />
                    <div className="h-3 bg-gray-200 rounded w-1/4" />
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
