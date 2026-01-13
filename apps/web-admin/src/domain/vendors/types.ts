/**
 * Vendor Domain Types
 * Type definitions for vendor module
 */

export interface Vendor {
  id: string;
  store_name: string;
  business_name: string;
  email: string;
  phone: string;
  status: string;
  city: string;
  state: string;
  subscription_plan?: string;
  subscription_end_date?: string | null;
}

export interface PendingOrder {
  id: string;
  order_number: string;
  total_amount: number;
  commission_amount: number;
  vendor_payable: number;
  payment_method_at_order_time: string;
  status: string;
  created_at: string;
  delivered_at?: string | null;
  shipped_at?: string | null;
  is_cod: boolean;
  settlement_amount: number;
  display_amount: number;
}

export interface VendorOrder {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  discount_amount: number;
  commission_amount: number;
  vendor_payable: number;
  commission_rate: number | null;
  settlement_id: string | null;
  settlement_status: string | null;
  payment_method_at_order_time: string | null;
  plan_at_order_time: string | null;
  created_at: string;
  updated_at: string;
  delivered_at?: string | null;
  shipped_at?: string | null;
  is_cod: boolean;
  items_count: number;
  payment_status: string;
  is_paid: boolean;
  is_due: boolean;
  customer: {
    id: string;
    full_name: string | null;
    email: string;
    phone: string | null;
  } | null;
  payments: Array<{
    id: string;
    status: string;
    gateway: string;
    amount: number;
    transaction_id: string | null;
    paid_at: string | null;
  }>;
}

export interface FinancialSummary {
  pending: {
    vendor_owes: number;
    admin_owes: number;
    orders_count: number;
    net_amount: number;
  };
  collections: {
    total_collected: number;
    current_due: number;
    transactions_count: number;
  };
  settlements: {
    total_paid_to_vendor: number;
    total_collected_from_vendor: number;
    completed_count: number;
  };
  totals: {
    vendor_owes_total: number;
    admin_owes_total: number;
    net_amount: number;
    total_given_by_vendor: number;
    total_given_by_admin: number;
  };
  summary: {
    vendor_has_paid_total: number;
    admin_has_paid_total: number;
    vendor_pending_amount: number;
    admin_pending_amount: number;
    net_balance: number;
  };
}

export type TabType = "overview" | "financial" | "orders";

export type PaymentMethod = "upi" | "cash" | "bank_transfer" | "neft" | "rtgs" | "imps" | "cheque" | "other";

export interface OrdersStatistics {
  total: number;
  pending: number;
  confirmed: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  total_revenue: number;
  pending_revenue: number;
}
