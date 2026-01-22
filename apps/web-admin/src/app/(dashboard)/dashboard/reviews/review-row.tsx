"use client";

import { useState } from "react";
import Link from "next/link";
import { toggleReviewApproval } from "./actions";

interface ReviewRowProps {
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

export function ReviewRow({ review, onClick }: ReviewRowProps) {
    const [isLoading, setIsLoading] = useState(false);

    // Optimistic UI could be implemented here, but we'll rely on router refresh from server action for now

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
    console.log(review.rating);

    return (
        <tr
            style={{
                borderTop: "1px solid var(--admin-border)",
                background: "rgba(0, 0, 0, 0.02)",
            }}
            className="hover:bg-gray-50/50 transition-colors cursor-pointer"
            onClick={onClick}
        >
            <td className="px-4 py-4 whitespace-nowrap text-sm" style={{ color: "var(--admin-text-muted)" }}>
                {formatDate(review.created_at)}
            </td>
            <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                <Link
                    href={`/dashboard/customers/${review.customer_id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="hover:underline hover:text-[var(--admin-secondary)] transition-colors"
                >
                    {review.user?.full_name || "Unknown User"}
                </Link>
            </td>
            <td className="px-4 py-4 text-sm">
                <div className="line-clamp-1 max-w-[200px]" title={review.products?.name}>
                    {review.products?.name || "Unknown Product"}
                </div>
            </td>
            <td className="px-4 py-4 whitespace-nowrap">
                <div className="flex items-center text-yellow-400">
                    <span className="font-bold mr-1 text-gray-600 text-sm">{review.rating}</span>
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                </div>
            </td>
            <td className="px-4 py-4">
                <div className="text-sm">
                    {review.title && <div className="font-medium mb-0.5">{review.title}</div>}
                    <div
                        className="opacity-80 line-clamp-2 text-xs leading-relaxed"
                        title={review.comment}
                        style={{ color: "var(--admin-text-muted)" }}
                    >
                        {review.comment}
                    </div>
                </div>
            </td>
            <td className="px-4 py-4 whitespace-nowrap">
                <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${review.is_approved ? "bg-green-500" : "bg-yellow-500"}`} />
                    <span className={`text-xs font-medium ${review.is_approved ? "text-green-600" : "text-yellow-600"}`}>
                        {review.is_approved ? "Approved" : "Pending"}
                    </span>
                </div>
            </td>
            <td className="px-4 py-4 whitespace-nowrap text-right">
                <button
                    onClick={handleToggle}
                    disabled={isLoading}
                    className={`
                        px-3 py-1.5 rounded text-xs font-medium transition-opacity shadow-sm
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
            </td>
        </tr>
    );
}
