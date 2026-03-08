/**
 * Centralized service exports for web-customer
 */

export { getBanners, getNewArrivals, getBestSellers, getPromotions, getFeaturedProducts, getTrendingProducts, getGenderMinPrices, getTopReviews, getFeaturedVendors, getTopCategories } from "./home";

export { getProducts, getCategories, parseProductSearchParams, type ProductSearchParams } from "./products";

export { getCartItems, getUserAddresses } from "./cart";

export { getVendorBySlug } from "./vendors";
