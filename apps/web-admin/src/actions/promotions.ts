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

export async function addPromotion(productId: string) {
    // Use AdminClient to bypass RLS for writing
    const supabase = await createAdminClient();

    const { error } = await supabase.from("promotions").insert({
        product_id: productId,
        promotion_type: "deal_of_the_week",
    });

    if (error) {
        // Check for unique constraint violation
        if (error.code === "23505") {
            return { error: "This product is already in promotions." };
        }
        console.error("Error adding promotion:", error);
        return { error: "Failed to add promotion: " + error.message };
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

export async function searchProducts(query: string) {
    const supabase = await createClient();

    if (!query || query.length < 2) return [];

    const { data, error } = await supabase
        .from("products")
        .select("id, name, primary_image_url, base_price, vendor_id, vendors(store_name)")
        .eq("is_active", true)
        .ilike("name", `%${query}%`)
        .limit(10);

    if (error) {
        console.error("Error searching products:", error);
        return [];
    }

    return data as unknown as ProductSearchResult[];
}
