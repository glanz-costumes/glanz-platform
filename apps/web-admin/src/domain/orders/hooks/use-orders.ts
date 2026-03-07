/**
 * Orders List Hook
 * Business logic for fetching and managing orders list
 */

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import type { OrderListItem, Vendor, OrdersFilters, SortField, SortOrder } from "../types";

const ITEMS_PER_PAGE = 20;

interface UseOrdersOptions {
  filters: OrdersFilters;
  sortField: SortField;
  sortOrder: SortOrder;
  page: number;
}

interface UseOrdersReturn {
  orders: OrderListItem[];
  vendors: Vendor[];
  loading: boolean;
  error: string | null;
  total: number;
  totalPages: number;
  refetch: () => Promise<void>;
}

/**
 * Get authentication token
 */
async function getAuthToken(): Promise<string | null> {
  const supabase = createBrowserClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  const { data: { session } } = await supabase.auth.getSession();
  return (error || !user) ? null : session?.access_token || null;
}

/**
 * Fetch orders from API
 */
async function fetchOrdersData(
  filters: OrdersFilters,
  sortField: SortField,
  sortOrder: SortOrder,
  page: number,
  token: string
): Promise<{ orders: OrderListItem[]; total: number; totalPages: number }> {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: ITEMS_PER_PAGE.toString(),
  });

  if (filters.vendorId) params.append("vendorId", filters.vendorId);
  if (filters.status !== "all") params.append("status", filters.status);
  if (filters.settlementStatus !== "all") params.append("settlementStatus", filters.settlementStatus);
  if (filters.startDate) params.append("startDate", filters.startDate);
  if (filters.endDate) params.append("endDate", filters.endDate);
  if (filters.search) params.append("search", filters.search);

  const response = await fetch(`/api/orders?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to fetch orders");
  }

  const data = await response.json();
  let filteredOrders = data.orders || [];

  // Filter by payment status (client-side)
  if (filters.paymentStatus !== "all") {
    filteredOrders = filteredOrders.filter((order: OrderListItem) => {
      const primaryPayment = order.payments?.[0];
      if (!primaryPayment) {
        return filters.paymentStatus === "unpaid" || filters.paymentStatus === "pending";
      }

      if (filters.paymentStatus === "paid") {
        return primaryPayment.status === "completed";
      } else if (filters.paymentStatus === "unpaid") {
        return primaryPayment.status === "pending" || !primaryPayment.status;
      } else {
        return primaryPayment.status === filters.paymentStatus;
      }
    });
  }

  // Sort orders client-side
  let sortedOrders = filteredOrders;
  const sortMultiplier = sortOrder === "asc" ? 1 : -1;

  switch (sortField) {
    case "vendor":
      sortedOrders = [...sortedOrders].sort((a, b) =>
        a.vendor.store_name.localeCompare(b.vendor.store_name) * sortMultiplier
      );
      break;
    case "total_amount":
      sortedOrders = [...sortedOrders].sort((a, b) =>
        (a.total_amount - b.total_amount) * sortMultiplier
      );
      break;
    case "status":
      sortedOrders = [...sortedOrders].sort((a, b) =>
        a.status.localeCompare(b.status) * sortMultiplier
      );
      break;
    case "created_at":
    default:
      sortedOrders = [...sortedOrders].sort((a, b) =>
        (new Date(a.created_at).getTime() - new Date(b.created_at).getTime()) * sortMultiplier
      );
      break;
  }

  return {
    orders: sortedOrders,
    total: data.total || 0,
    totalPages: data.totalPages || 0,
  };
}

/**
 * Fetch vendors for filter dropdown
 */
async function fetchVendorsData(token: string): Promise<Vendor[]> {
  const response = await fetch("/api/vendors?limit=1000", {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    return [];
  }

  const data = await response.json();
  return data.vendors || [];
}

/**
 * Custom hook for orders list page
 */
export function useOrders({ filters, sortField, sortOrder, page }: UseOrdersOptions): UseOrdersReturn {
  const [orders, setOrders] = useState<OrderListItem[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  // Fetch vendors once (cached)
  useEffect(() => {
    let cancelled = false;

    async function fetchVendors() {
      try {
        const token = await getAuthToken();
        if (!token || cancelled) return;

        const vendorsData = await fetchVendorsData(token);
        if (!cancelled) {
          setVendors(vendorsData);
        }
      } catch (err) {
        console.error("Error fetching vendors:", err);
      }
    }

    fetchVendors();

    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch orders
  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const token = await getAuthToken();
      if (!token) {
        setError("Session expired. Please login again.");
        toast.error("Session expired. Please login again.");
        setLoading(false);
        return;
      }

      const data = await fetchOrdersData(filters, sortField, sortOrder, page, token);

      setOrders(data.orders);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Failed to fetch orders";
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [
    filters.vendorId,
    filters.status,
    filters.paymentStatus,
    filters.settlementStatus,
    filters.startDate,
    filters.endDate,
    filters.search,
    sortField,
    sortOrder,
    page,
  ]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Listen for order status updates from detail page
  useEffect(() => {
    const handleOrderUpdate = (event: Event) => {
      // Refetch orders when order status is updated on detail page
      // This ensures the list reflects the latest order status
      fetchOrders();
    };

    // Listen for custom event when order is updated on detail page
    if (typeof window !== "undefined") {
      window.addEventListener("order-status-updated", handleOrderUpdate);
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("order-status-updated", handleOrderUpdate);
      }
    };
  }, [fetchOrders]);

  return {
    orders,
    vendors,
    loading,
    error,
    total,
    totalPages,
    refetch: fetchOrders,
  };
}
