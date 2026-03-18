/**
 * Custom Hook for Orders Data Fetching
 * Optimized with memoization, debouncing, and error handling
 */

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import type { Order, Vendor, OrdersFilters, SortField, SortOrder } from "./types";

const ITEMS_PER_PAGE = 20;

interface UseOrdersOptions {
  filters: OrdersFilters;
  sortField: SortField;
  sortOrder: SortOrder;
  page: number;
}

interface UseOrdersReturn {
  orders: Order[];
  vendors: Vendor[];
  loading: boolean;
  error: string | null;
  total: number;
  totalPages: number;
  refetch: () => Promise<void>;
}

async function getAuthToken(): Promise<string | null> {
  const supabase = createBrowserClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  const { data: { session } } = await supabase.auth.getSession();
  if (userError || !user || !session?.access_token) return null;
  return session.access_token;
}

export function useOrders({ filters, sortField, sortOrder, page }: UseOrdersOptions): UseOrdersReturn {
  const [orders, setOrders] = useState<Order[]>([]);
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
        const supabase = createBrowserClient();
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user || cancelled) return;

        const response = await fetch("/api/vendors?limit=1000");

        if (!response.ok) return;

        const data = await response.json();
        if (!cancelled) {
          setVendors(data.vendors || []);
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

  // Fetch orders - use individual filter properties to avoid infinite loops
  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const supabase = createBrowserClient();
      const { data: { user }, error: userError } = await supabase.auth.getUser();
      if (userError || !user) {
        setError("Session expired. Please login again.");
        toast.error("Session expired. Please login again.");
        setLoading(false);
        return;
      }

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

      const response = await fetch(`/api/orders?${params.toString()}`);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch orders");
      }

      const data = await response.json();

      // Orders are already filtered by search at API level (for order numbers) or client-side (for customer/vendor)
      // No additional search filtering needed here
      let filteredOrders = data.orders || [];
      
      // Filter by payment status
      if (filters.paymentStatus !== "all") {
        filteredOrders = filteredOrders.filter((order: Order) => {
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

      setOrders(sortedOrders);
      setTotal(data.total || 0);
      setTotalPages(data.totalPages || 0);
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
