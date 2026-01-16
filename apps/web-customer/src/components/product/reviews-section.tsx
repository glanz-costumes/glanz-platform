"use client";

import { useState } from "react";
import { format } from "date-fns";

interface Review {
    id: string;
    rating: number;
    title?: string;
    comment?: string;
    created_at: string;
    user?: {
        full_name?: string;
    };
}

interface ReviewsSectionProps {
    reviews: Review[];
}

export function ReviewsSection({ reviews }: ReviewsSectionProps) {
    const [showAll, setShowAll] = useState(false);

    // Calculate average rating
    const averageRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

    // Count reviews by rating
    const ratingCounts = [5, 4, 3, 2, 1].map((star) => reviews.filter((r) => r.rating === star).length);
    const maxCount = Math.max(...ratingCounts, 1);

    const displayedReviews = showAll ? reviews : reviews.slice(0, 3);

    return (
        <div className="space-y-6 sm:space-y-8">
            <h2 className="text-xl md:text-2xl font-bold text-gray-900">Ratings & Reviews</h2>

            {/* Summary */}
            <div className="flex items-center gap-4 sm:gap-8 bg-gray-50 p-4 sm:p-6 rounded-2xl">
                <div className="text-center w-full sm:w-auto">
                    <div className="text-4xl sm:text-5xl font-bold text-gray-900">{averageRating.toFixed(1)}</div>
                    <div className="flex text-yellow-400 justify-center my-1 sm:my-2">
                        {[...Array(5)].map((_, i) => (
                            <svg key={i} className="w-5 h-5 fill-current" viewBox="0 0 20 20">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                        ))}
                    </div>
                    <div className="text-sm text-gray-500">
                        {reviews.length} Review{reviews.length !== 1 ? "s" : ""}
                    </div>
                </div>

                {/* Bars - Visual */}
                <div className="flex-1 space-y-2 hidden sm:block">
                    {[5, 4, 3, 2, 1].map((star, idx) => {
                        const count = ratingCounts[idx];
                        const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
                        return (
                            <div key={star} className="flex items-center gap-3">
                                <div className="text-xs text-gray-500 w-3">{star}★</div>
                                <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-yellow-400 rounded-full"
                                        style={{ width: `${percentage}%` }}
                                    />
                                </div>
                                <div className="text-xs text-gray-500 w-8 text-right">{count}</div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* List */}
            <div className="space-y-6">
                {displayedReviews.map((review) => (
                    <ReviewItem key={review.id} review={review} />
                ))}
            </div>

            {reviews.length > 3 && (
                <button
                    onClick={() => setShowAll(!showAll)}
                    className="w-full py-3 bg-white border border-gray-200 text-gray-700 text-sm sm:text-base font-semibold rounded-xl hover:bg-gray-50 transition-colors"
                >
                    {showAll ? "Show Less" : "View All Reviews"}
                </button>
            )}
        </div>
    );
}

function ReviewItem({ review }: { review: Review }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const authorName = review.user?.full_name || "Customer";

    // Heuristic: show button if text is long enough to likely wrap 2 lines
    const shouldTruncate = (review.comment?.length || 0) > 130;

    return (
        <div className="border-b border-gray-100 pb-6 last:border-0">
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-(--primary)/10 text-(--primary) flex items-center justify-center font-bold uppercase">
                        {authorName.charAt(0)}
                    </div>
                    <div>
                        <div className="font-semibold text-gray-900">{authorName}</div>
                        <div className="flex text-yellow-400 text-xs text-left">
                            {[...Array(5)].map((_, i) => (
                                <svg
                                    key={i}
                                    className={`w-3 h-3 ${i < review.rating ? "fill-current" : "text-gray-200 fill-current"}`}
                                    viewBox="0 0 20 20"
                                >
                                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                </svg>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="text-xs text-gray-400">{format(new Date(review.created_at), "d MMM yyyy")}</div>
            </div>
            <div className="mt-3 sm:mt-0 sm:pl-13 sm:ml-12">
                {review.title && <h4 className="font-medium text-gray-900 mb-1 text-sm sm:text-base">{review.title}</h4>}
                <div className="relative">
                    <p
                        className={`text-gray-600 leading-relaxed text-xs sm:text-sm ${
                            !isExpanded && shouldTruncate ? "line-clamp-2" : ""
                        }`}
                    >
                        {review.comment}
                    </p>
                    {shouldTruncate && (
                        <button
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="text-xs sm:text-sm text-primary hover:text-secondary cursor-pointer font-medium mt-1 transition-colors focus:outline-none"
                        >
                            {isExpanded ? "View Less" : "View More"}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
