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
        <div className="space-y-3">
            {/* Reviews Summary */}
            <div className="flex items-center gap-2">
                <div className="flex text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                        <Star
                            key={i}
                            className={`w-4 h-4 ${i < Math.floor(rating) ? "fill-current" : "text-gray-200 fill-current"}`}
                        />
                    ))}
                </div>
                {reviewCount > 0 ? (
                    <span className="text-sm text-gray-600 font-semibold">
                        {rating.toFixed(1)} • {reviewCount} {reviewCount === 1 ? "Review" : "Reviews"}
                    </span>
                ) : (
                    <span className="text-sm text-gray-400 font-medium">No reviews yet</span>
                )}
            </div>

            {/* Title */}
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black font-playfair-custom text-gray-900 leading-[1.1] tracking-tight">
                {name}
            </h1>

            {/* Short Description */}
            {shortDescription && (
                <p className="text-base text-gray-600 leading-relaxed pt-1">
                    {shortDescription}
                </p>
            )}

            {/* Price section */}
            <div className="flex flex-wrap items-baseline gap-4 pt-2">
                <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold text-gray-500">₹</span>
                    <span className="text-4xl sm:text-5xl font-black text-gray-900 tracking-tight">
                        {formatPrice(price)}
                    </span>
                </div>
                
                {originalPrice && (
                    <div className="flex items-center gap-2.5 bg-green-50 px-3 py-1.5 rounded-lg border border-green-100">
                        <span className="text-sm text-gray-500 line-through decoration-red-400/60">
                            ₹{formatPrice(originalPrice)}
                        </span>
                        <span className="text-xs font-black text-green-600 uppercase tracking-wide">
                            {discount}% OFF
                        </span>
                    </div>
                )}
            </div>
        </div>
    );
}
