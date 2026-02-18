import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import CartContent from "./cart-content";

export const dynamic = "force-dynamic";

export default async function CartPage() {
    const supabase = createServerClient(await cookies());
    const { data: authData } = await supabase.auth.getUser();
    const user = authData?.user;

    if (!user) {
        redirect("/login?redirect=/cart");
    }

    const { data: cartItems } = await supabase
        .from("cart_items")
        .select(`
            *, 
            product:products(
                id, vendor_id, name, slug, base_price, primary_image_url, image_urls, is_active, total_stock,
                product_colors(
                    color_name,
                    product_color_images(image_url, sort_order)
                )
            ), 
            variant:product_variants(*)
        `)
        .eq("user_id", user.id);

    // Transform to CartItem format
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const initialItems = (cartItems || []).map((dbItem: any) => {
        const product = dbItem.product;
        const variant = dbItem.variant;

        // Resolve image: 
        // 1. Variant image_url
        // 2. Color-specific gallery image
        // 3. Product primary image
        // 4. Product first image from URLs
        // 5. Unsplash fallback
        let resolvedImage = variant?.image_url;

        if (!resolvedImage && variant?.color && product?.product_colors) {
            const colorData = product.product_colors.find(
                (c: any) => c.color_name.toLowerCase() === variant.color.toLowerCase()
            );
            if (colorData?.product_color_images?.length > 0) {
                resolvedImage = colorData.product_color_images
                    .sort((a: any, b: any) => (a.sort_order || 0) - (b.sort_order || 0))[0]?.image_url;
            }
        }

        if (!resolvedImage) {
            resolvedImage = product?.primary_image_url || product?.image_urls?.[0] || 
                           "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop";
        }

        return {
            id: dbItem.variant_id,
            productId: dbItem.product_id,
            variantId: dbItem.variant_id,
            name: product?.name || "Unknown Product",
            price: variant ? variant.price : (product?.base_price || 0),
            originalPrice: variant?.compare_at_price,
            image: resolvedImage,
            variant: variant?.name,
            color: variant?.color,
            size: variant?.size,
            material: variant?.material,
            style: variant?.style,
            quantity: dbItem.quantity,
            slug: product?.slug || "",
            synced: true,
            vendorId: product?.vendor_id,
            vendorName: undefined,
            stock: variant
                ? (variant.stock_quantity ?? variant.inventory_quantity ?? 0)
                : (product?.total_stock || 0),
            // Product must be active. If variant exists, it must be available.
            isAvailable: (product?.is_active ?? false) && (!variant || variant.is_available),
        };
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return <CartContent initialItems={initialItems as any} />;
}
