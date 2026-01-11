/**
 * Orders List Page
 * View and manage all platform orders from all vendors
 * Includes filtering, sorting, and Razorpay payment verification
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";

interface Order {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  commission_amount: number;
  vendor_payable: number;
  settlement_status: string | null;
  created_at: string;
  vendor: {
    id: string;
    store_name: string;
    email: string;
    phone: string;
  };
  customer: {
    id: string;
    full_name: string;
    email: string;
    phone: string;
  };
  payments: Array<{
    id: string;
    amount: number;
    status: string;
    gateway: string;
    gateway_payment_id: string | null;
    transaction_id: string | null;
    paid_at: string | null;
  }>;
  items_count: number;
}

interface Vendor {
  id: string;
  store_name: string;
}

// Order status badge
function OrderStatusBadge({ status }: { status: string }) {
  const statusColors: Record<string, { bg: string; color: string }> = {
    pending: { bg: "var(--admin-warning-light)", color: "var(--admin-warning-dark)" },
    placed: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
    confirmed: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
    processing: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
    shipped: { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" },
    delivered: { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" },
    cancelled: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
    returned: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
    refunded: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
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

// Payment status badge
function PaymentStatusBadge({ payment }: { payment: Order["payments"][0] | null }) {
  if (!payment) {
    return (
      <span
        className="px-2 py-1 rounded text-xs font-medium"
        style={{ background: "var(--admin-bg-secondary)", color: "var(--admin-text-muted)" }}
      >
        No Payment
      </span>
    );
  }

  const statusColors: Record<string, { bg: string; color: string }> = {
    completed: { bg: "var(--admin-success-light)", color: "var(--admin-success-dark)" },
    pending: { bg: "var(--admin-warning-light)", color: "var(--admin-warning-dark)" },
    processing: { bg: "var(--admin-info-light)", color: "var(--admin-info-dark)" },
    failed: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
    refunded: { bg: "var(--admin-error-light)", color: "var(--admin-error-dark)" },
  };

  const colors = statusColors[payment.status] || { bg: "var(--admin-bg)", color: "var(--admin-text)" };
  const displayName = payment.status.charAt(0).toUpperCase() + payment.status.slice(1);

  return (
    <div className="flex flex-col gap-1">
      <span
        className="px-2 py-1 rounded text-xs font-medium w-fit"
        style={{ background: colors.bg, color: colors.color }}
      >
        {displayName}
      </span>
      {payment.gateway === "razorpay" && payment.gateway_payment_id && (
        <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
          Razorpay
        </span>
      )}
      {payment.gateway === "cash_on_delivery" && (
        <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
          COD
        </span>
      )}
    </div>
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
    hour: "2-digit",
    minute: "2-digit",
  });
}

const ITEMS_PER_PAGE = 20;

type SortField = "created_at" | "total_amount" | "vendor" | "status";
type SortOrder = "asc" | "desc";

export default function OrdersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [orders, setOrders] = React.useState<Order[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [vendors, setVendors] = React.useState<Vendor[]>([]);
  
  // Filters
  const [vendorIdFilter, setVendorIdFilter] = React.useState(searchParams.get("vendorId") || "");
  const [statusFilter, setStatusFilter] = React.useState(searchParams.get("status") || "all");
  const [paymentStatusFilter, setPaymentStatusFilter] = React.useState(searchParams.get("paymentStatus") || "all");
  const [settlementStatusFilter, setSettlementStatusFilter] = React.useState(searchParams.get("settlementStatus") || "all");
  const [startDateFilter, setStartDateFilter] = React.useState(searchParams.get("startDate") || "");
  const [endDateFilter, setEndDateFilter] = React.useState(searchParams.get("endDate") || "");
  const [searchQuery, setSearchQuery] = React.useState(searchParams.get("search") || "");
  
  // Sorting
  const [sortField, setSortField] = React.useState<SortField>(searchParams.get("sortBy") as SortField || "created_at");
  const [sortOrder, setSortOrder] = React.useState<SortOrder>(searchParams.get("sortOrder") as SortOrder || "desc");
  
  // Pagination
  const [page, setPage] = React.useState(parseInt(searchParams.get("page") || "1"));
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(0);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  // Fetch vendors for filter dropdown
  React.useEffect(() => {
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

    fetchVendors();
  }, []);

  // Fetch orders
  const fetchOrders = React.useCallback(async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const params = new URLSearchParams({
        page: page.toString(),
        limit: ITEMS_PER_PAGE.toString(),
      });

      if (vendorIdFilter) params.append("vendorId", vendorIdFilter);
      if (statusFilter !== "all") params.append("status", statusFilter);
      // Payment status filtering is done client-side (nested relationship)
      if (settlementStatusFilter !== "all") params.append("settlementStatus", settlementStatusFilter);
      if (startDateFilter) params.append("startDate", startDateFilter);
      if (endDateFilter) params.append("endDate", endDateFilter);
      if (searchQuery) params.append("search", searchQuery);

      const response = await fetch(`/api/orders?${params.toString()}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to fetch orders");
      }

      const data = await response.json();
      
      // Filter by payment status client-side (since it's a nested relationship)
      let filteredOrders = data.orders || [];
      if (paymentStatusFilter !== "all") {
        filteredOrders = filteredOrders.filter((order: Order) => {
          const primaryPayment = order.payments?.[0];
          if (!primaryPayment) {
            return paymentStatusFilter === "unpaid" || paymentStatusFilter === "pending";
          }
          
          if (paymentStatusFilter === "paid") {
            return primaryPayment.status === "completed";
          } else if (paymentStatusFilter === "unpaid") {
            return primaryPayment.status === "pending" || !primaryPayment.status;
          } else {
            return primaryPayment.status === paymentStatusFilter;
          }
        });
      }
      
      // Sort orders client-side
      let sortedOrders = filteredOrders;
      if (sortField === "vendor") {
        sortedOrders = [...sortedOrders].sort((a, b) => {
          const comparison = a.vendor.store_name.localeCompare(b.vendor.store_name);
          return sortOrder === "asc" ? comparison : -comparison;
        });
      } else if (sortField === "total_amount") {
        sortedOrders = [...sortedOrders].sort((a, b) => {
          const comparison = a.total_amount - b.total_amount;
          return sortOrder === "asc" ? comparison : -comparison;
        });
      } else if (sortField === "status") {
        sortedOrders = [...sortedOrders].sort((a, b) => {
          const comparison = a.status.localeCompare(b.status);
          return sortOrder === "asc" ? comparison : -comparison;
        });
      } else if (sortField === "created_at") {
        sortedOrders = [...sortedOrders].sort((a, b) => {
          const comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          return sortOrder === "asc" ? comparison : -comparison;
        });
      }

      setOrders(sortedOrders);
      // Note: Total count doesn't account for payment status filter (client-side filtering)
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 0);

      // Update URL params
      const newParams = new URLSearchParams(params);
      newParams.set("sortBy", sortField);
      newParams.set("sortOrder", sortOrder);
      router.replace(`/dashboard/orders?${newParams.toString()}`, { scroll: false });
    } catch (error: any) {
      console.error("Error fetching orders:", error);
      toast.error(error.message || "Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  }, [
    page,
    vendorIdFilter,
    statusFilter,
    paymentStatusFilter,
    settlementStatusFilter,
    startDateFilter,
    endDateFilter,
    searchQuery,
    sortField,
    sortOrder,
    router,
  ]);

  React.useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleResetFilters = () => {
    setVendorIdFilter("");
    setStatusFilter("all");
    setPaymentStatusFilter("all");
    setSettlementStatusFilter("all");
    setStartDateFilter("");
    setEndDateFilter("");
    setSearchQuery("");
    setSortField("created_at");
    setSortOrder("desc");
    setPage(1);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
    setPage(1);
  };

  const hasActiveFilters =
    vendorIdFilter ||
    statusFilter !== "all" ||
    paymentStatusFilter !== "all" ||
    settlementStatusFilter !== "all" ||
    startDateFilter ||
    endDateFilter ||
    searchQuery;

  return (
    <div className="p-6" style={{ color: "var(--admin-text)" }}>
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold mb-2">Orders</h1>
          <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
            View and manage all platform orders
          </p>
        </div>
        <Link
          href="/dashboard/orders/new"
          className="px-4 py-2 rounded-lg text-sm font-medium text-white"
          style={{ background: "var(--admin-secondary)" }}
        >
          + Create Order
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-6 p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          {/* Search */}
          <div className="lg:col-span-2">
            <label className="block text-sm font-medium mb-1">Search</label>
            <input
              type="text"
              placeholder="Order number, customer name, vendor name..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            />
          </div>

          {/* Vendor Filter */}
          <div>
            <label className="block text-sm font-medium mb-1">Vendor</label>
            <select
              value={vendorIdFilter}
              onChange={(e) => {
                setVendorIdFilter(e.target.value);
                setPage(1);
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
            <label className="block text-sm font-medium mb-1">Order Status</label>
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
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
            <label className="block text-sm font-medium mb-1">Payment Status</label>
            <select
              value={paymentStatusFilter}
              onChange={(e) => {
                setPaymentStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            >
              <option value="all">All Payments</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>

          {/* Settlement Status Filter */}
          <div>
            <label className="block text-sm font-medium mb-1">Settlement Status</label>
            <select
              value={settlementStatusFilter}
              onChange={(e) => {
                setSettlementStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            >
              <option value="all">All Settlements</option>
              <option value="pending">Pending</option>
              <option value="settled">Settled</option>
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
                setPage(1);
              }}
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
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            />
          </div>
        </div>

        {/* Reset Filters Button */}
        {hasActiveFilters && (
          <div className="mt-4">
            <button
              onClick={handleResetFilters}
              className="px-4 py-2 rounded-lg text-sm font-medium"
              style={{
                background: "var(--admin-secondary)",
                color: "white",
              }}
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>

      {/* Orders Table */}
      {loading ? (
        <div className="text-center py-12">
          <p style={{ color: "var(--admin-text-muted)" }}>Loading orders...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-12">
          <p style={{ color: "var(--admin-text-muted)" }}>No orders found</p>
        </div>
      ) : (
        <>
          <div className="rounded-lg border overflow-hidden" style={{ borderColor: "var(--admin-border)" }}>
            <table className="w-full">
              <thead style={{ background: "var(--admin-bg-secondary)" }}>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    <button
                      onClick={() => handleSort("created_at")}
                      className="flex items-center gap-1 hover:opacity-70"
                    >
                      Date
                      {sortField === "created_at" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Order Number
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    <button
                      onClick={() => handleSort("vendor")}
                      className="flex items-center gap-1 hover:opacity-70"
                    >
                      Vendor
                      {sortField === "vendor" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Customer
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    <button
                      onClick={() => handleSort("total_amount")}
                      className="flex items-center gap-1 hover:opacity-70"
                    >
                      Amount
                      {sortField === "total_amount" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    <button
                      onClick={() => handleSort("status")}
                      className="flex items-center gap-1 hover:opacity-70"
                    >
                      Status
                      {sortField === "status" && (
                        <span>{sortOrder === "asc" ? "↑" : "↓"}</span>
                      )}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Payment
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
                {orders.map((order) => {
                  const primaryPayment = order.payments?.[0] || null;
                  const isRazorpayPaid = primaryPayment?.gateway === "razorpay" && primaryPayment?.status === "completed";
                  
                  return (
                    <tr key={order.id} className="hover:bg-opacity-50" style={{ background: "transparent" }}>
                      <td className="px-4 py-3 text-sm">
                        {formatDate(order.created_at)}
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="font-medium">{order.order_number}</div>
                        <div className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                          {order.items_count} item{order.items_count !== 1 ? "s" : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="font-medium">{order.vendor.store_name}</div>
                        <div className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                          {order.vendor.email}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="font-medium">{order.customer.full_name}</div>
                        <div className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                          {order.customer.email}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm">
                        <div className="font-medium">{formatCurrency(order.total_amount)}</div>
                        {order.commission_amount > 0 && (
                          <div className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                            Commission: {formatCurrency(order.commission_amount)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-4 py-3">
                        <PaymentStatusBadge payment={primaryPayment} />
                        {isRazorpayPaid && primaryPayment?.gateway_payment_id && (
                          <div className="mt-1 flex items-center gap-1">
                            <svg className="w-3 h-3" style={{ color: "var(--admin-success)" }} fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            <span className="text-xs font-medium" style={{ color: "var(--admin-success)" }}>
                              Razorpay Paid
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/dashboard/orders/${order.id}`}
                          className="text-sm font-medium"
                          style={{ color: "var(--admin-secondary)" }}
                        >
                          View →
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                Showing {((page - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(page * ITEMS_PER_PAGE, total)} of {total} entries
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(page - 1)}
                  disabled={page === 1}
                  className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    background: page === 1 ? "var(--admin-bg-secondary)" : "var(--admin-secondary)",
                    color: page === 1 ? "var(--admin-text-muted)" : "white",
                  }}
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(page + 1)}
                  disabled={page >= totalPages}
                  className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{
                    background: page >= totalPages ? "var(--admin-bg-secondary)" : "var(--admin-secondary)",
                    color: page >= totalPages ? "var(--admin-text-muted)" : "white",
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
