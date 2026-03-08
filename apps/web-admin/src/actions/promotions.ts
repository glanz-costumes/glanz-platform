"use server";

import { createClient, createAdminClient } from "@/lib/supabase";
import { revalidatePath } from "next/cache";

export type Promotion = {
    id: string;
    product_id: string;
    promotion_type: string;
    is_active: boolean;
    created_at: string;
    products?: {
        name: string;
        primary_image_url: string;
        vendor_id: string;
        base_price: number;
        vendors?: {
            store_name: string;
        };
    };
};

export type ProductSearchResult = {
    id: string;
    name: string;
    primary_image_url: string;
    base_price: number;
    vendor_id: string;
    vendors: {
        store_name: string;
    } | null;
};

export async function getPromotions() {
    // For reading, we can stick to createClient or use AdminClient if needed.
    // Let's use AdminClient to be sure we see everything regardless of RLS.
    const supabase = await createAdminClient();

    const { data, error } = await supabase
        .from("promotions")
        .select(
            `
            *,
            products (
                name,
                primary_image_url,
                vendor_id,
                base_price,
                vendors (
                    store_name
                )
            )
        `,
        )
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error fetching promotions:", error);
        throw new Error("Failed to fetch promotions");
    }

    return data as Promotion[];
}

export async function addPromotion(productId: string, promotionType: string = "special_deal") {
    // Use AdminClient to bypass RLS for writing
    const supabase = await createAdminClient();

    const { error } = await supabase.from("promotions").insert({
        product_id: productId,
        promotion_type: promotionType,
    });

    if (error) {
        // Check for unique constraint violation
        if (error.code === "23505") {
            return { error: "This product is already in this section." };
        }
        console.error("Error adding promotion:", error);
        return { error: "Failed to add product: " + error.message };
    }

    revalidatePath("/dashboard/promotions");
    revalidatePath("/"); // Revalidate landing page too if possible, though it's different app
    return { success: true };
}

export async function removePromotion(id: string) {
    // Use AdminClient to bypass RLS for deletion
    const supabase = await createAdminClient();

    const { error } = await supabase.from("promotions").delete().eq("id", id);

    if (error) {
        console.error("Error removing promotion:", error);
        return { error: "Failed to remove promotion" };
    }

    revalidatePath("/dashboard/promotions");
    return { success: true };
}

export async function addPromotionsBulk(productIds: string[], promotionType: string = "special_deal") {
    const supabase = await createAdminClient();

    const inserts = productIds.map(productId => ({
        product_id: productId,
        promotion_type: promotionType,
    }));

    const { error } = await supabase.from("promotions").insert(inserts);


    if (error) {
        console.error("Error adding promotions bulk:", error);
        return { error: "Failed to add products: " + error.message };
    }

    revalidatePath("/dashboard/promotions");
    return { success: true };
}

export async function searchProductsAdvanced(params: {
    query?: string;
    categoryId?: string;
    minPrice?: number;
    maxPrice?: number;
    sortBy?: "newest" | "price_asc" | "price_desc" | "orders";
}) {
    const supabase = await createClient();
    
    let queryBuilder = supabase
        .from("products")
        .select("id, name, primary_image_url, base_price, vendor_id, vendors(store_name)")
        .eq("is_active", true)
        .eq("is_deleted", false);

    if (params.query) {
        queryBuilder = queryBuilder.ilike("name", `%${params.query}%`);
    }

    if (params.categoryId && params.categoryId !== "all") {
        queryBuilder = queryBuilder.eq("category_id", params.categoryId);
    }

    if (params.minPrice !== undefined) {
        queryBuilder = queryBuilder.gte("base_price", params.minPrice);
    }

    if (params.maxPrice !== undefined) {
        queryBuilder = queryBuilder.lte("base_price", params.maxPrice);
    }

    // Sorting
    switch (params.sortBy) {
        case "price_asc":
            queryBuilder = queryBuilder.order("base_price", { ascending: true });
            break;
        case "price_desc":
            queryBuilder = queryBuilder.order("base_price", { ascending: false });
            break;
        case "orders":
            queryBuilder = queryBuilder.order("order_count", { ascending: false });
            break;
        default:
            queryBuilder = queryBuilder.order("created_at", { ascending: false });
    }

    const { data, error } = await queryBuilder.limit(20);

    if (error) {
        console.error("Error searching products advanced:", error);
        return [];
    }

    return data as unknown as ProductSearchResult[];
}
