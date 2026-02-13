import { formatPrice } from "@/lib/formatters";
import { Star } from "lucide-react";

interface ProductInfoProps {
    name: string;
    shortDescription?: string | null;
    price: number;
    originalPrice?: number;
    rating: number;
    reviewCount: number;
}

export function ProductInfo({ name, shortDescription, price, originalPrice, rating, reviewCount }: ProductInfoProps) {
    const discount = originalPrice ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

    return (
        <div className="space-y-2 md:space-y-3">
            {/* Reviews Summary */}
            <div className="flex items-center gap-1.5 md:gap-2">
                <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                        <Star
                            key={i}
                            className={`w-3.5 h-3.5 md:w-4 md:h-4 ${i < Math.floor(rating) ? "fill-current" : "text-gray-200 fill-current"}`}
                        />
                    ))}
                </div>
                {reviewCount > 0 ? (
                    <span className="text-xs md:text-sm text-gray-600 font-semibold">
                        {rating.toFixed(1)} • {reviewCount} {reviewCount === 1 ? "Rating" : "Ratings"}
                    </span>
                ) : (
                    <span className="text-xs md:text-sm text-gray-400 font-medium">No ratings yet</span>
                )}
            </div>

            {/* Title */}
            <h1 className="text-lg md:text-xl lg:text-2xl font-bold text-gray-900 leading-tight tracking-tight">
                {name}
            </h1>

            {/* Short Description */}
            {shortDescription && (
                <p className="text-sm md:text-base text-gray-600 leading-relaxed pt-0.5">
                    {shortDescription}
                </p>
            )}

            {/* Price section */}
            <div className="flex flex-wrap items-baseline gap-2 md:gap-3 pt-1">
                <div className="flex items-baseline gap-0.5">
                    <span className="text-base md:text-lg font-semibold text-gray-700">₹</span>
                    <span className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight">
                        {formatPrice(price)}
                    </span>
                </div>
                
                {originalPrice && (
                    <div className="flex items-center gap-2 bg-green-50 px-2.5 py-1 rounded-md border border-green-100">
                        <span className="text-xs md:text-sm text-gray-500 line-through decoration-red-400/60">
                            ₹{formatPrice(originalPrice)}
                        </span>
                        <span className="text-[10px] md:text-xs font-bold text-green-600 uppercase tracking-wide">
                            ({discount}% OFF)
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}
