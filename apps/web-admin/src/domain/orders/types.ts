/**
 * Order Domain Types
 * Type definitions for order module
 */

export interface OrderItem {
  id: string;
  product_id: string;
  variant_id: string | null;
  product_name: string;
  variant_name: string | null;
  product_image_url: string | null;
  unit_price: number;
  quantity: number;
  total_price: number;
  is_returned: boolean;
}

export type Payment = {
  id: string;
  amount: number;
  status: string;
  gateway: string;
  gateway_payment_id: string | null;
  transaction_id: string | null;
  paid_at: string | null;
  receipt_url?: string | null;
};

// Full order detail (for detail page)
export interface Order {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  discount_amount: number;
  commission_amount: number;
  commission_rate: number | null;
  vendor_payable: number;
  plan_at_order_time: string | null;
  payment_method_at_order_time: string | null;
  settlement_status: string | null;
  settlement_id: string | null;
  payout_reference: string | null;
  shipping_address: any;
  customer_notes: string | null;
  vendor_notes: string | null;
  admin_notes: string | null;
  created_at: string;
  shipped_at: string | null;
  delivered_at: string | null;
  tracking_number: string | null;
  tracking_url: string | null;
  courier_partner_name: string | null;
  awb_id: string | null;
  courier_notes: string | null;
  weight: number | null;
  applied_coupon_id?: string | null;
  coupon?: {
    id: string;
    code: string;
    name: string;
    discount_value: number;
    discount_type: string;
  } | null;
  delivery_station: string | null;
  sector: string | null;
  sort_zone: string | null;
  label_size: string | null;
  vendor: {
    id: string;
    store_name: string;
    business_name: string;
    email: string;
    phone: string;
    subscription_plan: string;
    subscription_status: string | null;
  };
  customer: {
    id: string;
    full_name: string;
    email: string;
    phone: string;
  };
  settlement: {
    id: string;
    settlement_period_start?: string | null;
    settlement_period_end?: string | null;
    settlement_status: string;
    net_settlement_amount: number;
  } | null;
  items: OrderItem[];
  payments: Payment[];
}

// Order list item (simplified for list view)
export interface OrderListItem {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  commission_amount: number;
  vendor_payable: number;
  settlement_status: string | null;
  applied_coupon_id?: string | null;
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
