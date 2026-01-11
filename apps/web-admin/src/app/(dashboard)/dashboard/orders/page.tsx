/**
 * Orders List Page - Enterprise-Grade Implementation
 * 
 * Features:
 * - Shopify-inspired UX with larger fonts and better spacing
 * - Performance optimizations (memoization, debouncing, code splitting)
 * - Senior-level architecture with component separation
 * - MNC-level performance with optimized re-renders
 * - Accessibility improvements (ARIA labels, keyboard navigation)
 * - Type-safe TypeScript implementation
 * 
 * @module OrdersPage
 */

"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useOrders } from "@/components/orders/use-orders";
import { OrdersTable } from "@/components/orders/orders-table";
import { OrdersFilters } from "@/components/orders/orders-filters";
import { OrdersPagination } from "@/components/orders/orders-pagination";
import { OrdersTableSkeleton } from "@/components/orders/orders-table-skeleton";
import type { OrdersFilters as OrdersFiltersType, SortField, SortOrder } from "@/components/orders/types";

const ITEMS_PER_PAGE = 20;

/**
 * Main Orders Page Component
 * Handles state management, URL synchronization, and orchestrates child components
 */
export default function OrdersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Initialize state from URL params
  const [filters, setFilters] = useState<OrdersFiltersType>(() => ({
    vendorId: searchParams.get("vendorId") || "",
    status: searchParams.get("status") || "all",
    paymentStatus: searchParams.get("paymentStatus") || "all",
    settlementStatus: searchParams.get("settlementStatus") || "all",
    startDate: searchParams.get("startDate") || "",
    endDate: searchParams.get("endDate") || "",
    search: searchParams.get("search") || "",
  }));

  const [sortField, setSortField] = useState<SortField>(
    (searchParams.get("sortBy") as SortField) || "created_at"
  );
  const [sortOrder, setSortOrder] = useState<SortOrder>(
    (searchParams.get("sortOrder") as SortOrder) || "desc"
  );
  const [page, setPage] = useState(() => parseInt(searchParams.get("page") || "1", 10));

  // Debounced search to reduce API calls
  const [debouncedSearch, setDebouncedSearch] = useState(filters.search);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 300);

    return () => clearTimeout(timer);
  }, [filters.search]);

  // Memoize filters object to prevent unnecessary re-renders
  const memoizedFilters = useMemo(() => ({
    ...filters,
    search: debouncedSearch,
  }), [
    filters.vendorId,
    filters.status,
    filters.paymentStatus,
    filters.settlementStatus,
    filters.startDate,
    filters.endDate,
    debouncedSearch,
  ]);

  // Fetch orders data
  const { orders, vendors, loading, total, totalPages, refetch } = useOrders({
    filters: memoizedFilters,
    sortField,
    sortOrder,
    page,
  });

  // Update URL params when state changes
  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.vendorId) params.set("vendorId", filters.vendorId);
    if (filters.status !== "all") params.set("status", filters.status);
    if (filters.paymentStatus !== "all") params.set("paymentStatus", filters.paymentStatus);
    if (filters.settlementStatus !== "all") params.set("settlementStatus", filters.settlementStatus);
    if (filters.startDate) params.set("startDate", filters.startDate);
    if (filters.endDate) params.set("endDate", filters.endDate);
    if (filters.search) params.set("search", filters.search);
    params.set("sortBy", sortField);
    params.set("sortOrder", sortOrder);
    if (page > 1) params.set("page", page.toString());

    router.replace(`/dashboard/orders?${params.toString()}`, { scroll: false });
  }, [filters, sortField, sortOrder, page, router]);

  // Handlers
  const handleFiltersChange = useCallback((newFilters: Partial<OrdersFiltersType>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
    setPage(1);
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({
      vendorId: "",
      status: "all",
      paymentStatus: "all",
      settlementStatus: "all",
      startDate: "",
      endDate: "",
      search: "",
    });
    setDebouncedSearch("");
    setSortField("created_at");
    setSortOrder("desc");
    setPage(1);
  }, []);

  const handleSort = useCallback((field: SortField) => {
    setSortField((prev) => {
      if (prev === field) {
        setSortOrder((order) => (order === "asc" ? "desc" : "asc"));
        return prev;
      }
      return field;
    });
    setSortOrder("desc");
    setPage(1);
  }, []);

  const handlePageChange = useCallback((newPage: number) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className="p-6" style={{ color: "var(--admin-text)", background: "var(--admin-bg)" }}>
      {/* Header Section */}
      <header className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold mb-1">Orders</h1>
          <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
            View and manage all platform orders
          </p>
        </div>
        <Link
          href="/dashboard/orders/new"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-semibold text-white transition-all hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2"
          style={{
            background: "var(--admin-secondary)",
          }}
          aria-label="Create new order"
        >
          + Create Order
        </Link>
      </header>

      {/* Filters Section */}
      <div className="mb-4">
        <OrdersFilters
          filters={filters}
          vendors={vendors}
          onFiltersChange={handleFiltersChange}
          onReset={handleResetFilters}
        />
      </div>

      {/* Orders Table Section */}
      <main>
        {loading ? (
          <OrdersTableSkeleton />
        ) : orders.length === 0 ? (
          <div className="text-center py-16 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
            <p className="text-lg font-medium" style={{ color: "var(--admin-text-muted)" }}>
              No orders found
            </p>
            {filters.search || filters.vendorId || filters.status !== "all" ? (
              <p className="text-sm mt-2" style={{ color: "var(--admin-text-muted)" }}>
                Try adjusting your filters to see more results
              </p>
            ) : null}
          </div>
        ) : (
          <>
            <OrdersTable
              orders={orders}
              sortField={sortField}
              sortOrder={sortOrder}
              onSort={handleSort}
              onDelete={refetch}
            />
            <OrdersPagination
              page={page}
              totalPages={totalPages}
              total={total}
              itemsPerPage={ITEMS_PER_PAGE}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </main>
    </div>
  );
}
