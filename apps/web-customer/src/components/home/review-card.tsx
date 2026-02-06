import { Star, Quote } from "lucide-react";
import { format } from "date-fns";

interface ReviewCardProps {
    review: {
        id: string;
        rating: number;
        comment: string;
        created_at: string;
        users?: {
            full_name: string;
            avatar_url?: string;
        };
        products?: {
            name: string;
            slug: string;
        };
    };
}

export function ReviewCard({ review }: ReviewCardProps) {
    return (
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow flex flex-col h-full">
            <div className="flex items-center gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                    <Star
                        key={i}
                        size={14}
                        className={i < review.rating ? "text-yellow-400 fill-yellow-400" : "text-gray-200"}
                    />
                ))}
            </div>
            
            <div className="relative mb-6 flex-1">
                <Quote className="absolute -top-2 -left-2 w-8 h-8 text-primary/5 -z-10" />
                <p className="text-gray-600 text-sm italic line-clamp-4 leading-relaxed">
                    "{review.comment}"
                </p>
            </div>

            <div className="flex items-center gap-3 pt-4 border-t border-gray-50">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm overflow-hidden">
                    {review.users?.avatar_url ? (
                        <img src={review.users.avatar_url} alt={review.users.full_name} className="w-full h-full object-cover" />
                    ) : (
                        review.users?.full_name?.charAt(0) || "U"
                    )}
                </div>
                <div>
                    <h4 className="text-sm font-bold text-gray-900 line-clamp-1">
                        {review.users?.full_name || "Verified Customer"}
                    </h4>
                    {review.products && (
                        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">
                            Purchased: {review.products.name}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
