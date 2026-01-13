/**
 * Customers List Page
 * UI-only component - Business logic separated to domain layer
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { useCustomers } from "@/domain/customers/hooks/use-customers";
import { formatCurrency, formatDate } from "@/domain/customers/utils";

export default function CustomersPage() {
  const [search, setSearch] = React.useState("");
  const [currentPage, setCurrentPage] = React.useState(1);
  
  const {
    customers,
    loading,
    error,
    total,
    totalPages,
    setPage,
    setSearch: setSearchInHook,
  } = useCustomers({
    page: currentPage,
    limit: 50,
    search,
  });

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setSearchInHook(value);
    setCurrentPage(1); // Reset to first page on search
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    setPage(newPage);
  };

  return (
    <div className="p-6" style={{ color: "var(--admin-text)", background: "var(--admin-bg)" }}>
      {/* Header */}
      <header className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold mb-1">Customers</h1>
          <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
            Manage and view all platform customers
          </p>
        </div>
        <Link
          href="/dashboard/customers/new"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-sm font-semibold text-white transition-all hover:opacity-90"
          style={{ background: "var(--admin-secondary)" }}
        >
          + Add Customer
        </Link>
      </header>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full px-4 py-2.5 pl-10 rounded-lg border outline-none transition-colors"
            style={{
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg-card)",
              color: "var(--admin-text)",
            }}
          />
          <svg
            className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            style={{ color: "var(--admin-text-muted)" }}
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="mb-6 p-4 rounded-lg border" style={{ background: "var(--admin-error-light)", borderColor: "var(--admin-error)", color: "var(--admin-error-dark)" }}>
          {error}
        </div>
      )}

      {/* Customers Table */}
      <div
        className="rounded-xl border overflow-hidden"
        style={{
          background: "var(--admin-bg-card)",
          borderColor: "var(--admin-border)",
          boxShadow: "var(--admin-shadow-sm)",
        }}
      >
        {loading ? (
          <div className="p-12 text-center">
            <div
              className="w-8 h-8 border-4 rounded-full animate-spin mx-auto"
              style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }}
            />
            <p className="mt-4 text-sm" style={{ color: "var(--admin-text-muted)" }}>
              Loading customers...
            </p>
          </div>
        ) : customers.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-lg font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>
              No customers found
            </p>
            {search && (
              <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                Try adjusting your search query
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b" style={{ borderColor: "var(--admin-border)" }}>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                      Customer
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                      Contact
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                      Orders
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                      Total Spent
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                      Joined
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
                  {customers.map((customer) => (
                    <tr
                      key={customer.id}
                      className="hover:bg-opacity-50 transition-colors"
                      style={{ background: "transparent" }}
                    >
                      <td className="px-6 py-4">
                        <Link
                          href={`/dashboard/customers/${customer.id}`}
                          className="font-medium hover:underline"
                          style={{ color: "var(--admin-secondary)" }}
                        >
                          {customer.full_name || "No Name"}
                        </Link>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm" style={{ color: "var(--admin-text)" }}>
                          <div>{customer.email}</div>
                          {customer.phone && (
                            <div className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                              {customer.phone}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-medium" style={{ color: "var(--admin-text)" }}>
                          {customer.total_orders || 0}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span className="text-sm font-medium" style={{ color: "var(--admin-text)" }}>
                          {customer.total_spent ? formatCurrency(customer.total_spent) : "₹0"}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                          {formatDate(customer.created_at)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-6 py-4 border-t flex items-center justify-between" style={{ borderColor: "var(--admin-border)" }}>
                <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                  Showing {((currentPage - 1) * 50) + 1} to {Math.min(currentPage * 50, total)} of {total} customers
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: currentPage === 1 ? "transparent" : "var(--admin-bg)",
                      border: "1px solid var(--admin-border)",
                      color: "var(--admin-text)",
                    }}
                  >
                    Previous
                  </button>
                  <span className="text-sm px-4" style={{ color: "var(--admin-text-muted)" }}>
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    style={{
                      background: currentPage === totalPages ? "transparent" : "var(--admin-bg)",
                      border: "1px solid var(--admin-border)",
                      color: "var(--admin-text)",
                    }}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
