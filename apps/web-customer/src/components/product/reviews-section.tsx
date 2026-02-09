"use client";

import { useState } from "react";
import { format } from "date-fns";
import { ReviewForm } from "./review-form";
import { Star } from "lucide-react";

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
    productId: string;
}

export function ReviewsSection({ reviews, productId }: ReviewsSectionProps) {
    const [showAll, setShowAll] = useState(false);
    const [showReviewForm, setShowReviewForm] = useState(false);

    // Calculate average rating
    const averageRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

    // Count reviews by rating
    const ratingCounts = [5, 4, 3, 2, 1].map((star) => reviews.filter((r) => r.rating === star).length);
    const maxCount = Math.max(...ratingCounts, 1);

    const displayedReviews = showAll ? reviews : reviews.slice(0, 3);

    return (
        <div className="space-y-8 sm:space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <h2 className="text-xl md:text-2xl font-bold text-gray-900">Ratings & Reviews</h2>
                {!showReviewForm && (
                    <button
                        onClick={() => setShowReviewForm(true)}
                        className="inline-flex items-center justify-center px-6 py-2.5 bg-primary text-white font-bold rounded-xl shadow-md hover:shadow-lg transition-all active:scale-95 text-sm"
                    >
                        Write a Review
                    </button>
                )}
            </div>

            {showReviewForm && (
                <div className="animate-in fade-in slide-in-from-top-4 duration-300">
                    <ReviewForm
                        productId={productId}
                        onCancel={() => setShowReviewForm(false)}
                        onSuccess={() => {
                            setShowReviewForm(false);
                            // Optionally refresh reviews here if using SWR/Query
                        }}
                    />
                </div>
            )}

            {/* Summary Card */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 p-6 sm:p-8 rounded-3xl bg-neutral-50/50 border border-neutral-100">
                <div className="flex flex-col items-center justify-center text-center space-y-2 border-b md:border-b-0 md:border-r border-neutral-100 pb-6 md:pb-0">
                    <div className="text-5xl sm:text-6xl font-black text-gray-900 leading-none">
                        {averageRating.toFixed(1)}
                    </div>
                    <div className="flex text-yellow-400 gap-0.5">
                        {[...Array(5)].map((_, i) => (
                            <Star
                                key={i}
                                className={`w-5 h-5 ${
                                    i < Math.round(averageRating) ? "fill-current" : "text-gray-200 fill-current"
                                }`}
                            />
                        ))}
                    </div>
                    <div className="text-sm font-medium text-gray-500">
                        {reviews.length} Verified Review{reviews.length !== 1 ? "s" : ""}
                    </div>
                </div>

                {/* Bars - Visual */}
                <div className="col-span-1 md:col-span-2 space-y-3 py-2">
                    {[5, 4, 3, 2, 1].map((star, idx) => {
                        const count = ratingCounts[idx];
                        const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                        return (
                            <div key={star} className="flex items-center gap-4">
                                <div className="text-xs font-bold text-gray-600 w-6">{star} ★</div>
                                <div className="flex-1 h-2.5 bg-gray-200/50 rounded-full overflow-hidden">
                                    <div
                                        className="h-full bg-yellow-400 rounded-full transition-all duration-500"
                                        style={{ width: `${percentage}%` }}
                                    />
                                </div>
                                <div className="text-xs font-medium text-gray-400 w-8 text-right">
                                    {count}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* List */}
            <div className="divide-y divide-gray-100">
                {reviews.length > 0 ? (
                    displayedReviews.map((review) => (
                        <ReviewItem key={review.id} review={review} />
                    ))
                ) : (
                    <div className="py-10 text-center text-gray-500 font-medium bg-neutral-50/30 rounded-2xl border-2 border-dashed border-neutral-100">
                        No reviews yet. Be the first to share your experience!
                    </div>
                )}
            </div>

            {reviews.length > 3 && (
                <button
                    onClick={() => setShowAll(!showAll)}
                    className="w-full py-4 border-2 border-neutral-100 text-gray-600 text-sm sm:text-base font-bold rounded-2xl hover:bg-neutral-50 hover:border-neutral-200 transition-all active:scale-[0.99]"
                >
                    {showAll ? "Show Less" : `View All ${reviews.length} Reviews`}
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
        <div className="py-8 first:pt-0">
            <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-(--primary)/5 text-(--primary) flex items-center justify-center font-bold text-lg uppercase shadow-sm">
                        {authorName.charAt(0)}
                    </div>
                    <div>
                        <div className="font-bold text-gray-900">{authorName}</div>
                        <div className="flex text-yellow-400 gap-0.5 mt-0.5">
                            {[...Array(5)].map((_, i) => (
                                <Star
                                    key={i}
                                    className={`w-3.5 h-3.5 ${i < review.rating ? "fill-current" : "text-gray-200 fill-current"}`}
                                />
                            ))}
                        </div>
                    </div>
                </div>
                <div className="text-xs font-medium text-gray-400 bg-neutral-50 px-3 py-1.5 rounded-full border border-neutral-100">
                    {format(new Date(review.created_at), "d MMM yyyy")}
                </div>
            </div>
            <div className="sm:pl-15">
                {review.title && <h4 className="font-bold text-gray-900 mb-2">{review.title}</h4>}
                <div className="relative">
                    <p
                        className={`text-gray-600 leading-relaxed text-sm sm:text-base ${
                            !isExpanded && shouldTruncate ? "line-clamp-3" : ""
                        }`}
                    >
                        {review.comment}
                    </p>
                    {shouldTruncate && (
                        <button
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="text-sm text-primary hover:underline cursor-pointer font-bold mt-2 transition-colors focus:outline-none"
                        >
                            {isExpanded ? "Show Less" : "Read More"}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
