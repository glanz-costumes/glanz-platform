// =====================================================
// Glanz Platform - Database Types
// =====================================================
// TypeScript types matching the database schema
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

/**
 * Base database entity with common fields
 */
export interface BaseEntity {
    id: string;
    created_at: string;
    updated_at: string;
}

/**
 * User profile (extends Supabase auth.users)
 */
export interface User extends BaseEntity {
    email: string;
    phone?: string | null;
    full_name?: string | null;
    avatar_url?: string | null;
    role: UserRole;
    is_email_verified: boolean;
    is_phone_verified: boolean;
}

/**
 * Vendor store information
 */
export interface Vendor extends BaseEntity {
    user_id: string;
    store_name: string;
    store_slug: string;
    description?: string | null;
    logo_url?: string | null;
    banner_url?: string | null;
    status: VendorStatus;
    subscription_plan: SubscriptionPlan;
    subscription_expires_at?: string | null;

    // Business details
    business_name?: string | null;
    gst_number?: string | null;
    pan_number?: string | null;

    // Contact
    email?: string | null;
    phone?: string | null;
    alternate_phone?: string | null;

    // Address
    address_line1?: string | null;
    address_line2?: string | null;
    city?: string | null;
    state?: string | null;
    pincode?: string | null;
    country: string;

    // Bank details
    bank_account_number?: string | null;
    bank_ifsc_code?: string | null;
    bank_account_holder_name?: string | null;
    bank_name?: string | null;

    // Metrics
    total_products: number;
    total_orders: number;
    total_revenue: number;
    rating_average: number;
    rating_count: number;

    // Metadata
    approved_at?: string | null;
    approved_by?: string | null;
}

/**
 * Vendor team member
 */
export interface VendorMember extends BaseEntity {
    vendor_id: string;
    user_id: string;
    role: "owner" | "admin" | "member";
    permissions: Record<string, unknown>;
}

/**
 * Product category
 */
export interface Category extends BaseEntity {
    name: string;
    slug: string;
    description?: string | null;
    image_url?: string | null;
    parent_id?: string | null;
    event_type?: EventType | null;
    is_active: boolean;
    is_deleted: boolean;
}

/**
 * Product with full details
 */
export interface Product extends BaseEntity {
    vendor_id: string;
    category_id?: string | null;

    // Product details
    name: string;
    slug: string;
    description?: string | null;
    short_description?: string | null;

    // Pricing
    base_price: number;
    compare_at_price?: number | null;

    // Media
    primary_image_url?: string | null;
    image_urls: string[];

    // Attributes
    gender: string[]; // ['male', 'female', 'unisex']
    age_group: string[]; // ['child', 'teen', 'adult']
    theme: string[];
    tags: string[];

    // Inventory
    track_inventory: boolean;
    total_stock: number;
    low_stock_threshold: number;
    listing_mode: "single" | "split_by_color";
    material?: string | null;
    style?: string | null;

    // Status
    is_active: boolean;
    is_featured: boolean;
    featured_until?: string | null;

    // SEO
    meta_title?: string | null;
    meta_description?: string | null;

    // Metrics
    view_count: number;
    order_count: number;
    rating_average: number;
    rating_count: number;

    // Joined data (optional)
    product_colors?: ProductColor[];
    product_sizes?: ProductSize[];
    categories?: { name: string; slug: string };
}

/**
 * Product variant (size, color, style)
 */
export interface ProductVariant extends BaseEntity {
    product_id: string;
    sku?: string | null;
    name?: string | null;
    size?: string | null;
    color?: string | null;
    style?: string | null;
    material?: string | null;

    // Pricing
    price: number;
    compare_at_price?: number | null;

    // Inventory
    stock_quantity: number;
    is_available: boolean;

    // Media
    image_url?: string | null;

    // Foreign Keys to normalized tables
    color_id?: string | null;
    size_id?: string | null;

    // Pricing overrides
    price_override?: number | null;
    low_stock_threshold?: number | null;

    // Joined data (optional)
    color_details?: { id: string; color_name: string; color_slug: string };
    size_details?: { id: string; size_name: string };
}

/**
 * Product color entity
 */
export interface ProductColor extends BaseEntity {
    product_id: string;
    color_name: string;
    color_slug: string;
    is_active: boolean;
    images?: ProductColorImage[];
}

/**
 * Product color image
 */
export interface ProductColorImage extends BaseEntity {
    color_id: string;
    image_url: string;
    sort_order: number;
}

/**
 * Product size entity
 */
export interface ProductSize extends BaseEntity {
    product_id: string;
    size_name: string;
    sort_order: number;
}

/**
 * Inventory log entry
 */
