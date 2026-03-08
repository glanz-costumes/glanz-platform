"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import { format } from "date-fns";
import { Star, CheckCircle2, ChevronRight, MessageSquare, Image as ImageIcon, X, ChevronLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface Review {
    id: string;
    rating: number;
    title?: string;
    comment?: string;
    created_at: string;
    images?: string[];
    user?: {
        full_name?: string;
    };
}

interface ReviewsSectionProps {
    reviews: Review[];
    productId: string;
    totalReviews?: number;
}

interface GalleryItem {
    url: string;
    review: Review;
    imageIndex: number;
}

import { getProductReviews } from "@/app/actions/review";

export function ReviewsSection({ reviews: initialReviews, productId, totalReviews = 0 }: ReviewsSectionProps) {
    const [reviews, setReviews] = useState<Review[]>(initialReviews);
    const [showAll, setShowAll] = useState(false);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    
    // Gallery State
    const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);

    // Calculate average rating
    // Use the count from the product object if available, otherwise fallback to reviews array length
    const effectiveTotalCount = totalReviews || reviews.length;
    const averageRating = reviews.length > 0 ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length : 0;

    // Count reviews by rating (this might be inaccurate if only showing 2, ideally we get this from the backend)
    const ratingCounts = [5, 4, 3, 2, 1].map((star) => reviews.filter((r) => r.rating === star).length);

    const displayedReviews = showAll ? reviews : reviews.slice(0, 2);
    
    // Flatten all images into a gallery list with their context
    const galleryItems = useMemo(() => {
        const items: GalleryItem[] = [];
        reviews.forEach(review => {
            if (review.images) {
                review.images.forEach((url, idx) => {
                    items.push({ url, review, imageIndex: idx });
                });
            }
        });
        return items;
    }, [reviews]);

    const handleViewAll = async () => {
        if (showAll) {
            setShowAll(false);
            return;
        }

        // If we only have initial 2 and there are more, fetch them
        if (reviews.length <= 2 && effectiveTotalCount > 2) {
            setIsLoadingMore(true);
            try {
                // Fetch the rest (starting from index 2)
                const moreReviews = await getProductReviews(productId, 100, 2);
                setReviews([...reviews, ...moreReviews]);
                setShowAll(true);
            } catch (error) {
                console.error("Failed to load more reviews:", error);
            } finally {
                setIsLoadingMore(false);
            }
        } else {
            setShowAll(true);
        }
    };

    const openGallery = (url: string) => {
        const index = galleryItems.findIndex(item => item.url === url);
        if (index !== -1) {
            setSelectedImageIndex(index);
        }
    };

    const nextImage = useCallback(() => {
        if (selectedImageIndex === null) return;
        setSelectedImageIndex((prev) => (prev! + 1) % galleryItems.length);
    }, [selectedImageIndex, galleryItems.length]);

    const prevImage = useCallback(() => {
        if (selectedImageIndex === null) return;
        setSelectedImageIndex((prev) => (prev! - 1 + galleryItems.length) % galleryItems.length);
    }, [selectedImageIndex, galleryItems.length]);

    // Keyboard Navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (selectedImageIndex === null) return;
            if (e.key === "ArrowRight") nextImage();
            if (e.key === "ArrowLeft") prevImage();
            if (e.key === "Escape") setSelectedImageIndex(null);
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedImageIndex, nextImage, prevImage]);

    return (
        <div id="reviews" className="space-y-8 md:space-y-12">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div>
                    <h2 className="text-2xl md:text-3xl font-black font-playfair-custom text-gray-900 tracking-tight">Ratings & Reviews</h2>
                    <p className="text-sm text-gray-500 mt-1 font-medium">Verified experiences from our community</p>
                </div>
                
                <div className="bg-primary/5 border border-primary/10 rounded-2xl p-4 sm:p-5 flex items-start gap-3 sm:max-w-xs transition-all hover:bg-primary/10">
                    <div className="p-2 bg-white rounded-xl text-primary shadow-sm mt-0.5">
                        <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                        <p className="text-xs font-black uppercase tracking-widest text-[#1e1b4b]">Bought this item?</p>
                        <p className="text-[10px] sm:text-xs text-[#1e1b4b]/60 font-medium leading-relaxed mt-1">
                            Only verified purchasers can write a review. If you've purchased this, you can review it from your{" "}
                            <Link href="/orders" className="text-primary font-black underline underline-offset-4 decoration-primary/30 hover:decoration-primary transition-all">
                                Order Details
                            </Link>
                        </p>
                    </div>
                </div>
            </div>

            {/* Summary Card */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 p-6 sm:p-10 rounded-[2.5rem] bg-white border border-gray-100 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl opacity-50" />
                
                <div className="lg:col-span-4 flex flex-col items-center justify-center text-center space-y-3 lg:border-r border-gray-100 lg:pr-10 lg:pb-0 pb-10 border-b lg:border-b-0">
                    <div className="text-6xl sm:text-7xl font-black text-gray-900 leading-none font-playfair-custom tracking-tight">
                        {averageRating.toFixed(1)}
                    </div>
                    <div className="flex text-yellow-400 gap-1 mt-1">
                        {[...Array(5)].map((_, i) => (
                            <Star
                                key={i}
                                className={`w-6 h-6 ${
                                    i < Math.round(averageRating) ? "fill-current" : "text-gray-100 fill-current"
                                }`}
                            />
                        ))}
                    </div>
                    <div className="flex items-center gap-2 px-4 py-1.5 bg-green-50 rounded-full border border-green-100">
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-600" />
                        <span className="text-xs font-black uppercase tracking-widest text-green-700">
                            {effectiveTotalCount} Verified Reviews
                        </span>
                    </div>
                </div>

                <div className="lg:col-span-8 space-y-4 lg:pl-10">
                    {[5, 4, 3, 2, 1].map((star, idx) => {
                        const count = ratingCounts[idx];
                        const percentage = reviews.length > 0 ? (count / reviews.length) * 100 : 0;
                        return (
                            <div key={star} className="flex items-center gap-4 group">
                                <div className="text-xs font-black text-gray-500 w-10 uppercase tracking-tighter">
                                    {star} Star
                                </div>
                                <div className="flex-1 h-2.5 bg-neutral-50 rounded-full overflow-hidden border border-neutral-100">
                                    <div
                                        className="h-full bg-yellow-400 rounded-full transition-all duration-700 ease-out group-hover:bg-yellow-500 shadow-sm"
                                        style={{ width: `${percentage}%` }}
                                    />
                                </div>
                                <div className="text-xs font-black text-gray-900 w-10 text-right opacity-40 group-hover:opacity-100 transition-opacity">
                                    {count}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* User Photos Gallery */}
            {galleryItems.length > 0 && (
                <div className="space-y-4">
                    <div className="flex items-center gap-2">
                        <ImageIcon className="w-4 h-4 text-primary" />
                        <h3 className="text-sm font-black uppercase tracking-widest text-gray-900">User Highlights ({galleryItems.length})</h3>
                    </div>
                    <div className="flex gap-3 overflow-x-auto pb-4 -mx-1 px-1 scrollbar-hide">
                        {galleryItems.map((item, i) => (
                            <div 
                                key={i} 
                                onClick={() => setSelectedImageIndex(i)}
                                className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-2xl overflow-hidden shadow-sm border border-gray-100 shrink-0 group cursor-zoom-in"
                            >
                                <Image src={item.url} alt="Review highlight" fill className="object-cover transition-transform duration-500 group-hover:scale-110" />
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300" />
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* List */}
            <div className="divide-y divide-gray-100">
                {reviews.length > 0 ? (
                    displayedReviews.map((review) => (
                        <ReviewItem 
                            key={review.id} 
                            review={review} 
                            onImageClick={openGallery}
                        />
                    ))
                ) : (
                    <div className="py-20 text-center space-y-4 bg-white/50 rounded-[2.5rem] border-2 border-dashed border-gray-100">
                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-300">
                            <Star className="w-8 h-8" />
                        </div>
                        <div>
                            <p className="text-lg font-black font-playfair-custom text-gray-900">No reviews yet</p>
                            <p className="text-sm text-gray-400 mt-1 font-medium">Be the first to share your experience with this item!</p>
                        </div>
                    </div>
                )}
            </div>

            {(effectiveTotalCount > 2 || showAll) && (
                <div className="flex justify-center pt-4">
                    <button
                        onClick={handleViewAll}
                        disabled={isLoadingMore}
                        className="group flex items-center gap-2 px-8 py-4 bg-white border border-gray-200 text-gray-700 text-xs font-black uppercase tracking-[0.2em] rounded-2xl hover:bg-neutral-50 hover:border-primary/30 hover:scale-[1.02] transition-all active:scale-95 shadow-sm disabled:opacity-50"
                    >
                        {isLoadingMore ? (
                            "Loading..."
                        ) : showAll ? (
                            "Show Less"
                        ) : (
                            `View All ${effectiveTotalCount} Reviews`
                        )}
                        {!isLoadingMore && (
                            <ChevronRight className={`w-4 h-4 transition-transform ${showAll ? "-rotate-90" : ""}`} />
                        )}
                    </button>
                </div>
            )}

            {/* Gallery Modal */}
            <Dialog 
                open={selectedImageIndex !== null} 
                onOpenChange={(open) => !open && setSelectedImageIndex(null)}
            >
                <DialogContent showCloseButton={false} className="max-w-[100vw] h-[100dvh] sm:max-w-5xl sm:h-[auto] sm:max-h-[90vh] bg-black sm:bg-white p-0 border-none sm:border block overflow-hidden">
                    <div className="sr-only">
                        <DialogTitle>Review Photo Gallery</DialogTitle>
                        <DialogDescription>
                            Viewing customer uploaded photos and their reviews for this product.
                        </DialogDescription>
                    </div>
                    <div className="relative h-full flex flex-col md:flex-row">
                        {/* Close button for mobile */}
                        <button 
                            onClick={() => setSelectedImageIndex(null)}
                            className="absolute top-4 right-4 z-50 p-2 bg-black/50 sm:bg-gray-100 text-white sm:text-gray-900 rounded-full md:hidden"
                        >
                            <X className="w-6 h-6" />
                        </button>

                        {/* Image Viewer Section */}
                        <div className="relative flex-1 bg-black flex items-center justify-center min-h-[50vh] md:min-h-0">
                            {selectedImageIndex !== null && (
                                <>
                                    <div className="relative w-full h-full">
                                        <Image 
                                            src={galleryItems[selectedImageIndex].url} 
                                            alt="Full size review" 
                                            fill 
                                            className="object-contain"
                                            priority
                                        />
                                    </div>
                                    
                                    {/* Navigation Chevrons */}
                                    {galleryItems.length > 1 && (
                                        <>
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); prevImage(); }}
                                                className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all backdrop-blur-md"
                                            >
                                                <ChevronLeft className="w-6 h-6" />
                                            </button>
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); nextImage(); }}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all backdrop-blur-md"
                                            >
                                                <ChevronRight className="w-6 h-6" />
                                            </button>
                                        </>
                                    )}

                                    {/* Image Counter */}
                                    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-1.5 bg-black/40 text-white text-xs font-black tracking-widest rounded-full backdrop-blur-sm">
                                        {selectedImageIndex + 1} / {galleryItems.length}
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Sidebar Info Section (Desktop) / Bottom Sheet (Mobile) */}
                        {selectedImageIndex !== null && (
                            <div className="w-full md:w-[350px] bg-white p-6 sm:p-8 flex flex-col gap-6 overflow-y-auto max-h-[40vh] md:max-h-none">
                                <div className="hidden md:flex justify-between items-start">
                                    <h3 className="text-xl font-black font-playfair-custom text-gray-900">Review Details</h3>
                                    <button onClick={() => setSelectedImageIndex(null)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                                        <X className="w-5 h-5 text-gray-500" />
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-black text-sm uppercase ring-4 ring-primary/5">
                                            {(galleryItems[selectedImageIndex].review.user?.full_name || "C").charAt(0)}
                                        </div>
                                        <div>
                                            <div className="font-black text-sm text-gray-900">
                                                {galleryItems[selectedImageIndex].review.user?.full_name || "Glanz Customer"}
                                            </div>
                                            <div className="flex text-yellow-400 gap-0.5 mt-0.5">
                                                {[...Array(5)].map((_, i) => (
                                                    <Star
                                                        key={i}
                                                        className={`w-3 h-3 ${i < galleryItems[selectedImageIndex].review.rating ? "fill-current" : "text-gray-100 fill-current"}`}
                                                    />
                                                ))}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        {galleryItems[selectedImageIndex].review.title && (
                                            <h4 className="font-black text-gray-900 text-base leading-tight">
                                                {galleryItems[selectedImageIndex].review.title}
                                            </h4>
                                        )}
                                        <p className="text-sm text-gray-600 leading-relaxed font-medium">
                                            {galleryItems[selectedImageIndex].review.comment}
                                        </p>
                                    </div>

                                    <div className="pt-4 border-t border-gray-100">
                                        <div className="flex items-center gap-2 mb-2">
                                            <CheckCircle2 className="w-3 h-3 text-green-500" />
                                            <span className="text-[10px] font-black uppercase tracking-widest text-green-700">Verified Purchase</span>
                                        </div>
                                        <time className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                                            {format(new Date(galleryItems[selectedImageIndex].review.created_at), "dd MMM yyyy")}
                                        </time>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function ReviewItem({ review, onImageClick }: { review: Review; onImageClick: (url: string) => void }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const authorName = review.user?.full_name || "Glanz Customer";
    const shouldTruncate = (review.comment?.length || 0) > 200;

    return (
        <div className="py-10 first:pt-0 group/item transition-colors">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 mb-6">
                <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-primary text-white flex items-center justify-center font-black text-xl uppercase shadow-lg shadow-primary/20 tracking-tighter ring-4 ring-primary/5">
                        {authorName.charAt(0)}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="font-black text-gray-900 tracking-tight">{authorName}</span>
                            <div className="flex items-center gap-1.5 px-2 py-1 bg-green-50 rounded-lg border border-green-100 shadow-sm shadow-green-100/50">
                                <CheckCircle2 className="w-3 h-3 text-green-500" />
                                <span className="text-[9px] font-black uppercase tracking-tighter text-green-700">Verified Buyer</span>
                            </div>
                        </div>
                        <div className="flex text-yellow-400 gap-0.5 mt-1.5">
                            {[...Array(5)].map((_, i) => (
                                <Star
                                    key={i}
                                    className={`w-3.5 h-3.5 ${i < review.rating ? "fill-current" : "text-gray-100 fill-current"}`}
                                />
                            ))}
                        </div>
                    </div>
                </div>
                <div className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 bg-neutral-50 px-4 py-2 rounded-full border border-neutral-100/50 self-start">
                    {review.created_at ? format(new Date(review.created_at), "dd MMM yyyy") : "N/A"}
                </div>
            </div>
            
            <div className="sm:pl-18 space-y-4">
                {review.title && (
                    <h4 className="text-lg font-black font-playfair-custom text-gray-900 tracking-tight leading-tight">
                        {review.title}
                    </h4>
                )}
                
                <div className="relative">
                    <p className={`text-gray-500 leading-relaxed text-sm sm:text-base font-medium ${!isExpanded && shouldTruncate ? "line-clamp-4" : ""}`}>
                        {review.comment}
                    </p>
                    {shouldTruncate && (
                        <button
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="text-xs font-black uppercase tracking-[0.2em] text-primary hover:text-[#1e1b4b] cursor-pointer mt-4 transition-colors flex items-center gap-2 group/btn"
                        >
                            {isExpanded ? "Show Less" : "Read Full Story"}
                            <ChevronRight className={`w-3 h-3 transition-transform ${isExpanded ? "-rotate-90" : "group-hover/btn:translate-x-1"}`} />
                        </button>
                    )}
                </div>

                {/* Review Images */}
                {review.images && review.images.length > 0 && (
                    <div className="flex flex-wrap gap-3 pt-4">
                        {review.images.map((url, i) => (
                            <div 
                                key={i} 
                                onClick={() => onImageClick(url)}
                                className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-gray-100 shadow-sm transition-transform hover:scale-105 cursor-zoom-in group/img"
                            >
                                <Image src={url} alt="User review photo" fill className="object-cover" />
                                <div className="absolute inset-0 bg-black/0 group-hover/img:bg-black/10 transition-colors" />
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
