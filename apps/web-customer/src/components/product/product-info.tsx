import { formatPrice } from "@/lib/formatters";
import { Star } from "lucide-react";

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
        <div className="space-y-1.5 sm:space-y-2.5">
            {/* Reviews Summary */}
            <div className="flex items-center gap-2">
                <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                        <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${i < Math.floor(rating) ? "fill-current" : "text-gray-200 fill-current"}`}
                        />
                    ))}
                </div>
                {reviewCount > 0 ? (
                    <span className="text-xs text-gray-500 font-semibold tracking-wide">
                        {rating} • {reviewCount} Reviews
                    </span>
                ) : (
                    <span className="text-xs text-gray-400 font-medium">No reviews yet</span>
                )}
            </div>

            {/* Title */}
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-gray-900 leading-tight tracking-tight">
                {name}
            </h1>

            {/* Price section */}
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
                <div className="flex items-baseline gap-1">
                    <span className="text-lg sm:text-xl font-bold text-gray-500 mb-0.5">₹</span>
                    <span className="text-2xl sm:text-3xl font-black text-gray-900 tracking-tight">
                        {formatPrice(price)}
                    </span>
                </div>
                
                {originalPrice && (
                    <div className="flex items-center gap-2 bg-neutral-50 px-2.5 py-1 rounded-full border border-neutral-100">
                        <span className="text-xs sm:text-sm text-gray-400 line-through decoration-red-400/50">
                            ₹{formatPrice(originalPrice)}
                        </span>
                        <div className="h-3 w-[1px] bg-neutral-200" />
                        <span className="text-[10px] sm:text-xs font-black text-green-600">
                            {discount}% OFF
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}
