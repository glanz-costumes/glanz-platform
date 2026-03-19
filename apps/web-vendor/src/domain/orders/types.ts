/**
 * Orders Domain - Type Definitions
 */

export type OrderStatus =
    | "pending"
    | "placed"
    | "confirmed"
    | "processing"
    | "shipped"
    | "delivered"
    | "cancelled"
    | "returned"
    | "refunded";

export type PaymentStatus = "pending" | "processing" | "completed" | "failed" | "refunded";

export type PaymentGateway = "razorpay" | "stripe" | "cash_on_delivery";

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
    returned_at: string | null;
    return_reason: string | null;
    created_at?: string;
}

export interface Payment {
    id: string;
    amount: number;
    status: PaymentStatus;
    gateway: PaymentGateway;
    gateway_payment_id?: string | null;
    gateway_order_id?: string | null;
    transaction_id: string | null;
    receipt_url?: string | null;
    failure_reason?: string | null;
    refund_amount?: number;
    refund_reason?: string | null;
    refunded_at?: string | null;
    paid_at: string | null;
    created_at?: string;
}

export interface OrderCustomer {
    id: string;
    full_name: string | null;
    email: string;
    phone: string | null;
    avatar_url?: string | null;
}

export interface ShippingAddress {
    id: string;
    full_name: string;
    phone: string;
    address_line1: string;
    address_line2: string | null;
    landmark: string | null;
    city: string;
    state: string;
    pincode: string;
    country: string;
}

export interface OrderWithRelations {
    id: string;
    order_number: string;
    customer_id: string;
    vendor_id: string;
    status: OrderStatus;
    total_amount: number;
    subtotal: number;
    tax_amount: number;
    shipping_amount: number;
    discount_amount: number;
    commission_amount: number;
    shipping_address_id: string | null;
    shipping_address: ShippingAddress | null;
    estimated_delivery_date: string | null;
    shipped_at: string | null;
    delivered_at: string | null;
    tracking_number: string | null;
    tracking_url: string | null;
    courier_partner_name: string | null;
    awb_id: string | null;
    courier_notes: string | null;
    weight: number | null;
    delivery_station: string | null;
    sector: string | null;
    sort_zone: string | null;
    label_size: string | null;
    invoice_number: string | null;
    invoice_url: string | null;
    customer_notes: string | null;
    vendor_notes: string | null;
    admin_notes: string | null;
    applied_coupon_id?: string | null;
    coupon?: {
        id: string;
        code: string;
        name: string;
        discount_value: number;
        discount_type: "percentage" | "fixed_amount";
    } | null;
    created_at: string;
    updated_at: string;
    order_items: OrderItem[];
    payments: Payment[];
    customer: OrderCustomer | null;
    items_count?: number;
}

export interface OrderUpdateInput {
    status?: OrderStatus;
    tracking_number?: string;
    tracking_url?: string;
    estimated_delivery_date?: string;
    vendor_notes?: string;
    shipped_at?: string;
    delivered_at?: string;
    courier_partner_name?: string;
    awb_id?: string;
    courier_notes?: string;
    weight?: number;
    delivery_station?: string;
    sector?: string;
    sort_zone?: string;
    label_size?: string;
}

export interface OrderFilters {
    status?: OrderStatus;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
    sortBy?: "created_at" | "total_amount" | "order_number";
    sortOrder?: "asc" | "desc";
}

export interface OrderListResponse {
    orders: OrderWithRelations[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}
