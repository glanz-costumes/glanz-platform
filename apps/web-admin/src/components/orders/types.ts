/**
 * Orders Module Types
 * Type definitions for orders list and related components
 */

export interface Order {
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

export interface Vendor {
  id: string;
  store_name: string;
}

export type SortField = "created_at" | "total_amount" | "vendor" | "status";
export type SortOrder = "asc" | "desc";

export interface OrdersFilters {
  vendorId: string;
  status: string;
  paymentStatus: string;
  settlementStatus: string;
  startDate: string;
  endDate: string;
  search: string;
}

export interface OrdersPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface OrdersState {
  orders: Order[];
  vendors: Vendor[];
  loading: boolean;
  error: string | null;
  filters: OrdersFilters;
  sortField: SortField;
  sortOrder: SortOrder;
  pagination: OrdersPagination;
}
