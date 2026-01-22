"use client";

import { useState } from "react";
import Link from "next/link";
import { toggleReviewApproval } from "./actions";

interface MobileReviewCardProps {
    review: {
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
    };
    onClick?: () => void;
}

export function MobileReviewCard({ review, onClick }: MobileReviewCardProps) {
    const [isLoading, setIsLoading] = useState(false);

    const handleToggle = async (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent modal from opening
        setIsLoading(true);
        const result = await toggleReviewApproval(review.id, review.is_approved);
        setIsLoading(false);

        if (result?.error) {
            alert(result.error);
        }
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    return (
        <div
            className="p-4 rounded-lg border shadow-sm cursor-pointer hover:bg-white/5 transition-colors"
            style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)", color: "var(--admin-text)" }}
            onClick={onClick}
        >
            <div className="flex justify-between items-start mb-3">
                <div>
                    <div className="font-semibold">{review.products?.name || "Unknown Product"}</div>
                    <div className="text-xs mt-1 opacity-70">
                        <Link
                            href={`/dashboard/customers/${review.customer_id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="hover:underline hover:text-[var(--admin-secondary)] transition-colors"
                        >
                            {review.user?.full_name}
                        </Link>
                        • {formatDate(review.created_at)}
                    </div>
                </div>
                <div className="flex items-center text-yellow-500 bg-yellow-500/10 px-2 py-1 rounded">
                    <span className="font-bold text-sm mr-1">{review.rating}</span>
                    <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                </div>
            </div>

            <div className="mb-4">
                {review.title && <div className="font-medium text-sm mb-1">{review.title}</div>}
                <p className="text-sm opacity-80 leading-relaxed line-clamp-2">{review.comment}</p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: "var(--admin-border)" }}>
                <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${review.is_approved ? "bg-green-500" : "bg-yellow-500"}`} />
                    <span className={`text-xs font-medium ${review.is_approved ? "text-green-600" : "text-yellow-600"}`}>
                        {review.is_approved ? "Approved" : "Pending"}
                    </span>
                </div>

                <button
                    onClick={handleToggle}
                    disabled={isLoading}
                    className={`
                        px-4 py-2 rounded-sm text-xs font-bold uppercase tracking-wide transition-opacity shadow-sm w-1/2 ml-4 flex justify-center
                        ${
                            review.is_approved
                                ? "bg-white border border-red-200 text-red-600 hover:bg-red-50"
                                : "text-white hover:opacity-90"
                        }
                        disabled:opacity-50 disabled:cursor-not-allowed
                    `}
                    style={!review.is_approved ? { background: "var(--admin-secondary)" } : {}}
                >
                    {isLoading ? "Updating..." : review.is_approved ? "Reject" : "Approve"}
                </button>
            </div>
        </div>
    );
}
