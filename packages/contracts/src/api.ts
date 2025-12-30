// =====================================================
// Glanz Platform - API Request/Response Types
// =====================================================
// Types for API endpoints and data transfer objects
// =====================================================

import {
    UserRole,
    VendorStatus,
    SubscriptionPlan,
    OrderStatus,
    PaymentStatus,
    PaymentGateway,
    AddressType,
    EventType,
} from "./enums";

import { User, Vendor, Product, ProductVariant, Order, OrderItem, Payment, Review, Address, Category } from "./database";

// =====================================================
// AUTHENTICATION
// =====================================================

export interface SignUpRequest {
    email: string;
    password: string;
    full_name?: string;
    phone?: string;
    role?: UserRole;
}

export interface SignInRequest {
    email: string;
    password: string;
}

export interface SignInResponse {
    user: User;
    access_token: string;
    refresh_token: string;
}

export interface PhoneOTPRequest {
    phone: string;
}

export interface VerifyOTPRequest {
    phone: string;
    otp: string;
}

// =====================================================
// PRODUCTS
// =====================================================

export interface CreateProductRequest {
    name: string;
    description?: string;
    short_description?: string;
    category_id?: string;
    base_price: number;
    compare_at_price?: number;
    primary_image_url?: string;
    image_urls?: string[];
    gender?: string[];
    age_group?: string[];
    theme?: string[];
    tags?: string[];
    track_inventory?: boolean;
    total_stock?: number;
    low_stock_threshold?: number;
    variants?: CreateProductVariantRequest[];
}

export interface CreateProductVariantRequest {
    sku?: string;
    name?: string;
    size?: string;
    color?: string;
    style?: string;
    material?: string;
    price: number;
    compare_at_price?: number;
    stock_quantity: number;
    image_url?: string;
}

export interface UpdateProductRequest extends Partial<CreateProductRequest> {
    id: string;
}

export interface ProductListQuery {
    vendor_id?: string;
    category_id?: string;
    event_type?: EventType;
    gender?: string[];
    age_group?: string[];
    min_price?: number;
    max_price?: number;
    search?: string;
    is_featured?: boolean;
    is_active?: boolean;
    page?: number;
    limit?: number;
    sort_by?: "created_at" | "price" | "rating" | "popularity";
    sort_order?: "asc" | "desc";
}

export interface ProductListResponse {
    products: Product[];
    total: number;
    page: number;
    limit: number;
    total_pages: number;
}

// =====================================================
// ORDERS
// =====================================================

export interface CreateOrderRequest {
    vendor_id: string;
    items: CreateOrderItemRequest[];
    shipping_address_id: string;
    customer_notes?: string;
    payment_method?: PaymentGateway;
}

export interface CreateOrderItemRequest {
    product_id: string;
    variant_id?: string;
    quantity: number;
}

export interface UpdateOrderStatusRequest {
    order_id: string;
    status: OrderStatus;
    tracking_number?: string;
    tracking_url?: string;
    notes?: string;
}

export interface OrderListQuery {
    customer_id?: string;
    vendor_id?: string;
    status?: OrderStatus;
    page?: number;
    limit?: number;
    sort_by?: "created_at" | "total_amount";
    sort_order?: "asc" | "desc";
}

export interface OrderListResponse {
    orders: Order[];
    total: number;
    page: number;
    limit: number;
    total_pages: number;
}

// =====================================================
// PAYMENTS
// =====================================================

export interface CreatePaymentRequest {
    order_id: string;
    amount: number;
    gateway: PaymentGateway;
}

export interface PaymentResponse {
    payment: Payment;
    payment_url?: string; // For redirect-based gateways
    payment_intent_id?: string; // For Stripe
    order_id?: string; // For Razorpay
}

export interface VerifyPaymentRequest {
    payment_id: string;
    gateway_payment_id: string;
    gateway_signature?: string;
}

// =====================================================
// VENDORS
// =====================================================

export interface CreateVendorRequest {
    store_name: string;
    description?: string;
    business_name?: string;
    gst_number?: string;
    pan_number?: string;
    email?: string;
    phone?: string;
    address_line1?: string;
    address_line2?: string;
    city?: string;
    state?: string;
    pincode?: string;
    bank_account_number?: string;
    bank_ifsc_code?: string;
    bank_account_holder_name?: string;
    bank_name?: string;
}

export interface UpdateVendorRequest extends Partial<CreateVendorRequest> {
    id: string;
}

export interface ApproveVendorRequest {
    vendor_id: string;
    status: VendorStatus;
    notes?: string;
}

// =====================================================
// REVIEWS
// =====================================================

export interface CreateReviewRequest {
    product_id: string;
    order_id: string;
    rating: number;
    title?: string;
    comment?: string;
    images?: string[];
}

export interface UpdateReviewRequest {
    review_id: string;
    rating?: number;
    title?: string;
    comment?: string;
}

export interface VendorReviewResponse {
    review_id: string;
    response: string;
}

// =====================================================
// ADDRESSES
// =====================================================

export interface CreateAddressRequest {
    type: AddressType;
    full_name: string;
    phone: string;
    address_line1: string;
    address_line2?: string;
    landmark?: string;
    city: string;
    state: string;
    pincode: string;
    country?: string;
    is_default?: boolean;
}

export interface UpdateAddressRequest extends Partial<CreateAddressRequest> {
    id: string;
}

// =====================================================
// CATEGORIES
// =====================================================

export interface CreateCategoryRequest {
    name: string;
    description?: string;
    image_url?: string;
    parent_id?: string;
    event_type?: EventType;
}

export interface UpdateCategoryRequest extends Partial<CreateCategoryRequest> {
    id: string;
}

// =====================================================
// COMMON RESPONSE TYPES
// =====================================================

export interface ApiResponse<T> {
    data: T;
    message?: string;
    success: boolean;
}

export interface ApiError {
    message: string;
    code?: string;
    details?: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
    data: T[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        total_pages: number;
    };
}
