"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { format } from "date-fns";
import { useRouter } from "next/navigation";
import {
    Download,
    Home,
    CreditCard,
    ArrowLeft,
    Package,
    Truck,
    XCircle,
    RotateCcw,
    ClipboardList,
    CheckCircle2,
    Banknote,
    LucideIcon,
    Check,
    RefreshCcw,
    Clock,
    Loader2,
    ExternalLink,
    Copy as LucideCopy,
} from "lucide-react";

import { ReviewForm, Review } from "@/components/reviews/ReviewForm";
import { resolveOrderItemImage } from "@/utils/order-images";

import type { Order, OrderItem, Payment, OrderStatus } from "@glanz/contracts";
import { PaymentGateway } from "@glanz/contracts";
import { useCartStore } from "@/stores/use-cart-store";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import { useAuth } from "@/hooks/use-auth";
import { useOrderRealtime } from "@/hooks/use-order-realtime";

// Razorpay types
interface RazorpayPaymentResponse {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
}

interface RazorpayOptions {
    key: string | undefined;
    amount: number;
    currency: string;
    name: string;
    description: string;
    order_id: string;
    handler: (response: RazorpayPaymentResponse) => void;
    prefill: {
        name: string;
        email: string;
        contact: string;
    };
    theme: {
        color: string;
    };
    modal: {
        ondismiss: () => void;
    };
}

interface RazorpayInstance {
    open: () => void;
}

// Extended types to match the query result
interface PaymentDetail extends Payment {
    payment_method?: string | null;
    payment_mode?: string | null;
    card_brand?: string | null;
    card_last4?: string | null;
    upi_id?: string | null;
    bank_name?: string | null;
    wallet_provider?: string | null;
}

interface OrderDetail extends Omit<Order, "coupon"> {
    items: (OrderItem & {
        original_price?: number;
        variant?: {
            id?: string;
            color?: string | null;
            image_url?: string | null;
        } | null;
        product: {
            id: string;
            name: string;
            slug: string;
            image_urls?: string[];
            primary_image_url?: string;
            description?: string;
            product_colors?: Array<{
                color_name: string;
                product_color_images: Array<{
                    image_url: string;
                    sort_order?: number;
                }>;
            }> | null;
        };
    })[];
    shipping_address: {
        id: string;
        name: string;
        full_name?: string;
        phone: string;
        address_line1: string;
        address_line2?: string;
        city: string;
        state: string;
        pincode: string;
        postal_code?: string;
        country: string;
        type: string;
    };
    payments?: PaymentDetail[];
    invoice_number?: string | null;
    invoice_url?: string | null;
    applied_coupon_id?: string | null;
    coupon?: {
        id: string;
        code: string;
        name: string;
        discount_value: number;
        discount_type: string;
    } | null;
}

interface OrderDetailContentProps {
    order: OrderDetail;
    initialReviews: Review[];
}

