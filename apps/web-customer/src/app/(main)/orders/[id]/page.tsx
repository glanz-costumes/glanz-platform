import { createServerClient, getOrderDetails, getUserOrderItems } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import OrderDetailContent from "./OrderDetailContent";

interface OrderPageProps {
    params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function OrderPage({ params }: OrderPageProps) {
    const { id } = await params;

    if (!id) {
        notFound();
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect(`/login?redirect=/orders/${id}`);
    }

    console.log(`[DEBUG] Page Load - OrderID: ${id}, UserID: ${user.id}`);

    // Test alternate fetch
    const { data: allUserItems, error: userItemsError } = await getUserOrderItems(supabase, user.id);
    if (userItemsError) {
        console.error("[DEBUG] getUserOrderItems failed:", userItemsError);
    } else {
        const matchingItems = allUserItems?.filter((i) => i.order_id === id || i.order?.id === id);
        console.log(
            `[DEBUG] getUserOrderItems found ${allUserItems?.length} total items. Matching this order: ${matchingItems?.length}`
        );
    }

    const { data: order, error } = await getOrderDetails(supabase, id);

    console.log("[DEBUG] getOrderDetails Result:", {
        id,
        orderFound: !!order,
        itemsCount: order?.items?.length,
        shippingAddress: !!order?.shipping_address,
        error,
    });

    if (error || !order) {
        // Handle error gracefully or redirect
        console.error("Error fetching order:", error);
        if (error === "Order not found" || !order) {
            notFound();
        }
        // Fallback for other errors
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50">
                <div className="text-center">
                    <h1 className="text-xl font-semibold text-gray-900">Something went wrong</h1>
                    <p className="text-gray-500 mt-2">We couldn&apos;t load your order details. Please try again.</p>
                </div>
            </div>
        );
    }

    return <OrderDetailContent order={order} />;
}
