/**
 * Order Query Helpers
 *
 * Type-safe query helpers for order operations
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Order, OrderItem, OrderStatus } from "@glanz/contracts";
import { handleSupabaseError } from "../errors";

/**
 * Get orders for a user
 *
 * @param supabase - Supabase client instance
 * @param userId - User ID
 * @param filters - Order filters
 * @param limit - Maximum number of results
 * @param offset - Pagination offset
 * @returns Array of orders
 *
 * @example
 * ```ts
 * const { data: orders } = await getOrders(supabase, 'user-id', { status: OrderStatus.PENDING })
 * ```
 */
export async function getOrders(
    supabase: SupabaseClient,
    userId: string,
    filters: {
        status?: OrderStatus;
        vendorId?: string;
    } = {},
    limit = 20,
    offset = 0
): Promise<{ data: Order[] | null; error: unknown }> {
    try {
        let query = supabase
            .from("orders")
            .select("*")
            .eq("customer_id", userId)
            .order("created_at", { ascending: false })
            .range(offset, offset + limit - 1);

        if (filters.status) {
            query = query.eq("status", filters.status);
        }

        if (filters.vendorId) {
            query = query.eq("vendor_id", filters.vendorId);
        }

        const { data, error } = await query;

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Get order by ID
 *
 * @param supabase - Supabase client instance
 * @param id - Order ID
 * @returns Order or null
 *
 * @example
 * ```ts
 * const { data: order } = await getOrderById(supabase, 'order-id')
 * ```
 */
export async function getOrderById(supabase: SupabaseClient, id: string): Promise<{ data: Order | null; error: unknown }> {
    try {
        const { data, error } = await supabase.from("orders").select("*").eq("id", id).single();

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Get order items for an order
 *
 * @param supabase - Supabase client instance
 * @param orderId - Order ID
 * @returns Array of order items
 *
 * @example
 * ```ts
 * const { data: items } = await getOrderItems(supabase, 'order-id')
 * ```
 */
export async function getOrderItems(
    supabase: SupabaseClient,
    orderId: string
): Promise<{ data: OrderItem[] | null; error: unknown }> {
    try {
        const { data, error } = await supabase
            .from("order_items")
            .select(`
                *, 
                original_price, 
                product:products(
                    id, 
                    name, 
                    slug, 
                    image_urls, 
                    primary_image_url, 
                    description,
                    product_colors(
                        color_name,
                        product_color_images(image_url, sort_order)
                    )
                ),
                variant:product_variants(
                    id,
                    color,
                    image_url
                )
            `)
            .eq("order_id", orderId)
            .order("created_at", { ascending: true });

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Create a new order
 *
 * @param supabase - Supabase client instance
 * @param orderData - Order data
 * @returns Created order
 *
 * @example
 * ```ts
 * const { data: order } = await createOrder(supabase, {
 *   user_id: 'user-id',
 *   vendor_id: 'vendor-id',
 *   total_amount: 1000,
 *   // ... other fields
 * })
 * ```
 */
export async function createOrder(
    supabase: SupabaseClient,
    orderData: Omit<Order, "id" | "created_at" | "updated_at" | "order_number">
): Promise<{ data: Order | null; error: unknown }> {
    try {
        const { data, error } = await supabase.from("orders").insert(orderData).select().single();

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Update order status
 *
 * @param supabase - Supabase client instance
 * @param id - Order ID
 * @param status - New order status
 * @returns Updated order
 *
 * @example
 * ```ts
 * const { data: order } = await updateOrderStatus(supabase, 'order-id', OrderStatus.CONFIRMED)
 * ```
 */
export async function updateOrderStatus(
    supabase: SupabaseClient,
    id: string,
    status: OrderStatus
): Promise<{ data: Order | null; error: unknown }> {
    try {
        const { data, error } = await supabase
            .from("orders")
            .update({ status, updated_at: new Date().toISOString() })
            .eq("id", id)
            .select()
            .single();

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Get orders for a vendor
 *
 * @param supabase - Supabase client instance
 * @param vendorId - Vendor ID
 * @param filters - Order filters
 * @param limit - Maximum number of results
 * @param offset - Pagination offset
 * @returns Array of orders
 *
 * @example
 * ```ts
 * const { data: orders } = await getVendorOrders(supabase, 'vendor-id', { status: OrderStatus.PENDING })
 * ```
 */
export async function getVendorOrders(
    supabase: SupabaseClient,
    vendorId: string,
    filters: {
        status?: OrderStatus;
    } = {},
    limit = 20,
    offset = 0
): Promise<{ data: Order[] | null; error: unknown }> {
    try {
        let query = supabase
            .from("orders")
            .select("*")
            .eq("vendor_id", vendorId)
            .order("created_at", { ascending: false })
            .range(offset, offset + limit - 1);

        if (filters.status) {
            query = query.eq("status", filters.status);
        }

        const { data, error } = await query;

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Get orders with items for a user (Customer View)
 *
 * @param supabase - Supabase client instance
 * @param userId - User ID
 * @param filters - Order filters (optional)
 * @returns Array of orders with items
 */
/**
 * Get order items for a user with filters (search & status)
 *
 * @param supabase - Supabase client instance
 * @param userId - User ID
 * @param filters - Search and Status filters
 * @returns Array of order items with nested order details
 */
export async function getUserOrderItems(
    supabase: SupabaseClient,
    userId: string,
    filters: {
        search?: string;
        status?: string[];
    } = {},
    limit?: number,
    offset?: number
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<{ data: any[] | null; error: unknown }> {
    try {
        let query = supabase
            .from("order_items")
            .select(
                `
                *,
                order:orders!inner (
                    id,
                    status,
                    created_at,
                    delivered_at,
                    customer_id
                ),
                product:products (
                    id,
                    name,
                    slug,
                    image_urls,
                    primary_image_url,
                    description,
                    product_colors(
                        color_name,
                        product_color_images(image_url, sort_order)
                    )
                ),
                variant:product_variants (
                    id,
                    color,
                    image_url
                )
            `
            )
            .eq("order.customer_id", userId)
            .order("created_at", { ascending: false });

        if (filters.search) {
            query = query.ilike("product_name", `%${filters.search}%`);
        }

        if (filters.status && filters.status.length > 0) {
            query = query.in("order.status", filters.status);
        }

        if (typeof limit === "number" && typeof offset === "number") {
            query = query.range(offset, offset + limit - 1);
        }

        const { data, error } = await query;

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        console.error("Unexpected error in getUserOrderItems:", error);
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Get full order details by ID
 * Includes items, their products, and shipping address
 *
 * @param supabase - Supabase client instance
 * @param id - Order ID
 * @returns Order with items and address
 */
export async function getOrderDetails(
    supabase: SupabaseClient,
    id: string
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<{ data: any | null; error: unknown }> {
    try {
        // console.log("Fetching order details (via joined filter):", id);

        // 1. Fetch Order Base with Coupon details
        const { data: orderData, error: orderError } = await supabase
            .from("orders")
            .select("*, coupon:coupons!applied_coupon_id(id, code, name, discount_value, discount_type)")
            .eq("id", id)
            .single();

        if (orderError || !orderData) {
            // console.error("Error fetching order base:", orderError);
            return {
                data: null,
                error: {
                    message: orderError ? handleSupabaseError(orderError) : "Order not found",
                },
            };
        }

        // 2. Fetch Items
        // RELIABLE FALLBACK STRATEGY:
        // Instead of trying to construct a custom query that fights RLS,
        // we reuse the EXACT function that powers the working List View: getUserOrderItems.
        // We fetch the user's items and filtering for this order ID.
        let itemsData: any[] = [];

        // We need the user ID to call getUserOrderItems
        // SAFE AUTH ACCESS:
        const { data: { session } } = await supabase.auth.getSession();
        const userId = orderData.customer_id || session?.user?.id;

        if (userId) {
            const { data: allUserItems, error: userItemsError } = await getUserOrderItems(supabase, userId);

            if (userItemsError) {
                // console.error("Error fetching user items for detail:", userItemsError);
            } else if (allUserItems) {
                // Filter for items belonging to this order
                // Handle both direct order_id and nested order structure just in case
                itemsData = allUserItems.filter(
                    (item: any) => item.order_id === id || (item.order && item.order.id === id)
                );
                /*
                console.log(
                    `[getOrderDetails] Found ${itemsData.length} items for order ${id} via getUserOrderItems fallback.`
                );
                */
            }
        } else {
            // console.error("Could not determine user ID for order items fetch");
        }
        // 3. Fetch Shipping Address separately
        let shippingAddress = null;
        const addressId = orderData.shipping_address_id || orderData.address_id;

        if (addressId) {
            const { data: addressData } = await supabase.from("addresses").select("*").eq("id", addressId).single();
            shippingAddress = addressData;
        }

        // 4. Fetch Payment Details
        const { data: payments } = await supabase.from("payments").select("*").eq("order_id", id);

        return {
            data: {
                ...orderData,
                items: itemsData || [],
                shipping_address: shippingAddress || orderData.shipping_address,
                payments: payments || [],
            },
            error: null,
        };
    } catch (error) {
        // console.error("Unexpected error in getOrderDetails:", error);
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}

/**
 * Get the customer email for an order (safe for unauthorized users)
 *
 * @param supabase - Supabase client instance
 * @param orderId - Order ID
 * @returns Email string or null
 */
export async function getOrderCustomerEmail(
    supabase: SupabaseClient,
    orderId: string
): Promise<{ data: string | null; error: unknown }> {
    try {
        const { data, error } = await supabase.rpc("get_order_customer_email", {
            p_order_id: orderId,
        });

        if (error) {
            return {
                data: null,
                error: {
                    message: handleSupabaseError(error),
                },
            };
        }

        return { data, error: null };
    } catch (error) {
        return {
            data: null,
            error: {
                message: handleSupabaseError(error),
            },
        };
    }
}