export default function OrderDetailContent({ order, initialReviews }: OrderDetailContentProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [localOrder, setLocalOrder] = React.useState<OrderDetail>(order);
    const [isProcessingPayment, setIsProcessingPayment] = React.useState(false);
    const [loadingMessage, setLoadingMessage] = React.useState("Initializing Secure Payment...");
    const [isGeneratingInvoice, setIsGeneratingInvoice] = React.useState(false);
    const [timeLeft, setTimeLeft] = React.useState<string | null>(null);
    const [vendorSettings, setVendorSettings] = React.useState<{ shippingCharge: number; freeShippingThreshold: number } | null>(null);
    const [isShippingLoading, setIsShippingLoading] = React.useState(false);
    const { user: authUser } = useAuth();

    // Surgical real-time status update
    useOrderRealtime({
        userId: authUser?.id,
        orderId: order.id,
        onUpdate: (payload) => {
            setLocalOrder(prev => ({
                ...prev,
                ...payload
            }));
        },
    });

    // Countdown Timer for Pending Orders
    React.useEffect(() => {
        if (localOrder.status !== "pending" || !localOrder.created_at) return;

        const calculateTimeLeft = () => {
            const createdAt = new Date(order.created_at).getTime();
            const now = new Date().getTime();
            const thirtyMinutesInMillis = 30 * 60 * 1000;
            const expirationTime = createdAt + thirtyMinutesInMillis;
            const difference = expirationTime - now;

            if (difference <= 0) {
                setTimeLeft("Expired");
                return;
            }

            const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((difference % (1000 * 60)) / 1000);

            setTimeLeft(`${minutes}:${seconds < 10 ? "0" : ""}${seconds}`);
        };

        const timer = setInterval(calculateTimeLeft, 1000);
        calculateTimeLeft(); // Initial call

        return () => clearInterval(timer);
    }, [order.status, order.created_at]);

    // Fetch Vendor Settings for dynamic shipping calculation
    React.useEffect(() => {
        const fetchVendorSettings = async () => {
            if (order.status !== "pending") return;
            
            const vendorId = order.vendor_id;
            if (!vendorId) return;

            try {
                setIsShippingLoading(true);
                const { createBrowserClient } = await import("@glanz/supabase-client");
                const supabase = createBrowserClient();
                const { data, error } = await supabase
                    .from("vendors")
                    .select("shipping_charge, free_shipping_threshold")
                    .eq("id", vendorId)
                    .single();

                if (error) throw error;
                setVendorSettings({
                    shippingCharge: data.shipping_charge ?? 0,
                    freeShippingThreshold: data.free_shipping_threshold ?? 0,
                });
            } catch (err) {
                console.error("Error fetching vendor settings:", err);
            } finally {
                setIsShippingLoading(false);
            }
        };

        fetchVendorSettings();
    }, [order.id, order.status, order.vendor_id]);

    // Dynamic Calculations for Pending Orders
    const subtotal = Number(order.subtotal || 0);
    const orderItemsPrice = order.items.reduce((acc, item) => acc + (item.total_price || 0), 0);
    
    // If pending, we recalculate based on latest vendor settings to fix any legacy ₹99 issues
    const isPending = localOrder.status === "pending";
    const currentShippingCharge = isPending && vendorSettings 
        ? (orderItemsPrice > vendorSettings.freeShippingThreshold ? 0 : vendorSettings.shippingCharge)
        : Number(order.shipping_amount || 0);
    
    const currentTotal = isPending && vendorSettings
        ? orderItemsPrice + currentShippingCharge - Number(order.discount_amount || 0)
        : Number(order.total_amount || 0);

    // We use the initial reviews passed from the server
    const orderReviews = initialReviews;

    // Generate and download invoice on-demand (frontend jsPDF)
    const generateInvoice = async () => {
        try {
            setIsGeneratingInvoice(true);

            // Fetch vendor info on-demand for the invoice
            const supabase = createBrowserClient();
            let vendorData = null;
            if (order.vendor_id) {
                const { data } = await supabase.from("vendors").select("store_name, address_line1, address_line2, city, state, pincode, gst_number, pan_number").eq("id", order.vendor_id).single();
                vendorData = data;
            }

            // Fetch variant color/size for each item that has a variant_id
            const variantIds = (order.items || [])
                .map(item => item.variant_id)
                .filter((id): id is string => !!id);
            
            let variantMap: Record<string, { color_name?: string | null; size_name?: string | null }> = {};
            if (variantIds.length > 0) {
                const { data: variants } = await supabase
                    .from("product_variants")
                    .select("id, color:product_colors(color_name), size:product_sizes(size_name)")
                    .in("id", variantIds);
                if (variants) {
                    for (const v of variants) {
                        variantMap[v.id] = {
                            color_name: (v.color as any)?.color_name || null,
                            size_name: (v.size as any)?.size_name || null,
                        };
                    }
                }
            }

            const { generateInvoicePDF } = await import("@/lib/generate-invoice");
            const blob = await generateInvoicePDF({
                id: order.id,
                order_number: order.order_number || "",
                invoice_number: order.invoice_number,
                created_at: order.created_at,
                total_amount: Number(order.total_amount || 0),
                subtotal: Number(order.subtotal || 0),
                tax_amount: Number(order.tax_amount || 0),
                shipping_amount: Number(order.shipping_amount || 0),
                discount_amount: Number(order.discount_amount || 0),
                items: (order.items || []).map(item => ({
                    product_name: item.product_name,
                    variant_name: item.variant_name,
                    hsn_code: (item as any).hsn_code,
                    quantity: item.quantity,
                    unit_price: item.unit_price,
                    total_price: item.total_price,
                    color_name: item.variant_id ? variantMap[item.variant_id]?.color_name : null,
                    size_name: item.variant_id ? variantMap[item.variant_id]?.size_name : null,
                })),
                shipping_address: order.shipping_address || undefined,
                vendor: vendorData || undefined,
                customer_name: order.shipping_address?.full_name || order.shipping_address?.name || "Customer",
            });

            const pdfUrl = URL.createObjectURL(blob);

            // Trigger download
            const link = document.createElement("a");
            link.href = pdfUrl;
            link.download = `Invoice-${order.invoice_number || order.order_number || "draft"}.pdf`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // Attempt to open in new tab
            setTimeout(() => {
                window.open(pdfUrl, "_blank");
            }, 100);

            toast.success("Invoice downloaded!");
        } catch (err) {
            console.error("Invoice generation error:", err);
            toast.error("Failed to generate invoice");
        } finally {
            setIsGeneratingInvoice(false);
        }
    };


    // Load Razorpay script
    React.useEffect(() => {
        if (localOrder.status === "pending") {
            const script = document.createElement("script");
            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.async = true;
            document.body.appendChild(script);
            return () => {
                if (document.body.contains(script)) {
                    document.body.removeChild(script);
                }
            };
        }
    }, [order.status]);

    // Verify payment after Razorpay callback
    const verifyPayment = async (response: RazorpayPaymentResponse, orderId: string) => {
        try {
            setLoadingMessage("Verifying Payment...");
            const edgeFunctionUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/razorpay`;
            const verifyResponse = await fetch(edgeFunctionUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
                },
                body: JSON.stringify({
                    action: "verify_payment",
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                    order_id: orderId,
                }),
            });

            if (verifyResponse.ok) {
                setLoadingMessage("Payment Successful! Updating Order...");
                // Instant UI update
                setLocalOrder(prev => ({ ...prev, status: "placed" as OrderStatus }));
                
                // Clear cart state just in case
                useCartStore.getState().clearCart();
                useCartStore.getState().setCheckoutItems([]);
                
                // Instead of redirecting to a non-existent page, refresh current page
                // and then hide the loading overlay
                router.refresh();
                setTimeout(() => {
                    setIsProcessingPayment(false);
                }, 1500);
            } else {
                const errorData = await verifyResponse.json();
                console.error("Verification failed:", errorData);
                throw new Error(errorData.error || "Payment verification failed");
            }
        } catch (err: unknown) {
            console.error("Verification error:", err);
            toast.error(err instanceof Error ? err.message : "Failed to verify payment");
            setIsProcessingPayment(false);
        }
    };

    // Handle Pay Now click for pending orders
    const handlePayNow = async () => {
        const payment = (order.payments || []).find(p => p.status === 'completed' && p.gateway !== 'cash_on_delivery') || 
                        (order.payments || []).find(p => p.status === 'completed') || 
                        (order.payments?.[0] || null);
        const paymentMethod = payment?.payment_method || PaymentGateway.RAZORPAY;

        if (paymentMethod === PaymentGateway.RAZORPAY) {
            try {
                setLoadingMessage("Initializing Secure Payment...");
                setIsProcessingPayment(true);

                // Update order in database with latest totals before payment
                // This preserves "what was paid" in historical records
                const supabase = createBrowserClient();
                const { error: updateError } = await supabase
                    .from('orders')
                    .update({
                        shipping_amount: currentShippingCharge,
                        total_amount: currentTotal
                    })
                    .eq('id', order.id);

                if (updateError) {
                    console.error("Order sync error:", updateError);
                    // Continue anyway, but total might mismatch if RPC fix didn't catch it
                }

                // Create a new Razorpay order for the pending order
                const edgeFunctionUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/razorpay`;
                
                // Parallelize for speed (Industry Standard)
                const responsePromise = fetch(edgeFunctionUrl, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
                    },
                    body: JSON.stringify({
                        action: "create_order",
                        amount: currentTotal, // Edge function will multiply by 100
                        currency: "INR",
                        receipt: order.order_number || order.id,
                    }),
                });

                const response = await responsePromise;

                if (!response.ok) {
                    const errorData = await response.json();
                    throw new Error(errorData.error || "Failed to create payment order");
                }

                const razorpayOrder = await response.json();
                const razorpayOrderId = razorpayOrder.id; // Razorpay returns 'id' as the order ID

                if (!razorpayOrderId) {
                    throw new Error("Failed to initialize payment gateway");
                }

                const options: RazorpayOptions = {
                    key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                    amount: razorpayOrder.amount, // Use amount from response, which is already currentTotal * 100
                    currency: "INR",
                    name: "Glanz Platform",
                    description: `Order ${order.order_number}`,
                    order_id: razorpayOrderId,
                    handler: function (response: RazorpayPaymentResponse) {
                        verifyPayment(response, order.id);
                    },
                    prefill: {
                        name: order.shipping_address?.full_name || order.shipping_address?.name || "",
                        email: "",
                        contact: order.shipping_address?.phone || "",
                    },
                    theme: {
                        color: "#3B82F6",
                    },
                    modal: {
                        ondismiss: function () {
                            setIsProcessingPayment(false);
                        },
                    },
                };

                const rzp = new (
                    window as unknown as Window & { Razorpay: new (options: RazorpayOptions) => RazorpayInstance }
                ).Razorpay(options);
                rzp.open();
            } catch (err: unknown) {
                console.error("Payment error:", err);
                toast.error(err instanceof Error ? err.message : "Failed to initiate payment");
                setIsProcessingPayment(false);
            }
        } else {
            // For non-Razorpay payments, redirect to checkout
            router.push(`/checkout?order_id=${order.id}`);
        }
    };
    const highlightItemId = searchParams.get("itemId");

    // Stepper logic
    interface Step {
        key: string;
        label: string;
        date?: string | null; // Allow string, null, or undefined
        icon: LucideIcon;
        color?: string;
    }

    const getStatusSteps = (status: string): Step[] => {
        // Pending Payment Flow
        if (status === "pending") {
            return [
                {
                    key: "pending",
                    label: "Pending",
                    date: order.created_at,
                    icon: Clock,
                    color: "text-orange-600",
                },
                { key: "placed", label: "Order Placed", date: undefined, icon: ClipboardList },
                { key: "confirmed", label: "Order Confirmed", date: undefined, icon: CheckCircle2 },
                { key: "shipped", label: "Shipped", date: undefined, icon: Truck },
                { key: "delivered", label: "Delivered", date: undefined, icon: Home },
            ];
        }

        // Cancelled Flow
        if (status === "cancelled") {
            return [
                { key: "placed", label: "Order Placed", date: order.created_at, icon: ClipboardList },
                {
                    key: "cancelled",
                    label: "Order Cancelled",
                    date: order.updated_at,
                    icon: XCircle,
                    color: "text-red-600",
                },
            ];
        }

        // Failed Payment Flow
        if (status === "failed") {
            return [
                {
                    key: "pending",
                    label: "Pending",
                    date: order.created_at,
                    icon: Clock,
                    color: "text-orange-600",
                },
                { key: "failed", label: "Payment Failed", date: order.updated_at, icon: XCircle, color: "text-red-600" },
            ];
        }

        // Return/Refund Flow
        if (status === "returned" || status === "refunded") {
            return [
                { key: "placed", label: "Order Placed", date: order.created_at, icon: ClipboardList },
                { key: "confirmed", label: "Order Confirmed", date: order.created_at, icon: CheckCircle2 },
                { key: "packed", label: "Packed", date: undefined, icon: Package },
                { key: "shipped", label: "Shipped", date: order.shipped_at, icon: Truck },
                { key: "delivered", label: "Delivered", date: order.delivered_at, icon: Home },
                { key: "returned", label: "Returned", date: order.updated_at, icon: RotateCcw },
                ...(status === "refunded"
                    ? [{ key: "refunded", label: "Refunded", date: order.updated_at, icon: Banknote }]
                    : []),
            ];
        }

        // Standard Flow
        return [
            { key: "placed", label: "Order Placed", date: order.created_at, icon: Check },
            { key: "confirmed", label: "Order Confirmed", date: order.created_at, icon: RefreshCcw },
            { key: "packed", label: "Packed", date: undefined, icon: Package },
            { key: "shipped", label: "Shipped", date: order.shipped_at, icon: Truck },
            { key: "delivered", label: "Delivered", date: order.delivered_at, icon: Home },
        ];
    };

    const statusSteps = getStatusSteps(localOrder.status || "placed");

    const getCurrentStepIndex = (status: string, steps: typeof statusSteps) => {
        // Find the index of the current status in the steps array
        const index = steps.findIndex((step) => step.key === status);
        if (index !== -1) return index;

        // Fallback mapping for internal statuses
        switch (status) {
            case "processing":
                return steps.findIndex((s) => s.key === "packed") !== -1 
                    ? steps.findIndex((s) => s.key === "packed") 
                    : steps.findIndex((s) => s.key === "confirmed");
            default:
                // If status is passed current steps (e.g. delivered is passed packed)
                // we want to return the last completed step
                if (status === "delivered" && steps.some((s) => s.key === "delivered"))
                    return steps.findIndex((s) => s.key === "delivered");
                return 0;
        }
    };

    const currentStep = getCurrentStepIndex(localOrder.status || "placed", statusSteps);
    const payment = React.useMemo(() => {
        if (!order.payments || order.payments.length === 0) return null;
        // Prioritize completed online payments (Razorpay/Stripe)
        const onlinePayment = order.payments.find(p => 
            p.status === 'completed' && p.gateway !== 'cash_on_delivery'
        );
        if (onlinePayment) return onlinePayment;

        // Fallback to any completed payment
        const completedPayment = order.payments.find(p => p.status === 'completed');
        if (completedPayment) return completedPayment;

        // Default to the first payment record
        return order.payments[0];
    }, [order.payments]);
    const shippingName = order.shipping_address?.full_name || order.shipping_address?.name || "N/A";

    // Split items into Main and Other
    const sortedItems = [...(order.items || [])].sort((a, b) => {
        if (a.product_id === highlightItemId) return -1;
        if (b.product_id === highlightItemId) return 1;
        return 0;
    });
    const mainItem = sortedItems[0];
    const otherItems = sortedItems.slice(1);

    if (!mainItem) return null; // Should not happen given page checks

    return (
        <div className="min-h-screen pb-8 sm:pb-12 relative bg-gray-50/30">
            {/* Background Blur Overlay during Processing */}
            {/* Premium Loading Overlay */}
            {isProcessingPayment && (
                <div className="fixed inset-0 z-[100] backdrop-blur-md bg-white/40 animate-in fade-in flex flex-col items-center justify-center gap-4">
                    <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    <p className="text-primary font-black text-xs uppercase tracking-[0.2em] animate-pulse">
                        {loadingMessage}
                    </p>
                </div>
            )}
            {/* Header */}
            <div className="shadow-sm sticky top-0 z-20 w-full mb-4 sm:mb-6">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center gap-3 sm:gap-4">
                    <Link href="/orders" className="p-2 -ml-2 text-gray-500 hover:text-[#1e1b4b] transition-colors">
                        <ArrowLeft className="w-5 h-5" />
                    </Link>
                    <div>
                        <h1 className="text-[clamp(1.25rem,4vw,2.25rem)] font-black font-playfair-custom text-[#1e1b4b] tracking-tight leading-none">Order Details</h1>
                        <p className="text-gray-500 text-[9px] sm:text-xs font-black uppercase tracking-[0.15em] opacity-60">
                            ID: {order.order_number || order.id?.substring(0, 8)}
                        </p>
                    </div>
                    {["placed", "confirmed", "processing", "shipped", "delivered"].includes(localOrder.status) && (
                        <div className="ml-auto hidden sm:block">
                            <button
                                onClick={generateInvoice}
                                disabled={isGeneratingInvoice}
                                suppressHydrationWarning
                                className="cursor-pointer flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-background/70 transition-colors disabled:opacity-50"
                            >
                                {isGeneratingInvoice ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                        Generating...
                                    </>
                                ) : (
                                    <>
                                        <Download className="w-4 h-4" />
                                        Download Invoice
                                    </>
                                )}
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                {/* 2-Column Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
                    {/* LEFT COLUMN (Span 2) */}
                    <div className="lg:col-span-2 space-y-4 sm:space-y-6">
                        {/* 1. Main Ordered Item */}
                        <div className="bg-background rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
                            <div className="p-4 sm:p-5 border-b border-gray-100 bg-neutral-50/50 flex justify-between items-center">
                                <h2 className="font-black text-[10px] uppercase tracking-widest text-gray-900 leading-none">Ordered Item</h2>
                            </div>
                            <div className="p-4 sm:p-6">
                                <Link href={mainItem.product?.slug ? `/products/${mainItem.product.slug}` : "#"} className="flex gap-4 sm:gap-6 group">
                                    <div className="relative w-20 h-20 sm:w-32 sm:h-32 shrink-0 rounded-[1.5rem] overflow-hidden border border-gray-100 bg-gray-50">
                                        <Image
                                            src={resolveOrderItemImage({
                                                product_image_url: mainItem.product_image_url,
                                                variant: mainItem.variant,
                                                product: mainItem.product || undefined,
                                            })}
                                            alt={mainItem.product_name || "Product"}
                                            fill
                                            className="object-cover transition-transform duration-500 group-hover:scale-110"
                                        />
                                    </div>

                                    <div className="flex-1 min-w-0 py-0 sm:py-1">
                                        <h3 className="font-black font-playfair-custom text-gray-900 text-[clamp(0.75rem,3vw,1.125rem)] leading-tight line-clamp-2 mb-1 sm:mb-2 hover:text-primary transition-colors">
                                            {mainItem.product_name}
                                        </h3>
                                        <p className="text-[11px] sm:text-xs font-black uppercase tracking-widest text-primary/70 bg-primary/5 px-2 py-0.5 rounded-md mb-2 sm:mb-4 inline-block">
                                            {mainItem.variant_name || "Standard Size"}
                                        </p>
                                        <div className="flex flex-col mt-1 sm:mt-2">
                                            <div className="flex items-baseline gap-1.5 sm:gap-2 flex-wrap">
                                                <span className="text-sm sm:text-base md:text-lg font-black text-gray-900 tracking-tight leading-none block">
                                                    ₹{(Number(String(mainItem.total_price || 0).replace(/[₹,\s]/g, "")) || 0).toFixed(2)}
                                                </span>
                                                {mainItem.original_price &&
                                                    mainItem.original_price * mainItem.quantity > mainItem.total_price && (
                                                        <>
                                                            <span className="text-[9px] sm:text-[10px] text-gray-400 line-through decoration-gray-300 mt-0.5 block">
                                                                ₹
                                                                {(Number(
                                                                    String(
                                                                        (mainItem.original_price || 0) * (mainItem.quantity || 1) || 0,
                                                                    ).replace(/[₹,\s]/g, ""),
                                                                ) || 0).toFixed(2)}
                                                            </span>
                                                            <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-1 rounded-md">
                                                                {Math.round(
                                                                    ((mainItem.original_price * mainItem.quantity -
                                                                        mainItem.total_price) /
                                                                        (mainItem.original_price * mainItem.quantity)) *
                                                                        100,
                                                                )}
                                                                % off
                                                            </span>
                                                        </>
                                                    )}
                                            </div>
                                            {mainItem.quantity > 1 && (
                                                <p className="text-[10px] sm:text-xs text-gray-500 mt-1 font-medium">
                                                    {mainItem.quantity} items x ₹
                                                    {(Number(String(mainItem.unit_price || 0).replace(/[₹,\s]/g, "")) || 0).toFixed(2)}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                </Link>
                            </div>
                        </div>

                        {/* 2. Order Status (Below Main Item) */}
                        <div className="bg-background rounded-[2rem] shadow-sm border border-gray-100 p-6 sm:p-8">
                            <h3 className="text-xl sm:text-2xl font-black font-playfair-custom text-gray-900 tracking-tight mb-4 sm:mb-5 border-b border-gray-100 pb-4">Order Status</h3>

                            <div className="relative pl-2">
                                {statusSteps.map((step, idx) => {
                                    const isCompleted = idx <= currentStep;
                                    const isLast = idx === statusSteps.length - 1;

                                    return (
                                        <div
                                            key={step.key}
                                            className={`relative pl-6 sm:pl-8 ${!isLast ? "pb-6 sm:pb-8" : ""}`}
                                        >
                                            {/* Line */}
                                            {!isLast && (
                                                <div
                                                    className={`absolute left-[11px] top-6 bottom-0 w-0.5 ${
                                                        idx < currentStep
                                                            ? isCompleted && step.color
                                                                ? "bg-red-200"
                                                                : "bg-[#0424be]/30"
                                                            : "bg-gray-200"
                                                    }`}
                                                />
                                            )}

                                            <div className="absolute left-0 top-0">
                                                {isCompleted ? (
                                                    <div
                                                        className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center ${
                                                            step.color ? "" : "bg-secondary"
                                                        }`}
                                                    >
                                                        <step.icon
                                                            className={`w-3 h-3 sm:w-4 sm:h-4 ${step.color ? step.color : "text-white"}`}
                                                        />
                                                    </div>
                                                ) : (
                                                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 border-gray-300 flex items-center justify-center">
                                                        <step.icon className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-gray-300" />
                                                    </div>
                                                )}
                                            </div>

                                            <div>
                                                <p
                                                    className={`text-xs sm:text-sm md:text-base text-gray-500 font-medium ${isCompleted ? "font-bold text-gray-900" : ""}`}
                                                >
                                                    {step.label}
                                                </p>
                                                {/* Show date for current and past steps if available */}
                                                {(isCompleted || idx === currentStep) && step.date && (
                                                    <p className="text-[9px] sm:text-[10px] text-gray-500 mt-0.5 font-medium">
                                                        {format(new Date(step.date), "dd MMM, yyyy")}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Tracking Information */}
                            {(localOrder.tracking_number || localOrder.awb_id) && (localOrder.status === 'shipped' || localOrder.status === 'delivered') && (
                                <div className="mt-8 pt-6 border-t border-gray-100">
                                    <div className="bg-[#0424be]/[0.02] rounded-3xl border border-gray-100 p-5 sm:p-6">
                                        <div className="flex items-center gap-4 mb-6">
                                            <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-gray-100 flex items-center justify-center">
                                                <Truck className="w-6 h-6 text-[#0424be]" />
                                            </div>
                                            <div>
                                                <h4 className="text-base sm:text-lg font-black text-gray-900 uppercase tracking-widest font-playfair-custom">Tracking Information</h4>
                                                <p className="text-[10px] font-bold text-gray-400 capitalize tracking-tight mt-0.5">Stay updated on your shipment delivery status</p>
                                            </div>
                                        </div>
                                        
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                                            {localOrder.tracking_number && (
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 leading-none">Tracking Number</span>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm sm:text-base font-bold text-gray-900 font-mono bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100 w-fit">{localOrder.tracking_number}</span>
                                                        <button 
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(localOrder.tracking_number || "");
                                                                toast.success("Tracking number copied!");
                                                            }}
                                                            className="p-1.5 hover:bg-gray-100 rounded-md transition-colors text-gray-400 hover:text-primary"
                                                            title="Copy tracking number"
                                                        >
                                                            <LucideCopy className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                            {localOrder.awb_id && (
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 leading-none">AWB ID</span>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm sm:text-base font-bold text-gray-900 font-mono bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100 w-fit">{localOrder.awb_id}</span>
                                                        <button 
                                                            onClick={() => {
                                                                navigator.clipboard.writeText(localOrder.awb_id || "");
                                                                toast.success("AWB ID copied!");
                                                            }}
                                                            className="p-1.5 hover:bg-gray-100 rounded-md transition-colors text-gray-400 hover:text-primary"
                                                            title="Copy AWB ID"
                                                        >
                                                            <LucideCopy className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                            {localOrder.courier_partner_name && (
                                                <div className="flex flex-col">
                                                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 leading-none">Courier Partner</span>
                                                    <div className="flex items-center gap-2">
                                                        <Package className="w-4 h-4 text-gray-400" />
                                                        <span className="text-sm sm:text-base font-bold text-gray-900 capitalize">{localOrder.courier_partner_name}</span>
                                                    </div>
                                                </div>
                                            )}
                                            {localOrder.tracking_url && (
                                                <div className="flex flex-col justify-end">
                                                    <a 
                                                        href={localOrder.tracking_url} 
                                                        target="_blank" 
                                                        rel="noopener noreferrer"
                                                        className="inline-flex items-center justify-center gap-2 px-6 h-12 bg-gray-900 text-white text-[11px] font-black uppercase tracking-[0.2em] rounded-2xl hover:bg-[#0424be] transition-all shadow-xl shadow-gray-200 hover:shadow-[#0424be]/20 hover:scale-[1.02] w-full sm:w-fit"
                                                    >
                                                        Track Package
                                                        <ExternalLink className="w-4 h-4" />
                                                    </a>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* Pay Now Button for Pending Orders */}
                            {localOrder.status === "pending" && !order.payments?.some(p => p.status === 'completed') && (
                                <div className="mt-4 sm:mt-6 pt-4 border-t border-gray-100">
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 bg-orange-50/50 rounded-2xl border border-orange-100">
                                        <div className="flex items-start gap-3">
                                            <div className="mt-1 p-2 bg-orange-100 rounded-lg">
                                                <Clock className="w-5 h-5 text-orange-600 animate-pulse" />
                                            </div>
                                            <div>
                                                <p className="block font-black text-xs sm:text-sm text-gray-400 uppercase tracking-widest leading-none mb-1.5">Payment Pending</p>
                                                <p className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-1 rounded-md">
                                                    Complete your payment within <span className="font-black text-orange-700">{timeLeft || "30:00"}</span> to avoid order cancellation.
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={handlePayNow}
                                            disabled={isProcessingPayment || timeLeft === "Expired"}
                                            className="cursor-pointer w-full h-14 bg-primary text-white font-black text-[11px] uppercase tracking-[0.2em] rounded-2xl shadow-xl shadow-primary/20 hover:bg-primary/90 hover:shadow-2xl hover:scale-[1.02] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                                        >
                                            {isProcessingPayment ? (
                                                <>
                                                    <div className="flex gap-1.5">
                                                        <div className="w-2 h-2 bg-white/40 rounded-full animate-pulse"></div>
                                                        <div className="w-2 h-2 bg-white/60 rounded-full animate-pulse [animation-delay:0.2s]"></div>
                                                        <div className="w-2 h-2 bg-white/40 rounded-full animate-pulse [animation-delay:0.4s]"></div>
                                                    </div>
                                                </>
                                            ) : (
                                                <>
                                                    <CreditCard className="w-4 h-4" />
                                                    Pay Now
                                                </>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* 3. Other Items (Below Status) */}
                        {otherItems.length > 0 && (
                            <div className="bg-background rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
                                <div className="p-4 sm:p-5 border-b border-gray-100 bg-neutral-50/50">
                                    <h3 className="text-xl sm:text-2xl font-black font-playfair-custom text-gray-900 tracking-tight">
                                        Other Items In This Order
                                    </h3>
                                </div>
                                <div className="divide-y divide-gray-100">
                                    {otherItems.map((item) => (
                                        <div key={item.id} className="relative group/item">
                                            <Link
                                                href={
                                                    item.product?.id && order.id
                                                        ? `/orders/${order.id}?itemId=${item.product.id}`
                                                        : "#"
                                                }
                                                className="p-3 sm:p-4 flex gap-3 sm:gap-4 group hover:bg-background/70 transition-colors"
                                            >
                                                <div className="relative w-12 h-12 sm:w-20 sm:h-20 shrink-0 rounded-2xl overflow-hidden border border-gray-100 bg-gray-50">
                                                    <Image
                                                        src={resolveOrderItemImage({
                                                            product_image_url: item.product_image_url,
                                                            variant: item.variant,
                                                            product: item.product || undefined,
                                                        })}
                                                        alt={item.product_name || "Product"}
                                                        fill
                                                        className="object-cover transition-transform duration-500 group-hover:scale-110"
                                                    />
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <h4 className="font-black font-playfair-custom text-gray-900 text-[clamp(0.75rem,3vw,1.125rem)] leading-tight line-clamp-2 mb-1 group-hover:text-primary transition-colors">
                                                                {item.product_name}
                                                            </h4>
                                                            <p className="text-[10px] sm:text-xs text-gray-500 font-medium">
                                                                {item.variant_name && <span>{item.variant_name} • </span>}
                                                                Qty: {item.quantity}
                                                            </p>
                                                        </div>
                                                        <div className="flex flex-col items-end gap-2">
                                                            <p className="font-black text-xs sm:text-sm text-gray-900">
                                                                ₹{" "}
                                                                {(Number(
                                                                    String(item.total_price || 0).replace(/[₹,\s]/g, ""),
                                                                ) || 0).toFixed(2)}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    {/* Review Form Section - REMOVED */}
                                                </div>
                                            </Link>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 4. Rate your experience (Separate Section) */}
                        {localOrder.status === "delivered" && (
                            <div className="bg-background rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
                                <div className="p-4 sm:p-5 border-b border-gray-100 bg-neutral-50/50">
                                    <h3 className="text-xl sm:text-2xl font-black font-playfair-custom text-gray-900 tracking-tight">
                                        Rate your experience
                                    </h3>
                                </div>
                                <div className="divide-y divide-gray-100">
                                    {sortedItems.map((item) => (
                                        <div key={item.id} className="p-4 sm:p-6">
                                            {/* <div className="flex gap-4 mb-4">
                                                <div className="relative w-12 h-12 sm:w-16 sm:h-16 shrink-0 rounded-md overflow-hidden bg-gray-50 border border-gray-200">
                                                    <Image
                                                        src={resolveOrderItemImage({
                                                            product_image_url: item.product_image_url,
                                                            variant: item.variant,
                                                            product: item.product,
                                                        })}
                                                        alt={item.product_name}
                                                        fill
                                                        className="object-cover"
                                                    />
                                                </div>
                                                <div>
                                                    <h4 className="font-black font-playfair-custom text-gray-900 text-[clamp(0.75rem,3vw,1.125rem)] leading-tight line-clamp-1">
                                                        {item.product_name}
                                                    </h4>
                                                    <p className="text-[10px] sm:text-xs text-gray-500 mt-0.5 font-medium">{item.variant_name}</p>
                                                </div>
                                            </div> */}
                                            <ReviewForm
                                                orderId={order.id}
                                                productId={item.product?.id || item.product_id}
                                                initialData={orderReviews.find((r) => r.product_id === (item.product?.id || item.product_id))}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN (Span 1) */}
                    <div className="space-y-4 sm:space-y-6">
                        {/* 1. Shipping Address */}
                        <div className="bg-background rounded-[2rem] shadow-sm border border-gray-100 p-6 sm:p-8">
                            <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-5 border-b border-gray-100 pb-4">
                                <div className="p-2 sm:p-3 bg-blue-50 rounded-xl text-blue-600">
                                    <Truck className="w-4 h-4 sm:w-5 sm:h-5" />
                                </div>
                                <h3 className="text-xl sm:text-2xl font-black font-playfair-custom text-gray-900 tracking-tight shadow-blue-500/10">Shipping Address</h3>
                            </div>
                            <div className="pl-8 sm:pl-11">
                                <p className="font-black text-xs sm:text-sm text-gray-900 mb-1">{shippingName}</p>
                                <p className="text-[10px] sm:text-xs text-gray-500 leading-relaxed mb-2 font-medium">
                                    {order.shipping_address?.address_line1}
                                    {order.shipping_address?.address_line2 && (
                                        <>
                                            <br />
                                            {order.shipping_address.address_line2}
                                        </>
                                    )}
                                    <br />
                                    {order.shipping_address?.city}, {order.shipping_address?.state} -{" "}
                                    {order.shipping_address?.pincode || order.shipping_address?.postal_code}
                                    <br />
                                    {order.shipping_address?.country}
                                </p>
                                <p className="text-[10px] sm:text-xs text-gray-600 font-medium">
                                    Phone:{" "}
                                    <span className="text-gray-500 font-normal">{order.shipping_address?.phone}</span>
                                </p>
                            </div>
                        </div>

                        {/* 2. Payment Information */}
                        <div className="bg-background rounded-[2rem] shadow-sm border border-gray-100 p-6 sm:p-8">
                            <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-5 border-b border-gray-100 pb-4">
                                <div className="p-2 sm:p-3 bg-purple-50 rounded-xl text-purple-600">
                                    <CreditCard className="w-4 h-4 sm:w-5 sm:h-5" />
                                </div>
                                <h3 className="text-xl sm:text-2xl font-black font-playfair-custom text-gray-900 tracking-tight">Payment Information</h3>
                            </div>
                            <div className="pl-8 sm:pl-11 space-y-2 sm:space-y-3">
                                <div className="flex justify-between text-xs sm:text-sm">
                                    <span className="text-gray-500">Method</span>
                                    <span className="font-medium text-gray-900">
                                        {payment?.payment_method ||
                                            (localOrder.status === "placed" && !payment ? "Cash On Delivery" : "Online")}
                                    </span>
                                </div>
                                {payment && payment.gateway !== "cash_on_delivery" && (
                                    <>
                                        {" "}
                                        <div className="flex justify-between text-xs sm:text-sm">
                                            <span className="text-gray-500">Type</span>
                                            <span className="font-medium text-gray-900">
                                                {payment?.payment_mode ||
                                                    (localOrder.status === "placed" && !payment ? "POST-PAID" : "PRE-PAID")}
                                            </span>
                                        </div>
                                        <div className="flex justify-between items-center text-xs sm:text-sm">
                                            <span className="text-gray-500">Status</span>
                                            <span
                                                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                                    payment?.status === "completed" || localOrder.status === "placed"
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-orange-100 text-orange-700"
                                                }`}
                                            >
                                                {payment?.status === "completed" ? "PAID" : payment?.status || localOrder.status}
                                            </span>
                                        </div>
                                    </>
                                )}
                                {/* Details */}
                                {payment?.card_brand && (
                                    <div className="flex justify-between text-xs sm:text-sm">
                                        <span className="text-gray-500">Card</span>
                                        <span className="font-medium text-gray-900">
                                            {payment.card_brand} •••• {payment.card_last4}
                                        </span>
                                    </div>
                                )}
                                {payment?.upi_id && (
                                    <div className="flex justify-between text-xs sm:text-sm">
                                        <span className="text-gray-500">UPI ID</span>
                                        <span className="font-medium text-gray-900">{payment.upi_id}</span>
                                    </div>
                                )}
                                {payment?.bank_name && (
                                    <div className="flex justify-between text-xs sm:text-sm">
                                        <span className="text-gray-500">Bank</span>
                                        <span className="font-medium text-gray-900">{payment.bank_name}</span>
                                    </div>
                                )}
                                {payment?.wallet_provider && (
                                    <div className="flex justify-between text-xs sm:text-sm">
                                        <span className="text-gray-500">Wallet</span>
                                        <span className="font-medium text-gray-900">{payment.wallet_provider}</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* 3. Price Details */}
                        <div className="bg-background rounded-lg shadow-sm border border-gray-100 p-4 sm:p-5">
                            <h3 className="font-bold text-sm sm:text-base text-gray-900 mb-3 sm:mb-4 pb-2 sm:pb-3 border-b border-gray-100">
                                Price Details
                            </h3>
                            <div className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
                                {/* Individual Item Amounts */}
                                {order.items?.map((item, idx) => (
                                    <div key={idx} className="flex justify-between text-gray-600">
                                        <span className="line-clamp-1 flex-1 pr-4">
                                            {item.product_name} {item.variant_name && `(${item.variant_name})`} {item.quantity > 1 && `(x${item.quantity})`}
                                        </span>
                                        <span className="font-medium text-gray-900 shrink-0">
                                            ₹ {(Number(String(item.total_price || 0).replace(/[₹,\s]/g, "")) || 0).toFixed(2)}
                                        </span>
                                    </div>
                                ))}
                                {order.items && order.items.length > 0 && (
                                    <div className="border-t border-gray-100 my-2"></div>
                                )}

                                <div className="flex justify-between text-sm sm:text-base">
                                    <span className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">Price Subtotal (GST Included)</span>
                                    <span className="font-black text-gray-900">₹{orderItemsPrice.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-sm sm:text-base">
                                    <span className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">Shipping Charges</span>
                                    {isShippingLoading ? (
                                        <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                                    ) : currentShippingCharge > 0 ? (
                                        <span className="font-black text-gray-900">
                                            ₹{currentShippingCharge.toFixed(2)}
                                        </span>
                                    ) : (
                                        <span className="text-green-600 font-black">FREE</span>
                                    )}
                                </div>
                                {order.coupon && (
                                    <div className="flex justify-between text-sm sm:text-base bg-green-50/50 p-2 rounded-lg border border-green-100/50">
                                        <div className="flex flex-col">
                                            <span className="text-green-700 font-bold uppercase tracking-wider text-[10px]">Coupon Applied</span>
                                            <span className="text-[10px] font-medium text-green-600">{order.coupon.name} ({order.coupon.code})</span>
                                        </div>
                                        <span className="font-black text-green-600">-₹{Number(order.discount_amount || 0).toFixed(2)}</span>
                                    </div>
                                )}
                                {Number(order.discount_amount) > 0 && !order.coupon && (
                                    <div className="flex justify-between text-sm sm:text-base">
                                        <span className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">Total Discount</span>
                                        <span className="font-black text-green-600">-₹{Number(order.discount_amount).toFixed(2)}</span>
                                    </div>
                                )}
                                <div className="flex justify-between items-center pt-4 sm:pt-6 border-t border-gray-100 mt-4 sm:mt-6">
                                    <span className="font-black text-[10px] uppercase tracking-[0.3em] text-gray-500">Total Pay</span>
                                    <span className="font-black text-lg sm:text-2xl text-primary">
                                        ₹{currentTotal.toFixed(2)}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Mobile Invoice Button */}
                        {payment?.status === "completed" && (
                            <div className="sm:hidden">
                                <button
                                    onClick={generateInvoice}
                                    disabled={isGeneratingInvoice}
                                    className="w-full flex items-center justify-center gap-2 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-background hover:bg-gray-50 transition-colors disabled:opacity-50"
                                >
                                    {isGeneratingInvoice ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Generating...
                                        </>
                                    ) : (
                                        <>
                                            <Download className="w-4 h-4" />
                                            Download Invoice
                                        </>
                                    )}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
