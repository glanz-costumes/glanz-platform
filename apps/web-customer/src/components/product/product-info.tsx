"use client";

import { formatPrice } from "@/lib/formatters";

interface ProductInfoProps {
    name: string;
    price: number;
    originalPrice?: number;
    rating: number;
    reviewCount: number;
}

export function ProductInfo({ name, price, originalPrice, rating, reviewCount }: ProductInfoProps) {
    const discount = originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

    return (
        <div className="space-y-3 sm:space-y-4">
            {/* Reviews */}
            {reviewCount > 0 && (
                <div className="flex items-center gap-2">
                    <div className="flex text-yellow-400 text-sm">
                        {[...Array(5)].map((_, i) => (
                            <svg
                                key={i}
                                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${i < Math.floor(rating) ? "fill-current" : "text-gray-200 fill-current"}`}
                                viewBox="0 0 20 20"
                            >
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                        ))}
                    </div>
                    <span className="text-xs sm:text-sm text-gray-500 font-medium">
                        {rating} ({reviewCount} reviews)
                    </span>
                </div>
            )}

            {/* Title */}
            <h1 className="text-lg sm:text-2xl md:text-4xl font-semibold sm:font-bold text-gray-900 leading-tight">
                {name}
            </h1>

            {/* Price */}
            <div className="flex items-end gap-2 sm:gap-3">
                <span className="text-xl sm:text-3xl font-semibold sm:font-bold text-gray-900">₹{formatPrice(price)}</span>
                {originalPrice && (
                    <>
                        <span className="text-sm sm:text-lg text-gray-400 line-through mb-0.5 sm:mb-1">
                            ₹{formatPrice(originalPrice)}
                        </span>
                        <span className="text-xs sm:text-sm font-semibold sm:font-bold text-green-600 bg-green-50 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md mb-0.5 sm:mb-1">
                            {discount}% OFF
                        </span>
                    </>
                )}
            </div>
        </div>
    );
}