export interface InventoryLog extends BaseEntity {
    vendor_id: string;
    product_id: string;
    variant_id: string;
    change_amount: number;
    new_quantity: number;
    change_type: "initial" | "order" | "return" | "manual_adjustment" | "restock";
    reason?: string | null;
    reference_id?: string | null; // e.g., order_id
}

/**
 * User address
 */
export interface Address extends BaseEntity {
    user_id: string;
    type: AddressType;

    // Address details
    full_name: string;
    phone: string;
    address_line1: string;
    address_line2?: string | null;
    landmark?: string | null;
    city: string;
    state: string;
    pincode: string;
    country: string;

    // Metadata
    is_default: boolean;
    is_active: boolean;
}

/**
 * Customer order
 */
export interface Order extends BaseEntity {
    order_number: string;
    customer_id: string;
    vendor_id: string;

    // Order details
    status: OrderStatus;
    total_amount: number;
    subtotal: number;
    tax_amount: number;
    shipping_amount: number;
    discount_amount: number;
    commission_amount: number;

    // Shipping
    shipping_address_id?: string | null;
    shipping_address: Record<string, unknown> | null;

    // Delivery
    estimated_delivery_date?: string | null;
    shipped_at?: string | null;
    delivered_at?: string | null;
    tracking_number?: string | null;
    tracking_url?: string | null;
    courier_partner_name?: string | null;
    awb_id?: string | null;
    courier_notes?: string | null;

    // Notes
    customer_notes?: string | null;
    vendor_notes?: string | null;
    admin_notes?: string | null;

    // Rewards/Coupons
    applied_coupon_id?: string | null;
    coupon?: Coupon | null;
}

/**
 * Coupon/Reward entity
 */
export interface Coupon extends BaseEntity {
    code: string;
    name: string;
    discount_type: "percentage" | "fixed_amount" | "free_shipping";
    discount_value: number;
    min_order_amount: number;
    max_discount_amount?: number | null;
    applicable_product_ids: string[];
    applicable_category_ids: string[];
    applicable_vendor_ids: string[];
    max_uses_per_user: number;
    total_max_uses?: number | null;
    usage_count: number;
    starts_at: string;
    expires_at?: string | null;
    is_active: boolean;
}

/**
 * Order line item
 */
export interface OrderItem extends BaseEntity {
    order_id: string;
    product_id: string;
    variant_id?: string | null;

    // Item details (snapshot)
    product_name: string;
    variant_name?: string | null;
    product_image_url?: string | null;

    // Pricing
    unit_price: number;
    quantity: number;
    total_price: number;

    // Status
    is_returned: boolean;
    returned_at?: string | null;
    return_reason?: string | null;
}

/**
 * Payment record
 */
export interface Payment extends BaseEntity {
    order_id: string;
    amount: number;
    status: PaymentStatus;
    gateway: PaymentGateway;

    // Gateway response
    gateway_payment_id?: string | null;
    gateway_order_id?: string | null;
    gateway_signature?: string | null;

    // Transaction
    transaction_id?: string | null;
    receipt_url?: string | null;

    // Metadata
    failure_reason?: string | null;
    refund_amount: number;
    refund_reason?: string | null;
    refunded_at?: string | null;
    paid_at?: string | null;
}

/**
 * Product review
 */
export interface Review extends BaseEntity {
    product_id: string;
    order_id?: string | null;
    customer_id: string;

    // Review content
    rating: number; // 1-5
    title?: string | null;
    comment?: string | null;
    images: string[];

    // Vendor response
    vendor_response?: string | null;
    vendor_responded_at?: string | null;

    // Moderation
    is_approved: boolean;
    is_verified_purchase: boolean;

    // Engagement
    helpful_count: number;
}

/**
 * Audit log entry
 */
export interface AuditLog extends BaseEntity {
    user_id?: string | null;
    action: string;
    resource_type: string;
    resource_id?: string | null;
    changes?: Record<string, unknown> | null;
    ip_address?: string | null;
    user_agent?: string | null;
    metadata: Record<string, unknown>;
}

// =====================================================
// Database Table Names (for type-safe queries)
// =====================================================

export const DatabaseTables = {
    USERS: "users",
    VENDORS: "vendors",
    VENDOR_MEMBERS: "vendor_members",
    CATEGORIES: "categories",
    PRODUCTS: "products",
    PRODUCT_VARIANTS: "product_variants",
    ADDRESSES: "addresses",
    ORDERS: "orders",
    ORDER_ITEMS: "order_items",
    PAYMENTS: "payments",
    REVIEWS: "reviews",
    AUDIT_LOGS: "audit_logs",
    PRODUCT_COLORS: "product_colors",
    PRODUCT_COLOR_IMAGES: "product_color_images",
    PRODUCT_SIZES: "product_sizes",
    INVENTORY_LOGS: "inventory_logs",
} as const;

export type DatabaseTableName = (typeof DatabaseTables)[keyof typeof DatabaseTables];
