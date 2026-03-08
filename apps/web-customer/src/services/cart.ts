/**
 * Cart data fetching services
 */

import { createServerClient } from "@glanz/supabase-client";
import type { CartItem, CartItemDB, Address } from "@/types/cart";

/**
 * Fetch cart items for a user
 */
export async function getCartItems(supabase: ReturnType<typeof createServerClient>, userId: string): Promise<CartItem[]> {
    const { data: cartItems } = await supabase
        .from("cart_items")
        .select("*, product:products(id, vendor_id, name, slug, base_price, primary_image_url, image_urls, is_active, total_stock), variant:product_variants(*)")
        .eq("user_id", userId);

    if (!cartItems) return [];

    return (cartItems as unknown as CartItemDB[]).map((dbItem) => ({
        id: dbItem.variant_id,
        productId: dbItem.product_id,
        variantId: dbItem.variant_id,
        vendorId: dbItem.product.vendor_id,
        vendorName: undefined,
        name: dbItem.product.name,
        price: dbItem.variant ? dbItem.variant.price : dbItem.product.base_price,
        originalPrice: dbItem.variant?.compare_at_price || undefined,
        image: dbItem.variant?.image_url || dbItem.product.primary_image_url || dbItem.product.image_urls?.[0],
        variant: dbItem.variant?.name,
        color: dbItem.variant?.color || undefined,
        size: dbItem.variant?.size || undefined,
        material: dbItem.variant?.material || undefined,
        style: dbItem.variant?.style || undefined,
        quantity: dbItem.quantity,
        slug: dbItem.product.slug,
        synced: true,
        stock: dbItem.variant
            ? (dbItem.variant.stock_quantity ?? dbItem.variant.inventory_quantity ?? 0)
            : dbItem.product.total_stock,
        isAvailable: dbItem.product.is_active && (!dbItem.variant || dbItem.variant.is_available),
    }));
}

/**
 * Fetch addresses for a user
 */
export async function getUserAddresses(
    supabase: ReturnType<typeof createServerClient>,
    userId: string,
): Promise<Address[]> {
    const { data } = await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", userId)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false });

    return (data as Address[]) || [];
}
