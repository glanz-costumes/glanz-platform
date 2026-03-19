import { logger } from "@/lib/logger";
import { sanitizeHtml } from "@/lib/validations/sanitization";
import { ReviewSchema } from "@/lib/validations/zod-schemas";
import { createServerClient } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        // Validation using Zod
        const validationResult = ReviewSchema.safeParse(body);

        if (!validationResult.success) {
            logger.warn("Invalid review submission attempt via API", {
                errors: validationResult.error.issues,
                body
            });
            return NextResponse.json({
                error: "Invalid review data",
                details: validationResult.error.format()
            }, { status: 400 });
        }

        const validatedData = validationResult.data;

        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;

        if (!user) {
            return NextResponse.json({ error: "Unauthorized. Please login to post a review." }, { status: 401 });
        }

        // Check if the order belongs to the user and is delivered
        const { data: order, error: orderError } = await supabase
            .from("orders")
            .select("status, customer_id")
            .eq("id", validatedData.orderId)
            .single();

        if (orderError || !order) {
            return NextResponse.json({ error: "Order not found." }, { status: 404 });
        }

        if (order.customer_id !== user.id) {
            return NextResponse.json({ error: "You can only review products from your own orders." }, { status: 403 });
        }

        if (order.status !== "delivered") {
            return NextResponse.json({ error: "You can only review products from delivered orders." }, { status: 400 });
        }

        // Prepare review data
        const reviewData: any = {
            product_id: validatedData.productId,
            order_id: validatedData.orderId,
            customer_id: user.id,
            rating: validatedData.rating,
            title: validatedData.title ? sanitizeHtml(validatedData.title) : null,
            comment: validatedData.comment ? sanitizeHtml(validatedData.comment) : null,
            is_verified_purchase: true,
            is_approved: true, // Auto-approve for verified purchasers
            images: validatedData.images && validatedData.images.length > 0 ? validatedData.images : null,
        };

        const { error } = await supabase.from("reviews").upsert(
            reviewData,
            { onConflict: "order_id, product_id, customer_id" }
        );

        if (error) {
            logger.error("Review submission database error via API", error as any);
            return NextResponse.json({ error: "Failed to submit review: " + error.message }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (error: any) {
        logger.error("Unexpected error in reviews API", error);
        return NextResponse.json(
            { error: error.message || "Internal server error" },
            { status: 500 }
        );
    }
}

export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const productId = searchParams.get("productId");
        const orderId = searchParams.get("orderId");
        const limit = parseInt(searchParams.get("limit") || "10");
        const offset = parseInt(searchParams.get("offset") || "0");

        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore, request.headers.get("authorization"));

        if (orderId) {
            // Get reviews for a specific order (customer context)
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
            }

            const { data, error } = await supabase
                .from("reviews")
                .select("product_id, rating, title, comment, is_approved, images")
                .eq("order_id", orderId)
                .eq("customer_id", user.id);

            if (error) throw error;
            return NextResponse.json({ data });
        }

        if (productId) {
            // Get public reviews for a product
            const { data: reviews, error } = await supabase
                .from("reviews")
                .select(`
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
                `)
                .eq("product_id", productId)
                .eq("is_approved", true)
                .order("created_at", { ascending: false })
                .range(offset, offset + limit - 1);

            if (error) throw error;

            // Map the nested user data
            const formattedReviews = (reviews || []).map((review: any) => ({
                ...review,
                user: Array.isArray(review.user) ? review.user[0] : review.user
            }));

            return NextResponse.json({ data: formattedReviews });
        }

        return NextResponse.json({ error: "Missing productId or orderId" }, { status: 400 });
    } catch (error: any) {
        logger.error("Error in reviews GET API", error);
        return NextResponse.json(
            { error: error.message || "Internal server error" },
            { status: 500 }
        );
    }
}
