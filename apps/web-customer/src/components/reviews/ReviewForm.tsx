"use client";

import { useState, useRef } from "react";
import { Star, Loader2, Camera, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { submitReview } from "@/app/actions/review";
import { uploadReviewImage } from "@/app/actions/upload";
import Image from "next/image";

export interface Review {
    product_id: string;
    rating: number;
    title: string;
    comment: string;
    is_approved: boolean;
    images?: string[];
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
    const [images, setImages] = useState<string[]>(initialData?.images || []);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [isSavingRating, setIsSavingRating] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleRatingClick = async (newRating: number) => {
        setRating(newRating);
        setIsSavingRating(true);
        
        const formData = new FormData();
        formData.append("orderId", orderId);
        formData.append("productId", productId);
        formData.append("rating", newRating.toString());

        const result = await submitReview(formData);
        setIsSavingRating(false);

        if (result.error) {
            toast.error(result.error);
        } else {
            toast.success("Rating saved!");
        }
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (images.length >= 2) {
            toast.error("Maximum 2 images allowed");
            return;
        }

        setIsUploading(true);
        const formData = new FormData();
        formData.append("file", file);

        const result = await uploadReviewImage(formData);
        setIsUploading(false);

        if (result.error) {
            toast.error(result.error);
        } else if (result.url) {
            setImages(prev => [...prev, result.url!]);
            toast.success("Image uploaded!");
        }
        
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const removeImage = (index: number) => {
        setImages(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (rating === 0) {
            toast.error("Please select a rating first");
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
            formData.append("images", JSON.stringify(images));

            const result = await submitReview(formData);

            if (result.error) {
                toast.error(result.error);
            } else {
                toast.success("Review updated successfully!");
            }
        } catch (error) {
            console.error("Error submitting review:", error);
            toast.error("Failed to submit review");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Quick Rating Section */}
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                    <h4 className="text-sm font-bold text-gray-900">Overall Rating</h4>
                    {isSavingRating && <Loader2 className="w-4 h-4 text-primary animate-spin" />}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            className="p-1 focus:outline-none transition-transform active:scale-90"
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            onClick={() => handleRatingClick(star)}
                            disabled={isSavingRating}
                        >
                            <Star
                                className={`w-8 h-8 ${
                                    star <= (hoverRating || rating)
                                        ? "fill-yellow-400 text-yellow-400"
                                        : "fill-gray-50 text-gray-200"
                                } transition-colors duration-200`}
                            />
                        </button>
                    ))}
                    <span className="text-sm font-black text-primary/60 uppercase tracking-wide">
                        {rating > 0 ? (
                            <span className="flex items-center gap-1.5">
                                <CheckCircle2 className="w-4 h-4 text-green-500" />
                                {rating === 1 && "Poor"}
                                {rating === 2 && "Fair"}
                                {rating === 3 && "Good"}
                                {rating === 4 && "Very Good"}
                                {rating === 5 && "Excellent"}
                            </span>
                        ) : "Click to Rate"}
                    </span>
                </div>
            </div>

            {/* Detailed Review Section - Only shows if rating > 0 */}
            {rating > 0 && (
                <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-5 animate-in fade-in slide-in-from-top-2 duration-500">
                    <h4 className="text-sm font-bold text-gray-900">Share your detailed experience</h4>
                    
                    <div className="space-y-4">
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Review Title (e.g. Amazing Quality, Perfect Fit)"
                            required
                            maxLength={50}
                            className="w-full rounded-xl border border-gray-100 px-4 py-3 text-base sm:text-sm placeholder:text-gray-400 bg-neutral-50 focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none transition-all font-medium"
                        />
                        <textarea
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="Tell us what you liked or disliked about the product..."
                            rows={4}
                            maxLength={1000}
                            className="w-full rounded-xl border border-gray-100 px-4 py-3 text-base sm:text-sm placeholder:text-gray-400 bg-neutral-50 focus:bg-white focus:border-primary focus:ring-4 focus:ring-primary/5 outline-none transition-all resize-none font-medium"
                        />
                    </div>

                    {/* Image Upload */}
                    <div className="space-y-3">
                        <label className="text-xs font-black uppercase tracking-widest text-gray-400">Photos (Max 2)</label>
                        <div className="flex flex-wrap gap-3">
                            {images.map((url, idx) => (
                                <div key={idx} className="relative w-20 h-20 rounded-xl overflow-hidden border border-gray-100 group">
                                    <Image src={url} alt="Review" fill className="object-cover" />
                                    <button
                                        type="button"
                                        onClick={() => removeImage(idx)}
                                        className="absolute top-1 right-1 bg-white/90 p-1 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                        <X className="w-3 h-3 text-red-500" />
                                    </button>
                                </div>
                            ))}
                            {images.length < 2 && (
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                    className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-1 hover:border-primary hover:bg-primary/5 transition-all disabled:opacity-50"
                                >
                                    {isUploading ? <Loader2 className="w-5 h-5 animate-spin text-primary" /> : <Camera className="w-5 h-5 text-gray-400" />}
                                    <span className="text-[10px] font-bold text-gray-400">Add Photo</span>
                                </button>
                            )}
                        </div>
                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleImageUpload}
                            accept="image/*"
                            className="hidden"
                        />
                    </div>

                    <div className="pt-2">
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full bg-primary text-white rounded-xl py-4 font-black text-sm uppercase tracking-[0.2em] shadow-lg shadow-primary/20 hover:shadow-xl hover:scale-[1.01] transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {isSubmitting ? (
                                <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                                "Submit Detailed Review"
                            )}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}
