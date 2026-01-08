/**
 * Type Exports
 *
 * Re-exports types from @glanz/contracts and Supabase for convenience
 */

// Re-export all types from contracts
export type {
    // Database types
    User,
    Vendor,
    Product,
    ProductVariant,
    Order,
    OrderItem,
    Payment,
    Review,
    Address,
    Category,
    BaseEntity,

    // Enums
    UserRole,
    VendorStatus,
    SubscriptionPlan,
    OrderStatus,
    PaymentStatus,
    PaymentGateway,
    AddressType,
    EventType,

    // API types
    SignUpRequest,
    SignInRequest,
    CreateProductRequest,
    CreateOrderRequest,
    ApiResponse,
    PaginatedResponse,
} from "@glanz/contracts";

// Re-export Supabase types
export type { SupabaseClient, User as SupabaseUser, Session, AuthResponse } from "@supabase/supabase-js";

// Note: Database type should be generated from Supabase schema
// For now, we use the table types from contracts
// In the future, generate types using: supabase gen types typescript --local > database.types.ts
