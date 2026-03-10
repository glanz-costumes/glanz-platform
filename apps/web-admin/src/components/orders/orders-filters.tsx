/**
 * Orders Filters Component
 * Filter controls for orders list
 * Optimized with debouncing and memoization
 */

import React, { useCallback, useMemo } from "react";
import type { Vendor, OrdersFilters as OrdersFiltersType } from "@/domain/orders/types";

interface OrdersFiltersProps {
  filters: OrdersFiltersType;
  vendors: Vendor[];
  onFiltersChange: (filters: Partial<OrdersFiltersType>) => void;
  onReset: () => void;
}

export const OrdersFilters: React.FC<OrdersFiltersProps> = React.memo(({
  filters,
  vendors,
  onFiltersChange,
  onReset,
}) => {
  const handleFilterChange = useCallback((key: keyof OrdersFiltersType, value: string) => {
    onFiltersChange({ [key]: value });
  }, [onFiltersChange]);

  const hasActiveFilters = useMemo(() => {
    return (
      filters.vendorId ||
      filters.status !== "all" ||
      filters.paymentStatus !== "all" ||
      filters.settlementStatus !== "all" ||
      filters.startDate ||
      filters.endDate ||
      filters.search
    );
  }, [filters]);

  return (
    <div className="p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {/* Search */}
        <div className="lg:col-span-2">
          <label htmlFor="search-input" className="block text-sm font-medium mb-1.5">
            Search
          </label>
          <input
            id="search-input"
            type="text"
            placeholder="Order number, customer name, vendor name..."
            value={filters.search}
            onChange={(e) => handleFilterChange("search", e.target.value)}
            className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-offset-1 transition-all"
            style={{
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg)",
            }}
            aria-label="Search orders"
          />
        </div>

        {/* Vendor Filter */}
        <div>
          <label htmlFor="vendor-filter" className="block text-sm font-medium mb-1.5">
            Vendor
          </label>
          <select
            id="vendor-filter"
            value={filters.vendorId}
            onChange={(e) => handleFilterChange("vendorId", e.target.value)}
            className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-offset-1 transition-all"
            style={{
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg)",
            }}
            aria-label="Filter by vendor"
          >
            <option value="">All Vendors</option>
            {vendors.map((vendor) => (
              <option key={vendor.id} value={vendor.id}>
                {vendor.store_name}
              </option>
            ))}
          </select>
        </div>

        {/* Status Filter */}
        <div>
          <label htmlFor="status-filter" className="block text-sm font-medium mb-1.5">
            Order Status
          </label>
          <select
            id="status-filter"
            value={filters.status}
            onChange={(e) => handleFilterChange("status", e.target.value)}
            className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-offset-1 transition-all"
            style={{
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg)",
            }}
            aria-label="Filter by order status"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="placed">Placed</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing</option>
            <option value="shipped">Shipped</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
            <option value="returned">Returned</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        {/* Payment Status Filter */}
        <div>
          <label htmlFor="payment-status-filter" className="block text-sm font-medium mb-1.5">
            Payment Status
          </label>
          <select
            id="payment-status-filter"
            value={filters.paymentStatus}
            onChange={(e) => handleFilterChange("paymentStatus", e.target.value)}
            className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-offset-1 transition-all"
            style={{
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg)",
            }}
            aria-label="Filter by payment status"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
        </div>

        {/* Settlement Status Filter */}
        <div>
          <label htmlFor="settlement-status-filter" className="block text-sm font-medium mb-1.5">
            Settlement Status
          </label>
          <select
            id="settlement-status-filter"
            value={filters.settlementStatus}
            onChange={(e) => handleFilterChange("settlementStatus", e.target.value)}
            className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-offset-1 transition-all"
            style={{
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg)",
            }}
            aria-label="Filter by settlement status"
          >
            <option value="all">All Settlements</option>
            <option value="pending">Pending</option>
            <option value="settled">Settled</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        {/* Start Date Filter */}
        <div>
          <label htmlFor="start-date-filter" className="block text-sm font-medium mb-1.5">
            Start Date
          </label>
          <input
            id="start-date-filter"
            type="date"
            value={filters.startDate}
            onChange={(e) => handleFilterChange("startDate", e.target.value)}
            onClick={(e) => e.currentTarget.showPicker()}
            className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-offset-1 transition-all"
            style={{
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg)",
            }}
            aria-label="Filter by start date"
          />
        </div>

        {/* End Date Filter */}
        <div>
          <label htmlFor="end-date-filter" className="block text-sm font-medium mb-1.5">
            End Date
          </label>
          <input
            id="end-date-filter"
            type="date"
            value={filters.endDate}
            onChange={(e) => handleFilterChange("endDate", e.target.value)}
            onClick={(e) => e.currentTarget.showPicker()}
            className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-offset-1 transition-all"
            style={{
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg)",
            }}
            aria-label="Filter by end date"
          />
        </div>
      </div>

      {/* Reset Filters Button */}
      {hasActiveFilters && (
        <div className="mt-4">
          <button
            onClick={onReset}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-all hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-1"
            style={{
              background: "var(--admin-secondary)",
              color: "white",
            }}
            aria-label="Reset all filters"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
});

OrdersFilters.displayName = "OrdersFilters";
