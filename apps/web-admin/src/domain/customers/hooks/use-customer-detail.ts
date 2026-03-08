/**
 * Customer Detail Hook
 * Business logic for fetching and managing customer detail data
 */

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import type { Customer, Address, CustomerOrder, CustomerDetailData } from "../types";

interface UseCustomerDetailOptions {
  customerId: string;
  ordersPage?: number;
  ordersLimit?: number;
}

interface UseCustomerDetailReturn {
  customer: Customer | null;
  addresses: Address[];
  orders: CustomerOrder[];
  loading: boolean;
  error: string | null;
  ordersPagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  refetch: () => Promise<void>;
  setOrdersPage: (page: number) => void;
}

/**
 * Get authentication token
 */
async function getAuthToken(): Promise<string | null> {
  const supabase = createBrowserClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  const { data: { session } } = await supabase.auth.getSession();
  if (userError || !user || !session?.access_token) return null;
  return session?.access_token || null; // Added this line back to ensure a return value
}

/**
 * Fetch customer detail data from API
 */
async function fetchCustomerDetailData(
  customerId: string,
  ordersPage: number,
  ordersLimit: number,
  token: string
): Promise<CustomerDetailData> {
  const params = new URLSearchParams({
    ordersPage: ordersPage.toString(),
    ordersLimit: ordersLimit.toString(),
  });

  const response = await fetch(`/api/customers/${customerId}?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    // Get detailed error message from API response
    let errorMessage = "Failed to fetch customer data";
    try {
      const errorData = await response.json();
      errorMessage = errorData.error || errorMessage;
      if (errorData.details && process.env.NODE_ENV === "development") {
        console.error("API Error Details:", errorData.details);
      }
    } catch (e) {
      // If response is not JSON, use status text
      errorMessage = response.statusText || errorMessage;
    }

    if (response.status === 404) {
      throw new Error("Customer not found");
    }

    throw new Error(errorMessage);
  }

  const data = await response.json();
  return {
    customer: data.customer,
    addresses: data.addresses || [],
    orders: data.orders || [],
    ordersPagination: data.ordersPagination || {
      page: ordersPage,
      limit: ordersLimit,
      total: 0,
      totalPages: 1,
    },
  };
}

/**
 * Custom hook for customer detail page
 */
export function useCustomerDetail({
  customerId,
  ordersPage = 1,
  ordersLimit = 50,
}: UseCustomerDetailOptions): UseCustomerDetailReturn {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentOrdersPage, setCurrentOrdersPage] = useState(ordersPage);
  const [ordersPagination, setOrdersPagination] = useState({
    page: ordersPage,
    limit: ordersLimit,
    total: 0,
    totalPages: 1,
  });

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        setError("Session expired. Please login again.");
        setLoading(false);
        return;
      }

      // GUARD: If customerId is "new", do not fetch details
      if (customerId === "new") {
        setLoading(false);
        return;
      }

      const data = await fetchCustomerDetailData(customerId, currentOrdersPage, ordersLimit, token);

      setCustomer(data.customer);
      setAddresses(data.addresses);
      setOrders(data.orders);
      setOrdersPagination(data.ordersPagination);
    } catch (err: any) {
      const errorMessage = err.message || "Failed to load customer data";
      console.error("Error fetching customer:", err);
      setError(errorMessage);
      toast.error("Failed to load customer data", { description: errorMessage });

      // Redirect if customer not found
      if (errorMessage === "Customer not found") {
        router.push("/dashboard/customers");
      }
    } finally {
      setLoading(false);
    }
  }, [customerId, currentOrdersPage, ordersLimit, router]);

  useEffect(() => {
    if (customerId) {
      fetchData();
    }
  }, [customerId, fetchData]);

  const handleSetOrdersPage = useCallback((page: number) => {
    setCurrentOrdersPage(page);
  }, []);

  return {
    customer,
    addresses,
    orders,
    loading,
    error,
    ordersPagination,
    refetch: fetchData,
    setOrdersPage: handleSetOrdersPage,
  };
}
