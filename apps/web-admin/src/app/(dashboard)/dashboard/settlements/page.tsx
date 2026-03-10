/**
 * Settlements List Page
 * View and manage all vendor settlements
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";

interface Settlement {
  id: string;
  vendor_id: string;
  settlement_period_start: string;
  settlement_period_end: string;
  total_orders: number;
  total_order_amount: number;
  total_commission: number;
  total_refunds: number;
  net_settlement_amount: number;
  settlement_status: string;
  settlement_date: string | null;
  payout_reference: string | null;
  payment_method: string | null;
  notes: string | null;
  created_at: string;
  vendor: {
    id: string;
    store_name: string;
    business_name: string | null;
    email: string;
    phone: string | null;
  };
  processed_by_user?: {
    id: string;
    full_name: string | null;
    email: string;
  } | null;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

// Settlement status badge
function SettlementStatusBadge({ status }: { status: string }) {
  const statusColors: Record<string, { bg: string; color: string }> = {
    pending: { bg: "var(--admin-warning-light)", color: "var(--admin-warning-dark)" },
    processing: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
    completed: { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" },
    failed: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
    cancelled: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
  };

  const colors = statusColors[status] || { bg: "var(--admin-bg)", color: "var(--admin-text)" };
  const displayName = status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <span
      className="px-2.5 py-1 rounded-full text-xs font-medium"
      style={{ background: colors.bg, color: colors.color }}
    >
      {displayName}
    </span>
  );
}

// Format currency
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

// Format date
function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

const ITEMS_PER_PAGE = 20;

export default function SettlementsPage() {
  const [settlements, setSettlements] = React.useState<Settlement[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [pagination, setPagination] = React.useState<Pagination>({
    page: 1,
    limit: ITEMS_PER_PAGE,
    total: 0,
    total_pages: 0,
  });

  // Filters
  const [vendorIdFilter, setVendorIdFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [startDateFilter, setStartDateFilter] = React.useState("");
  const [endDateFilter, setEndDateFilter] = React.useState("");
  const [vendors, setVendors] = React.useState<Array<{ id: string; store_name: string }>>([]);

  React.useEffect(() => {
    fetchSettlements();
    fetchVendors();
  }, [pagination.page, vendorIdFilter, statusFilter, startDateFilter, endDateFilter]);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    const { data: { session } } = await supabase.auth.getSession();
    if (userError || !user) return null;
    return session?.access_token;
  };

  const fetchVendors = async () => {
    try {
      const token = await getAuthToken();
      if (!token) return;

      const response = await fetch("/api/vendors?limit=1000", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        setVendors(data.vendors || []);
      }
    } catch (error) {
      console.error("Error fetching vendors:", error);
    }
  };

  const fetchSettlements = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
      });

      if (vendorIdFilter) params.append("vendor_id", vendorIdFilter);
      if (statusFilter) params.append("status", statusFilter);
      if (startDateFilter) params.append("start_date", startDateFilter);
      if (endDateFilter) params.append("end_date", endDateFilter);

      const response = await fetch(`/api/settlements?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to fetch settlements");
      }

      const data = await response.json();
      setSettlements(data.settlements || []);
      setPagination(data.pagination || pagination);
    } catch (error: any) {
      console.error("Error fetching settlements:", error);
      toast.error(error.message || "Failed to fetch settlements");
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = () => {
    setVendorIdFilter("");
    setStatusFilter("");
    setStartDateFilter("");
    setEndDateFilter("");
    setPagination((prev) => ({ ...prev, page: 1 }));
  };

  return (
    <div className="p-6" style={{ color: "var(--admin-text)" }}>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Settlements</h1>
        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
          Order = what was bought. Payment = Razorpay. Settlement = admin pays vendor (vendor payable). View and manage vendor settlements and payouts.
        </p>
      </div>

      {/* Filters */}
      <div className="mb-6 p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Vendor Filter */}
          <div>
            <label className="block text-sm font-medium mb-1">Vendor</label>
            <select
              value={vendorIdFilter}
              onChange={(e) => {
                setVendorIdFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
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
            <label className="block text-sm font-medium mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="processing">Processing</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Start Date Filter */}
          <div>
            <label className="block text-sm font-medium mb-1">Start Date</label>
            <input
              type="date"
              value={startDateFilter}
              onChange={(e) => {
                setStartDateFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              onClick={(e) => e.currentTarget.showPicker()}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            />
          </div>

          {/* End Date Filter */}
          <div>
            <label className="block text-sm font-medium mb-1">End Date</label>
            <input
              type="date"
              value={endDateFilter}
              onChange={(e) => {
                setEndDateFilter(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              onClick={(e) => e.currentTarget.showPicker()}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            />
          </div>
        </div>

        {/* Reset Filters Button */}
        {(vendorIdFilter || statusFilter || startDateFilter || endDateFilter) && (
          <div className="mt-4">
            <button
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-lg text-sm font-medium"
              style={{ 
                background: "var(--admin-secondary)", 
                color: "white" 
              }}
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Settlements Table */}
      {loading ? (
        <div className="text-center py-12">
          <p style={{ color: "var(--admin-text-muted)" }}>Loading settlements...</p>
        </div>
      ) : settlements.length === 0 ? (
        <div className="text-center py-12">
          <p style={{ color: "var(--admin-text-muted)" }}>No settlements found</p>
        </div>
      ) : (
        <>
          <div className="rounded-lg border overflow-hidden" style={{ borderColor: "var(--admin-border)" }}>
            <table className="w-full">
              <thead style={{ background: "var(--admin-bg-secondary)" }}>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Period
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Vendor
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Orders
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Total Amount
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Commission collected
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Vendor payable
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
                {settlements.map((settlement) => (
                  <tr key={settlement.id} className="hover:bg-opacity-50" style={{ background: "transparent" }}>
                    <td className="px-4 py-3 text-sm">
                      <div>
                        <div className="font-medium">
                          {formatDate(settlement.settlement_period_start)} - {formatDate(settlement.settlement_period_end)}
                        </div>
                        <div className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                          {formatDate(settlement.created_at)}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <div>
                        <div className="font-medium">{settlement.vendor.store_name}</div>
                        <div className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                          {settlement.vendor.email}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {settlement.total_orders}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium">
                      {formatCurrency(settlement.total_order_amount)}
                    </td>
                    <td className="px-4 py-3 text-sm" style={{ color: "var(--admin-error)" }}>
                      -{formatCurrency(settlement.total_commission)}
                    </td>
                    <td className="px-4 py-3 text-sm font-bold" style={{ color: "var(--admin-success)" }}>
                      {formatCurrency(settlement.net_settlement_amount)}
                    </td>
                    <td className="px-4 py-3">
                      <SettlementStatusBadge status={settlement.settlement_status} />
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/settlements/${settlement.id}`}
                        className="text-sm font-medium"
                        style={{ color: "var(--admin-secondary)" }}
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination.total_pages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                Showing {((pagination.page - 1) * pagination.limit) + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} entries
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
                  disabled={pagination.page === 1}
                  className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ 
                    background: pagination.page === 1 ? "var(--admin-bg-secondary)" : "var(--admin-secondary)",
                    color: pagination.page === 1 ? "var(--admin-text-muted)" : "white"
                  }}
                >
                  Previous
                </button>
                <button
                  onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
                  disabled={pagination.page >= pagination.total_pages}
                  className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ 
                    background: pagination.page >= pagination.total_pages ? "var(--admin-bg-secondary)" : "var(--admin-secondary)",
                    color: pagination.page >= pagination.total_pages ? "var(--admin-text-muted)" : "white"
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
  );
}
