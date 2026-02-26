/**
 * @glanz/supabase-client
 *
 * Type-safe Supabase client package for Glanz Platform
 *
 * Provides:
 * - Client initialization (browser & server)
 * - Authentication helpers
 * - Type-safe query helpers
 * - Error handling utilities
 */

// Client initialization
export { createBrowserClient, createServerClient, createClient, createAdminClient } from "./client";

// Authentication helpers
export {
    signUp,
    signIn,
    signInWithOAuth,
    signInWithOTP,
    verifyOTP,
    signOut,
    getSession,
    getUser,
    updateUser,
    resetPassword,
} from "./auth";

// Query helpers - Categories
export {
    getCategories,
    getCategoryBySlug,
    getCategoryById,
    getCategoryTree,
    getCategoriesByEventType,
    getTopCategories,
    getSubcategories,
} from "./queries/categories";

// Query helpers - Products
export {
    getProducts,
    getProductById,
    getProductBySlug,
    getProductsByCategory,
    searchProducts,
    getFeaturedProducts,
    getProductVariants,
    type ProductFilters,
} from "./queries/products";

// Query helpers - Orders
export {
    getOrders,
    getOrderById,
    getOrderItems,
    createOrder,
    updateOrderStatus,
    getVendorOrders,
    getUserOrderItems,
    getOrderDetails,
    getOrderCustomerEmail,
} from "./queries/orders";

// Query helpers - Vendors
export { getVendors, getVendorById, getVendorBySlug, getVendorByUserId, getVendorProducts } from "./queries/vendors";

// Query helpers - Users
export { getUserProfile, updateUserProfile, getUserAddresses, getUserAddressById } from "./queries/users";

// Error handling
export { handleSupabaseError, formatSupabaseError, isSupabaseError, isAuthError, getErrorDetails } from "./errors";

// Storage utilities
export { deleteFileFromUrl, deleteFilesFromUrls } from "./storage";

// Types
export * from "./types";
