/**
 * Customer Domain Types
 * Type definitions for customer module
 */

export interface Address {
  id: string;
  type: string;
  full_name: string | null;
  phone: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  country: string | null;
  is_default: boolean;
  created_at: string;
}

export interface CustomerOrder {
  id: string;
  order_number: string;
  status: string;
  total_amount: number;
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  discount_amount: number;
  created_at: string;
  delivered_at: string | null;
  shipped_at: string | null;
  items_count: number;
  vendor: {
    id: string;
    store_name: string;
    business_name: string | null;
  } | null;
}

export interface Customer {
  id: string;
  email: string;
  phone: string | null;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
  total_orders: number;
  total_spent: number;
  average_order_value: number;
}

export interface CustomerDetailData {
  customer: Customer;
  addresses: Address[];
  orders: CustomerOrder[];
  ordersPagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Customer list item (simplified for list view)
export interface CustomerListItem {
  id: string;
  full_name: string | null;
  email: string;
  phone: string | null;
  created_at: string;
  total_orders?: number;
  total_spent?: number;
}
