import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import CartContent from "./cart-content";

export const dynamic = "force-dynamic";

export default async function CartPage() {
    const supabase = createServerClient(await cookies());
    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login?redirect=/cart");
    }

    const { data: cartItems } = await supabase
        .from("cart_items")
        .select(
            "*, product:products(id, vendor_id, name, slug, base_price, primary_image_url, image_urls, is_active, total_stock), variant:product_variants(*)",
        )
        .eq("user_id", user.id);

    // Transform to CartItem format
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const initialItems = (cartItems || []).map((dbItem: any) => ({
        id: dbItem.variant_id,
        productId: dbItem.product_id,
        variantId: dbItem.variant_id,
        name: dbItem.product.name,
        price: dbItem.variant ? dbItem.variant.price : dbItem.product.base_price,
        originalPrice: dbItem.variant?.compare_at_price,
        image: dbItem.variant?.image_url || dbItem.product.primary_image_url || dbItem.product.image_urls?.[0],
        variant: dbItem.variant?.name,
        color: dbItem.variant?.color,
        size: dbItem.variant?.size,
        material: dbItem.variant?.material,
        style: dbItem.variant?.style,
        quantity: dbItem.quantity,
        slug: dbItem.product.slug,
        synced: true,
        vendorId: dbItem.product.vendor_id,
        vendorName: undefined,
        stock: dbItem.variant
            ? (dbItem.variant.stock_quantity ?? dbItem.variant.inventory_quantity ?? 0)
            : dbItem.product.total_stock,
        // Product must be active. If variant exists, it must be available.
        isAvailable: dbItem.product.is_active && (!dbItem.variant || dbItem.variant.is_available),
    }));

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return <CartContent initialItems={initialItems as any} />;
}
