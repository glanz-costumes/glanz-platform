"use client";

import { useState } from "react";
import { ReviewRow } from "./review-row";
import { MobileReviewCard } from "./mobile-review-card";
import { ReviewDetailsDialog } from "./review-details-dialog";

interface Review {
    id: string;
    created_at: string;
    rating: number;
    title: string;
    comment: string;
    is_approved: boolean;
    product_id: string;
    customer_id: string;
    products: { name: string } | null;
    user: { full_name: string } | null;
}

interface ReviewsListProps {
    reviews: Review[];
}

export function ReviewsList({ reviews }: ReviewsListProps) {
    const [selectedReview, setSelectedReview] = useState<Review | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const handleReviewClick = (review: Review) => {
        setSelectedReview(review);
        setIsDialogOpen(true);
    };

    const handleCloseDialog = () => {
        setIsDialogOpen(false);
        setSelectedReview(null);
    };

    return (
        <>
            <ReviewDetailsDialog open={isDialogOpen} review={selectedReview} onClose={handleCloseDialog} />

            {/* Desktop View - Table */}
            <div
                className="hidden md:block overflow-x-auto rounded-lg border"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
            >
                <table className="w-full">
                    <thead style={{ background: "var(--admin-bg)" }}>
                        <tr>
                            <th
                                className="text-left px-4 py-3 text-xs font-semibold uppercase"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Date
                            </th>
                            <th
                                className="text-left px-4 py-3 text-xs font-semibold uppercase"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Customer
                            </th>
                            <th
                                className="text-left px-4 py-3 text-xs font-semibold uppercase"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Product
                            </th>
                            <th
                                className="text-left px-4 py-3 text-xs font-semibold uppercase"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Rating
                            </th>
                            <th
                                className="text-left px-4 py-3 text-xs font-semibold uppercase w-1/3"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Comment
                            </th>
                            <th
                                className="text-left px-4 py-3 text-xs font-semibold uppercase"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Status
                            </th>
                            <th
                                className="text-right px-4 py-3 text-xs font-semibold uppercase"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody style={{ color: "var(--admin-text)" }}>
                        {reviews.length > 0 ? (
                            reviews.map((review) => (
                                <ReviewRow key={review.id} review={review} onClick={() => handleReviewClick(review)} />
                            ))
                        ) : (
                            <tr>
                                <td
                                    colSpan={8}
                                    className="px-4 py-8 text-center"
                                    style={{ color: "var(--admin-text-muted)" }}
                                >
                                    No reviews found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Mobile View - Cards */}
            <div className="md:hidden space-y-4">
                {reviews.length > 0 ? (
                    reviews.map((review) => (
                        <MobileReviewCard key={review.id} review={review} onClick={() => handleReviewClick(review)} />
                    ))
                ) : (
                    <div
                        className="p-8 text-center rounded-lg border"
                        style={{
                            borderColor: "var(--admin-border)",
                            background: "var(--admin-bg-card)",
                            color: "var(--admin-text-muted)",
                        }}
                    >
                        No reviews found.
                    </div>
                )}
            </div>
        </>
    );
}
