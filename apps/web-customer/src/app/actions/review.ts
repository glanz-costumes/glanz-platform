"use server";

import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";

export async function submitReview(formData: FormData) {
    const orderId = formData.get("orderId") as string;
    const productId = formData.get("productId") as string;
    const rating = parseInt(formData.get("rating") as string);
    const title = formData.get("title") as string;
    const comment = formData.get("comment") as string;

    if (!orderId || !productId || !rating) {
        return { error: "Missing required fields" };
    }

    if (!title || title.trim().length === 0) {
        return { error: "Please provide a title for your review" };
    }

    if (rating < 1 || rating > 5) {
        return { error: "Rating must be between 1 and 5" };
    }

    if (title.length > 30) {
        return { error: "Title must be 30 characters or less" };
    }

    if (comment && comment.length > 200) {
        return { error: "Comment must be 200 characters or less" };
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    try {
        const {
            data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
            return { error: "Unauthorized" };
        }

        // Check eligibility (Order exists, is delivered, and contains product) - RLS on 'insert' policy covers some,
        // but explicit check is better for user feedback.
        // The RLS policy "Customers can create reviews" checks:
        // customer_id = auth.uid() AND EXISTS (order where id=order_id, customer_id=uid, status='delivered')

        // Use upsert to handle both new reviews and updates (edits)
        const { error } = await supabase.from("reviews").upsert(
            {
                order_id: orderId,
                product_id: productId,
                customer_id: user.id,
                rating,
                title,
                comment,
                is_approved: false, // Always set to false on create or update to require re-approval
            },
            {
                onConflict: "order_id, product_id, customer_id",
            }
        );

        if (error) {
            console.error("Review submission error:", error);
            return { error: "Failed to submit review. Please try again." };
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
        .select("product_id, rating, title, comment, is_approved")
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
            *,
            user:customer_id (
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

    return reviews;
}
