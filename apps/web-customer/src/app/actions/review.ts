"use server";

import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { logger } from "@/lib/logger";
import { ReviewSchema } from "@/lib/validations/zod-schemas";
import { sanitizeHtml } from "@/lib/validations/sanitization";

export async function submitReview(formData: FormData) {
    const orderId = formData.get("orderId") as string;
    const productId = formData.get("productId") as string;
    const rating = formData.get("rating") ? parseInt(formData.get("rating") as string) : undefined;
    const title = formData.get("title") as string | null;
    const comment = formData.get("comment") as string | null;
    const images = formData.get("images") ? JSON.parse(formData.get("images") as string) : [];

    // Validation using Zod
    const validationResult = ReviewSchema.safeParse({
        orderId,
        productId,
        rating,
        title,
        comment,
        images: images.length > 0 ? images : undefined
    });

    if (!validationResult.success) {
        logger.warn("Invalid review submission attempt", {
            errors: validationResult.error.issues,
            orderId,
            productId
        });
        return { error: "Invalid review data. Please check your inputs." };
    }

    const validatedData = validationResult.data;

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    try {
        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;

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

        if (validatedData.rating !== undefined) reviewData.rating = validatedData.rating;
        if (validatedData.title) reviewData.title = sanitizeHtml(validatedData.title);
        if (validatedData.comment) reviewData.comment = sanitizeHtml(validatedData.comment);
        if (validatedData.images && validatedData.images.length > 0) reviewData.images = validatedData.images;

        logger.info("Review submission initiated", { orderId: validatedData.orderId, productId: validatedData.productId });

        const { error } = await supabase.from("reviews").upsert(
            reviewData,
            { onConflict: "order_id, product_id, customer_id" }
        );

        if (error) {
            logger.error("Review submission database error", error as any);
            if (error.code === '42501') {
                return { error: "Security violation. You might not have permission to review this or it was already reviewed." };
            }
            return { error: "Failed to submit review. " + error.message };
        }

        return { success: true };
    } catch (err) {
        logger.error("Unexpected error submitting review", err as Error);
        return { error: "An unexpected error occurred." };
    }
}

export async function getReviewsForOrder(orderId: string) {
    if (!orderId) return { data: [] };

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;
    if (!user) return { data: [] };

    const { data, error } = await supabase
        .from("reviews")
        .select("product_id, rating, title, comment, is_approved, images")
        .eq("order_id", orderId)
        .eq("customer_id", user.id);

    if (error) {
        logger.error("Error fetching reviews for order", error as any);
        return { data: [] };
    }

    return { data };
}

export async function getProductReviews(productId: string, limit?: number, offset: number = 0) {
    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    let query = supabase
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

    if (limit) {
        query = query.range(offset, offset + limit - 1);
    }

    const { data: reviews, error } = await query;

    if (error) {
        logger.error("Error fetching product reviews", error as any);
        return [];
    }

    // Map the nested user data to match the UI expectations (object instead of array)
    return (reviews || []).map((review: any) => ({
        ...review,
        user: Array.isArray(review.user) ? review.user[0] : review.user
    }));
}
