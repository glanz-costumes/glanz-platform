import { createServerClient, getOrderDetails, getUserOrderItems } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import OrderDetailContent from "./OrderDetailContent";
import { getReviewsForOrder } from "@/app/actions/review";

interface OrderPageProps {
    params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: OrderPageProps) {
    const { id } = await params;

    if (!id) {
        notFound();
    }

    try {
        const cookieStore = await cookies();
        const supabase = createServerClient(cookieStore);

        const { data: authData } = await supabase.auth.getUser();
        const user = authData?.user;

        if (!user) {
            redirect(`/login?redirect=/orders/${id}`);
        }

        // Parallel fetch for order details and reviews
        const [orderDetailsResponse, reviewsResponse] = await Promise.all([
            getOrderDetails(supabase, id),
            getReviewsForOrder(id).catch(() => ({ data: [] }))
        ]);

        const { data: order, error } = orderDetailsResponse;
        const reviews = reviewsResponse?.data || [];

        if (error || !order) {
            console.error("Error fetching order:", error);
            if (error === "Order not found" || !order) {
                notFound();
            }
            throw new Error(typeof error === 'string' ? error : "Failed to load order");
        }

        return <OrderDetailContent order={order} initialReviews={reviews} />;
    } catch (err) {
        console.error("Critical error in OrderPage:", err);
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center p-4">
                    <h1 className="text-xl font-bold text-gray-900 font-playfair-custom">Something went wrong</h1>
                    <p className="text-gray-500 mt-2 text-sm">We couldn&apos;t load your order details. Please refresh the page or contact support.</p>
                </div>
            </div>
        );
    }
}
