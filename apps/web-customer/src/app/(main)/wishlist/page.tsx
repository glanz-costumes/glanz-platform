import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import WishlistContent from "./WishlistContent";

export const dynamic = "force-dynamic";

export default async function WishlistPage() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const { data: authData } = await supabase.auth.getUser();
    const user = authData?.user;

    if (!user) {
        redirect("/login?redirect=/wishlist");
    }

    // Fetch initial 8 items with product_colors for proper image resolution
    const { data: wishlistItems, error } = await supabase
        .from("wishlists")
        .select(`
            *,
            product:products(
                *,
                product_colors(
                    id,
                    color_name,
                    product_color_images(image_url, sort_order)
                )
            )
        `)
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .range(0, 7); // 8 items

    if (error) {
        console.error("Error fetching initial wishlist items:", error);
    }

    // Transform to WishlistItem format with proper image resolution
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const initialItems = (wishlistItems || []).map((dbItem: any) => {
        const product = dbItem.product;
        const colorId = dbItem.product_color_id;
        
        // Resolve image: color-specific > primary > first image_url
        const currentColor = colorId && product.product_colors
            ? product.product_colors.find((c: any) => c.id === colorId)
            : null;
            
        const firstColorWithImage = !currentColor && product.product_colors
            ? product.product_colors.find((c: any) => c.product_color_images && c.product_color_images.length > 0)
            : null;

        const resolvedImage = currentColor?.product_color_images?.sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.image_url ||
                             firstColorWithImage?.product_color_images?.sort((a: any, b: any) => a.sort_order - b.sort_order)[0]?.image_url ||
                             product.primary_image_url || 
                             product.image_urls?.[0] || 
                             "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop";
        
        const colorName = colorId && product.product_colors
            ? (product as any).product_colors.find((c: any) => c.id === colorId)?.color_name
            : undefined;

        return {
            id: `${dbItem.product_id}-${colorId || "default"}`,
            productId: dbItem.product_id,
            name: product.name,
            price: product.base_price,
            originalPrice: product.compare_at_price,
            image: resolvedImage || "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?q=80&w=1888&auto=format&fit=crop",
            slug: product.slug,
            colorId: colorId || undefined,
            colorName: colorName,
            inStock: product.total_stock > 0,
            synced: true,
        };
    });

    return <WishlistContent initialItems={initialItems} />;
}
