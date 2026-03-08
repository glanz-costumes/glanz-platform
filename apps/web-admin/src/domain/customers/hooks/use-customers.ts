/**
 * Customers List Hook
 * Business logic for fetching and managing customers list
 */

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import type { CustomerListItem } from "../types";

interface UseCustomersOptions {
  page?: number;
  limit?: number;
  search?: string;
}

interface UseCustomersReturn {
  customers: CustomerListItem[];
  loading: boolean;
  error: string | null;
  total: number;
  totalPages: number;
  refetch: () => Promise<void>;
  setPage: (page: number) => void;
  setSearch: (search: string) => void;
}

/**
 * Get authentication token
 */
async function getAuthToken(): Promise<string | null> {
  const supabase = createBrowserClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  const { data: { session } } = await supabase.auth.getSession();
  if (userError || !user || !session?.access_token) return null;
  return session?.access_token || null;
}

/**
 * Fetch customers from API
 */
async function fetchCustomersData(
  page: number,
  limit: number,
  search: string,
  token: string
): Promise<{ customers: CustomerListItem[]; total: number; totalPages: number }> {
  const params = new URLSearchParams({
    page: page.toString(),
    limit: limit.toString(),
  });

  if (search) {
    params.append("search", search);
  }

  const response = await fetch(`/api/customers?${params.toString()}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || "Failed to fetch customers");
  }

  const data = await response.json();
  return {
    customers: data.customers || [],
    total: data.total || 0,
    totalPages: data.totalPages || 1,
  };
}

/**
 * Custom hook for customers list page
 */
export function useCustomers({
  page: initialPage = 1,
  limit = 50,
  search: initialSearch = "",
}: UseCustomersOptions = {}): UseCustomersReturn {
  const [customers, setCustomers] = useState<CustomerListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [currentSearch, setCurrentSearch] = useState(initialSearch);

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

      const data = await fetchCustomersData(currentPage, limit, currentSearch, token);

      setCustomers(data.customers);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err: any) {
      const errorMessage = err.message || "Failed to load customers";
      console.error("Error fetching customers:", err);
      setError(errorMessage);
      toast.error("Failed to load customers", { description: errorMessage });
    } finally {
      setLoading(false);
    }
  }, [currentPage, limit, currentSearch]);

  // Debounced search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchData();
    }, 300);

    return () => clearTimeout(timer);
  }, [fetchData]);

  const handleSetPage = useCallback((page: number) => {
    setCurrentPage(page);
  }, []);

  const handleSetSearch = useCallback((search: string) => {
    setCurrentSearch(search);
    setCurrentPage(1); // Reset to first page on search
  }, []);

  return {
    customers,
    loading,
    error,
    total,
    totalPages,
    refetch: fetchData,
    setPage: handleSetPage,
    setSearch: handleSetSearch,
  };
}
