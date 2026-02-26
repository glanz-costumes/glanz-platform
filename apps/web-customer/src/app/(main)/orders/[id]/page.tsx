import { createServerClient, getOrderDetails, getOrderCustomerEmail } from "@glanz/supabase-client";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import OrderDetailContent from "./OrderDetailContent";
import { getReviewsForOrder } from "@/app/actions/review";

interface OrderPageProps {
    params: Promise<{ id: string }>;
}


export default async function OrderPage({ params }: OrderPageProps) {
    const { id } = await params;

    if (!id) {
        notFound();
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const { data: { session } } = await supabase.auth.getSession();
    const user = session?.user;

    // 1. Get the order's intended email (safe for unauthorized users)
    const { data: orderEmail } = await getOrderCustomerEmail(supabase, id);

    // 2. Enforce login if no user
    if (!user) {
        redirect(`/login?returnTo=/orders/${id}`);
    }

    // 3. Enforce email match if user is logged in
    // If order exists and has an email, the current user MUST match that email
    if (orderEmail && user.email !== orderEmail) {
        // Instead of redirecting to login (which causes loops if already logged in),
        // we show an unauthorized message with an option to switch accounts.
        return (
            <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
                <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-sm text-center">
                    <div className="w-16 h-16 bg-red-50 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <h1 className="text-xl font-bold text-gray-900 mb-2 font-playfair-custom">Not Authorized</h1>
                    <p className="text-gray-600 mb-6 text-sm">
                        You are currently logged in as <span className="font-semibold text-gray-900">{user.email}</span>. 
                        This order belongs to a different account.
                    </p>
                    <div className="space-y-3">
                        <Link 
                            href={`/login?returnTo=/orders/${id}&switch=true`}
                            className="block w-full py-3 bg-primary text-white rounded-xl font-semibold hover:bg-primary/90 transition-colors"
                        >
                            Sign in with another account
                        </Link>
                        <Link 
                            href="/"
                            className="block w-full py-3 text-gray-600 hover:text-gray-900 transition-colors text-sm"
                        >
                            Back to Home
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    try {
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
