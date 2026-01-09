// =====================================================
// Glanz Platform - TypeScript Enums
// =====================================================
// These enums match the database enum types
// =====================================================

/**
 * User roles in the platform
 */
export enum UserRole {
    CUSTOMER = "customer",
    VENDOR = "vendor",
    ADMIN = "admin",
}

/**
 * Vendor account status
 */
export enum VendorStatus {
    PENDING = "pending",
    ACTIVE = "active",
    SUSPENDED = "suspended",
    REJECTED = "rejected",
    INACTIVE = "inactive",
}

/**
 * Vendor subscription plans
 */
export enum SubscriptionPlan {
    BASIC = "basic",
    PRO = "pro",
    ENTERPRISE = "enterprise",
}

/**
 * Order status lifecycle
 */
export enum OrderStatus {
    PENDING = "pending",
    CONFIRMED = "confirmed",
    PROCESSING = "processing",
    SHIPPED = "shipped",
    DELIVERED = "delivered",
    CANCELLED = "cancelled",
    RETURNED = "returned",
    REFUNDED = "refunded",
}

/**
 * Payment status
 */
export enum PaymentStatus {
    PENDING = "pending",
    PROCESSING = "processing",
    COMPLETED = "completed",
    FAILED = "failed",
    REFUNDED = "refunded",
}

/**
 * Payment gateway providers
 */
export enum PaymentGateway {
    RAZORPAY = "razorpay",
    STRIPE = "stripe",
    CASH_ON_DELIVERY = "cash_on_delivery",
    BANK_TRANSFER = "bank_transfer",
}

/**
 * Address types
 */
export enum AddressType {
    HOME = "home",
    WORK = "work",
    OTHER = "other",
}

/**
 * Event types for categories
 */
export enum EventType {
    SCHOOL = "school",
    WEDDING = "wedding",
    DANCE = "dance",
    THEATRE = "theatre",
    FESTIVAL = "festival",
    FILM = "film",
    OTHER = "other",
}
