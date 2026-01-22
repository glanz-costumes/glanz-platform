"use client";

import * as React from "react";
import Link from "next/link";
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

interface ReviewDetailsDialogProps {
    open: boolean;
    review: Review | null;
    onClose: () => void;
}

export function ReviewDetailsDialog({ open, review, onClose }: ReviewDetailsDialogProps) {
    if (!open || !review) return null;

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

            {/* Dialog */}
            <div
                className="relative w-full max-w-2xl rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200"
                style={{ background: "var(--admin-bg-card)", color: "var(--admin-text)" }}
            >
                {/* Header */}
                <div
                    className="flex items-center justify-between p-4 md:p-6 border-b"
                    style={{ borderColor: "var(--admin-border)" }}
                >
                    <h2 className="text-lg font-bold">Review Details</h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-black/5 transition-colors"
                        style={{ color: "var(--admin-text-muted)" }}
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Content */}
                <div className="overflow-y-auto p-4 md:p-6 space-y-4 md:space-y-6">
                    {/* User & Product Info */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                        <div>
                            <label
                                className="text-xs font-semibold uppercase tracking-wider block mb-1"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Customer
                            </label>
                            <Link
                                href={`/dashboard/customers/${review.customer_id}`}
                                className="text-sm font-medium hover:underline hover:text-[var(--admin-secondary)] transition-colors"
                            >
                                {review.user?.full_name || "Unknown User"}
                            </Link>
                        </div>
                        <div>
                            <label
                                className="text-xs font-semibold uppercase tracking-wider block mb-1"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Product
                            </label>
                            <p className="text-sm font-medium">{review.products?.name || "Unknown Product"}</p>
                        </div>
                        <div>
                            <label
                                className="text-xs font-semibold uppercase tracking-wider block mb-1"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Submitted At
                            </label>
                            <p className="text-sm">{formatDate(review.created_at)}</p>
                        </div>
                    </div>

                    {/* Rating & Status */}
                    <div
                        className="flex items-center justify-between p-3 md:p-4 rounded-lg border"
                        style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                    >
                        <div>
                            <label
                                className="text-xs font-semibold uppercase tracking-wider block mb-1"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Rating
                            </label>
                            <div className="flex items-center text-yellow-500">
                                <span className="font-bold text-base mr-1.5">{review.rating}</span>
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <svg
                                        key={i}
                                        className={`w-4 h-4 ${i < review.rating ? "fill-current" : "text-gray-300"}`}
                                        viewBox="0 0 20 20"
                                    >
                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                    </svg>
                                ))}
                            </div>
                        </div>
                        <div className="text-right">
                            <label
                                className="text-xs font-semibold uppercase tracking-wider block mb-1"
                                style={{ color: "var(--admin-text-muted)" }}
                            >
                                Status
                            </label>
                            <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                    review.is_approved
                                        ? "bg-green-500/10 text-green-500 border border-green-500/20"
                                        : "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20"
                                }`}
                            >
                                <span
                                    className={`w-1.5 h-1.5 rounded-full mr-1.5 ${review.is_approved ? "bg-green-500" : "bg-yellow-500"}`}
                                ></span>
                                {review.is_approved ? "Approved" : "Pending"}
                            </span>
                        </div>
                    </div>

                    {/* Review Content */}
                    <div>
                        <label
                            className="text-xs font-semibold uppercase tracking-wider block mb-2"
                            style={{ color: "var(--admin-text-muted)" }}
                        >
                            Review Content
                        </label>
                        {review.title && <h3 className="text-base font-semibold mb-2">{review.title}</h3>}
                        <div
                            className="p-3 md:p-4 rounded-lg text-sm leading-relaxed whitespace-pre-wrap"
                            style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}
                        >
                            {review.comment}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div
                    className="p-4 md:p-6 border-t flex justify-end gap-3"
                    style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                >
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg font-medium border shadow-sm hover:bg-black/5 transition-colors"
                        style={{
                            background: "var(--admin-bg-card)",
                            color: "var(--admin-text)",
                            borderColor: "var(--admin-border)",
                        }}
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
}
