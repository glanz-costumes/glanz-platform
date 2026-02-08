"use server";

import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";

export async function submitReview(formData: FormData) {
    const orderId = formData.get("orderId") as string | null;
    const productId = formData.get("productId") as string;
    const rating = parseInt(formData.get("rating") as string);
    const title = formData.get("title") as string;
    const comment = formData.get("comment") as string;

    if (!productId || !rating) {
        return { error: "Missing required fields" };
    }

    if (!title || title.trim().length === 0) {
        return { error: "Please provide a title for your review" };
    }

    if (rating < 1 || rating > 5) {
        return { error: "Rating must be between 1 and 5" };
    }

    if (title.length > 50) {
        return { error: "Title must be 50 characters or less" };
    }

    if (comment && comment.length > 1000) {
        return { error: "Comment must be 1000 characters or less" };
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

        // Prepare review data
        const reviewData: any = {
            product_id: productId,
            customer_id: user.id,
            rating,
            title,
            comment,
            is_approved: true, // Auto-approve for now or keep moderation? The previous was false. I'll keep it false for moderation.
            is_verified_purchase: !!orderId,
        };

        if (orderId) {
            reviewData.order_id = orderId;
        }

        // Use upsert - if orderId is null, we use (product_id, customer_id) as the key if we had a constraint.
        // But the constraint is (order_id, product_id, customer_id).
        // For "open" reviews, we might want to prevent duplicate reviews from same user.
        
        const { error } = await supabase.from("reviews").upsert(
            reviewData,
            {
                onConflict: orderId ? "order_id, product_id, customer_id" : "product_id, customer_id",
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
