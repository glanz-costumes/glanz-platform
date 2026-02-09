"use client";

import { useState } from "react";
import { Star, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { submitReview } from "@/app/actions/review";

export interface Review {
    product_id: string;
    rating: number;
    title: string;
    comment: string;
    is_approved: boolean;
}

interface ReviewFormProps {
    orderId: string;
    productId: string;
    initialData?: Review | null;
}

export function ReviewForm({ orderId, productId, initialData }: ReviewFormProps) {
    const [rating, setRating] = useState(initialData?.rating || 0);
    const [hoverRating, setHoverRating] = useState(0);
    const [title, setTitle] = useState(initialData?.title || "");
    const [comment, setComment] = useState(initialData?.comment || "");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (rating === 0) {
            toast.error("Please select a rating");
            return;
        }

        setIsSubmitting(true);
        try {
            const formData = new FormData();
            formData.append("orderId", orderId);
            formData.append("productId", productId);
            formData.append("rating", rating.toString());
            formData.append("title", title);
            formData.append("comment", comment);

            const result = await submitReview(formData);

            if (result.error) {
                toast.error(result.error);
            } else {
                toast.success(initialData ? "Review updated!" : "Review submitted!");
            }
        } catch (error) {
            console.error("Error submitting review:", error);
            toast.error("Failed to submit review");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-3">
            {/* Stars */}
            <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                    <button
                        key={star}
                        type="button"
                        className="p-1 focus:outline-none transition-transform hover:scale-110"
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(star)}
                    >
                        <Star
                            className={`w-6 h-6 ${
                                star <= (hoverRating || rating)
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "fill-gray-100 text-gray-300"
                            } transition-colors duration-200`}
                        />
                    </button>
                ))}
                <span className="ml-2 text-xs font-medium text-gray-500 min-w-[60px]">
                    {rating === 1 && "Poor"}
                    {rating === 2 && "Fair"}
                    {rating === 3 && "Good"}
                    {rating === 4 && "Very Good"}
                    {rating === 5 && "Excellent"}
                </span>
            </div>

            {/* Inputs */}
            <div className="space-y-3">
                <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Title"
                    required
                    maxLength={30}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm placeholder:text-gray-400 bg-background focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 outline-none transition-all"
                />
                <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Tell us more about it (Optional)"
                    rows={2}
                    maxLength={200}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm placeholder:text-gray-400 bg-background focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 outline-none transition-all resize-none"
                />
            </div>

            <div className="flex justify-end">
                <button
                    type="submit"
                    disabled={rating === 0 || isSubmitting}
                    className="bg-[#312e81] hover:bg-[#1e1b4b] text-white rounded-lg px-4 py-2 font-medium text-xs transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    {isSubmitting ? (
                        <>
                            <div className="flex gap-1">
                                <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-pulse"></div>
                                <div className="w-1.5 h-1.5 bg-white/60 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                                <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                            </div>
                        </>
                    ) : initialData ? (
                        "Update Review"
                    ) : (
                        "Submit Review"
                    )}
                </button>
            </div>
        </form>
    );
}
