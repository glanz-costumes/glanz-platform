"use client";

interface Review {
    id: string;
    author: string;
    rating: number;
    date: string;
    comment: string;
    avatar?: string;
}

const MOCK_REVIEWS: Review[] = [
    {
        id: "1",
        author: "Sarah J.",
        rating: 5,
        date: "2 Oct 2023",
        comment: "Absolutely love the quality! The fabric is so soft and the fit is perfect. Will definitely buy again.",
    },
    {
        id: "2",
        author: "Rahul M.",
        rating: 4,
        date: "28 Sep 2023",
        comment: "Great product for the price. Delivery was a bit slow but worth the wait.",
    },
    {
        id: "3",
        author: "Lakshmi P.",
        rating: 5,
        date: "15 Sep 2023",
        comment: "Beautiful design and color. Looks exactly like the picture.",
    },
];

interface ReviewsSectionProps {
    reviews?: Review[];
}

export function ReviewsSection({ reviews = MOCK_REVIEWS }: ReviewsSectionProps) {
    // Calculate average rating
    const averageRating = reviews.length > 0 
        ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length 
        : 0;
    
    // Count reviews by rating
    const ratingCounts = [5, 4, 3, 2, 1].map(star => 
        reviews.filter(r => r.rating === star).length
    );
    const maxCount = Math.max(...ratingCounts, 1);

    return (
        <div className="space-y-8">
            <h2 className="text-2xl font-bold text-gray-900">Ratings & Reviews</h2>

            {/* Summary */}
            <div className="flex items-center gap-8 bg-gray-50 p-6 rounded-2xl">
                <div className="text-center">
                    <div className="text-5xl font-bold text-gray-900">{averageRating.toFixed(1)}</div>
                    <div className="flex text-yellow-400 justify-center my-2">
                        {[...Array(5)].map((_, i) => (
                            <svg key={i} className="w-5 h-5 fill-current" viewBox="0 0 20 20">
                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                            </svg>
                        ))}
                    </div>
                    <div className="text-sm text-gray-500">{reviews.length} Review{reviews.length !== 1 ? 's' : ''}</div>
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
                {reviews.map((review) => (
                    <div key={review.id} className="border-b border-gray-100 pb-6 last:border-0">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-[var(--primary)]/10 text-[var(--primary)] flex items-center justify-center font-bold">
                                    {review.author.charAt(0)}
                                </div>
                                <div>
                                    <div className="font-semibold text-gray-900">{review.author}</div>
                                    <div className="flex text-yellow-400 text-xs">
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
                            <div className="text-xs text-gray-400">{review.date}</div>
                        </div>
                        <p className="text-gray-600 text-sm leading-relaxed pl-13 ml-12">{review.comment}</p>
                    </div>
                ))}
            </div>

            <button className="w-full py-3 bg-white border border-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-colors">
                View All Reviews
            </button>
        </div>
    );
}
