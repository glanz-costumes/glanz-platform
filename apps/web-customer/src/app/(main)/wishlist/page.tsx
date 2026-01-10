import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import WishlistContent from "./WishlistContent";

export const dynamic = "force-dynamic";

export default async function WishlistPage() {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login?redirect=/wishlist");
    }

    // Fetch initial 8 items
    const { data: wishlistItems, error } = await supabase
        .from("wishlists")
        .select("*, product:products(*)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .range(0, 7); // 8 items

    if (error) {
        console.error("Error fetching initial wishlist items:", error);
    }

    // Transform to WishlistItem format
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const initialItems = (wishlistItems || []).map((dbItem: any) => ({
        id: dbItem.product_id, // Use product_id as the main ID for lists
        productId: dbItem.product_id,
        name: dbItem.product.name,
        price: dbItem.product.base_price,
        originalPrice: dbItem.product.compare_at_price,
        image: dbItem.product.primary_image_url || dbItem.product.image_urls?.[0],
        slug: dbItem.product.slug,
        inStock: dbItem.product.total_stock > 0,
        synced: true,
    }));

    return <WishlistContent initialItems={initialItems} />;
}
