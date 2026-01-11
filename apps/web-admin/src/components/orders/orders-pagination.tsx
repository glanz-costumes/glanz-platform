/**
 * Orders Pagination Component
 * Pagination controls for orders list
 * Optimized with React.memo
 */

import React from "react";

interface OrdersPaginationProps {
  page: number;
  totalPages: number;
  total: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

export const OrdersPagination: React.FC<OrdersPaginationProps> = React.memo(({
  page,
  totalPages,
  total,
  itemsPerPage,
  onPageChange,
}) => {
  const startItem = (page - 1) * itemsPerPage + 1;
  const endItem = Math.min(page * itemsPerPage, total);

  const handlePrevious = React.useCallback(() => {
    if (page > 1) {
      onPageChange(page - 1);
    }
  }, [page, onPageChange]);

  const handleNext = React.useCallback(() => {
    if (page < totalPages) {
      onPageChange(page + 1);
    }
  }, [page, totalPages, onPageChange]);

  if (totalPages <= 1) {
    return null;
  }

  return (
    <div
      className="mt-6 flex items-center justify-between px-4 py-3 border rounded-lg"
      style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
    >
      <div className="text-sm font-medium" style={{ color: "var(--admin-text-muted)" }}>
        Showing {startItem} to {endItem} of {total} entries
      </div>
      <div className="flex gap-2">
        <button
          onClick={handlePrevious}
          disabled={page === 1}
          className="px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-1"
          style={{
            background: page === 1 ? "var(--admin-bg-secondary)" : "var(--admin-secondary)",
            color: page === 1 ? "var(--admin-text-muted)" : "white",
          }}
          aria-label="Go to previous page"
          aria-disabled={page === 1}
        >
          Previous
        </button>
        <button
          onClick={handleNext}
          disabled={page >= totalPages}
          className="px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-1"
          style={{
            background: page >= totalPages ? "var(--admin-bg-secondary)" : "var(--admin-secondary)",
            color: page >= totalPages ? "var(--admin-text-muted)" : "white",
          }}
          aria-label="Go to next page"
          aria-disabled={page >= totalPages}
        >
          Next
        </button>
      </div>
    </div>
  );
});

OrdersPagination.displayName = "OrdersPagination";
