"use server";

import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";

export async function submitReview(formData: FormData) {
    const orderId = formData.get("orderId") as string;
    const productId = formData.get("productId") as string;
    const rating = formData.get("rating") ? parseInt(formData.get("rating") as string) : undefined;
    const title = formData.get("title") as string | null;
    const comment = formData.get("comment") as string | null;
    const images = formData.get("images") ? JSON.parse(formData.get("images") as string) : [];

    // Validation
    if (!orderId) {
        return { error: "Review must be linked to a verified purchase (Order ID missing)." };
    }
    if (!productId) {
        return { error: "Missing product information." };
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    try {
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            return { error: "Unauthorized. Please login to post a review." };
        }

        // Check if the order belongs to the user and is delivered
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .select("status, customer_id")
            .eq("id", orderId)
            .single();

        if (orderError || !order) {
            return { error: "Order not found." };
        }

        if (order.customer_id !== user.id) {
            return { error: "You can only review products from your own orders." };
        }

        if (order.status !== "delivered") {
            return { error: "You can only review products from delivered orders." };
        }

        // Prepare review data (only include fields that are provided for partial updates)
        const reviewData: any = {
            product_id: productId,
            order_id: orderId,
            customer_id: user.id,
            is_verified_purchase: true,
            is_approved: true, // Auto-approve for verified purchasers
        };

        if (rating !== undefined) reviewData.rating = rating;
        if (title !== null) reviewData.title = title;
        if (comment !== null) reviewData.comment = comment;
        if (images.length > 0) reviewData.images = images;

        console.log("DEBUG: Review submission payload:", JSON.stringify(reviewData, null, 2));

        const { error } = await supabase.from("reviews").upsert(
            reviewData,
            { onConflict: "order_id, product_id, customer_id" }
        );

        if (error) {
            console.error("Review submission error:", error);
            if (error.code === '42501') {
                return { error: "Security violation. You might not have permission to review this or it was already reviewed." };
            }
            return { error: "Failed to submit review. " + error.message };
        }

        return { success: true };
    } catch (err) {
        console.error("Unexpected error submitting review:", err);
        return { error: "An unexpected error occurred." };
    }
}

export async function getReviewsForOrder(orderId: string) {
    if (!orderId) return { data: [] };

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const {
        data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { data: [] };

    const { data, error } = await supabase
        .from("reviews")
        .select("product_id, rating, title, comment, is_approved, images")
        .eq("order_id", orderId)
        .eq("customer_id", user.id);

    if (error) {
        console.error("Error fetching reviews:", error);
        return { data: [] };
    }

    return { data };
}

export async function getProductReviews(productId: string) {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const { data: reviews, error } = await supabase
        .from("reviews")
        .select(
            `
            id,
            rating,
            title,
            comment,
            created_at,
            is_approved,
            customer_id,
            images,
            user:users!reviews_customer_id_fkey (
                full_name
            )
        `
        )
        .eq("product_id", productId)
        .eq("is_approved", true)
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error fetching product reviews:", error);
        return [];
    }

    // Map the nested user data to match the UI expectations if needed
    // The UI expects review.user.full_name
    return reviews || [];
}
