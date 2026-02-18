/**
 * Centralized Query Key Factory
 * 
 * Industry standard pattern for managing TanStack Query keys.
 * Ensures consistent request deduplication and predictable cache management.
 */

export const queryKeys = {
  // Auth
  auth: {
    all: ['auth'] as const,
    session: () => [...queryKeys.auth.all, 'session'] as const,
    user: (userId?: string) => [...queryKeys.auth.all, 'user', userId] as const,
  },

  // Banners
  banners: {
    all: ['banners'] as const,
    list: (type?: string) => [...queryKeys.banners.all, { type }] as const,
  },

  // Categories
  categories: {
    all: ['categories'] as const,
    list: () => [...queryKeys.categories.all, 'list'] as const,
    detail: (id: string) => [...queryKeys.categories.all, 'detail', id] as const,
  },

  // Products
  products: {
    all: ['products'] as const,
    list: (filters: Record<string, any>) => [...queryKeys.products.all, 'list', filters] as const,
    detail: (slug: string) => [...queryKeys.products.all, 'detail', slug] as const,
    search: (query: string) => [...queryKeys.products.all, 'search', query] as const,
    related: (id: string) => [...queryKeys.products.all, 'related', id] as const,
  },

  // User/Profile
  user: {
    all: ['user'] as const,
    session: () => [...queryKeys.user.all, 'session'] as const,
    profile: () => [...queryKeys.user.all, 'profile'] as const,
  },

  // Wishlist
  wishlist: {
    all: ['wishlist'] as const,
    items: () => [...queryKeys.wishlist.all, 'items'] as const,
  },

  // Cart
  cart: {
    all: ['cart'] as const,
    items: () => [...queryKeys.cart.all, 'items'] as const,
  },

  // Orders
  orders: {
    all: ['orders'] as const,
    list: (filters: Record<string, any>) => [...queryKeys.orders.all, 'list', filters] as const,
    detail: (id: string) => [...queryKeys.orders.all, 'detail', id] as const,
  },

  // Addresses
  addresses: {
    all: ['addresses'] as const,
    list: () => [...queryKeys.addresses.all, 'list'] as const,
  }
};

/**
 * Standard Query Configurations
 * 
 * Centralizes cache timing to avoid magic numbers in useQuery hooks.
 */
export const queryConfigs = {
  // Ultra-static data: Cache for 1 hour, stale for 15 mins
  static: {
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
  },
  // Frequently changing data: Cache for 5 mins, stale for 30 seconds
  dynamic: {
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  },
  // Real-time or highly sensitive: Always stale
  realtime: {
    staleTime: 0,
    gcTime: 1 * 60 * 1000,
  }
};
