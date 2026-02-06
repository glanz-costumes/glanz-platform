"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

interface ReviewsPaginationProps {
    page: number;
    totalPages: number;
    total: number;
}

export function ReviewsPagination({ page, totalPages, total }: ReviewsPaginationProps) {
    const router = useRouter();
    const searchParams = useSearchParams();

    const createPageURL = useCallback(
        (pageNumber: number) => {
            const params = new URLSearchParams(searchParams);
            params.set("page", pageNumber.toString());
            return `?${params.toString()}`;
        },
        [searchParams],
    );

    const handlePageChange = (newPage: number) => {
        router.push(createPageURL(newPage));
    };

    if (totalPages <= 1) return null;

    const startItem = (page - 1) * 10 + 1;
    const endItem = Math.min(page * 10, total);

    return (
        <div
            className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-6 px-4 py-3 border rounded-lg"
            style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
        >
            <div className="text-sm font-medium" style={{ color: "var(--admin-text-muted)" }}>
                Showing {startItem} to {endItem} of {total} results
            </div>

            <div className="flex gap-2">
                <button
                    onClick={() => handlePageChange(page - 1)}
                    disabled={page <= 1}
                    className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                        background: page <= 1 ? "var(--admin-bg-secondary)" : "var(--admin-secondary)",
                        color: page <= 1 ? "var(--admin-text-muted)" : "white",
                    }}
                >
                    Previous
                </button>
                <button
                    onClick={() => handlePageChange(page + 1)}
                    disabled={page >= totalPages}
                    className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                        background: page >= totalPages ? "var(--admin-bg-secondary)" : "var(--admin-secondary)",
                        color: page >= totalPages ? "var(--admin-text-muted)" : "white",
                    }}
                >
                    Next
                </button>
            </div>
        </div>
    );
}
