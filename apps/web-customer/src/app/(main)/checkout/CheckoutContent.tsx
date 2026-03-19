"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useCartStore } from "@/stores/use-cart-store";
import { useAuth } from "@/hooks/use-auth";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";
import { PaymentGateway } from "@glanz/contracts";
import { Address, AddressForm as AddressFormType, RazorpayPaymentResponse, RazorpayOptions, RazorpayInstance } from "./_components/types";
import { AddressStep } from "./_components/AddressStep";
import { OrderSummary } from "./_components/OrderSummary";
import { CheckoutSidebar } from "./_components/CheckoutSidebar";
import { fetchWithRetry } from "@/lib/http";


const initialFormData: AddressFormType = {
    type: "home",
    full_name: "",
    phone: "",
    address_line1: "",
    address_line2: "",
    landmark: "",
    city: "",
    state: "",
    country: "India",
    pincode: "",
    is_default: false,
};

interface CheckoutContentProps {
    initialAddresses?: Address[];
}

export default function CheckoutContent({ initialAddresses = [] }: CheckoutContentProps) {
    const router = useRouter();
    const {
        items: cartItems,
        checkoutItems: items,
        getCheckoutTotalPrice: getTotalPrice,
        setCheckoutItems,
        setIsFullCartCheckout,
        isFullCartCheckout,
        clearCart,
        removeItem,
    } = useCartStore();
    const { user, isLoading: authLoading } = useAuth();
    const isAuthenticated = !!user;

    // Data State
    const [addresses, setAddresses] = React.useState<Address[]>(initialAddresses);
    const [selectedAddressId, setSelectedAddressId] = React.useState<string | null>(() => {
        if (!initialAddresses || initialAddresses.length === 0) return null;
        const defaultAddr = initialAddresses.find((a) => a.is_default);
        return defaultAddr ? defaultAddr.id : initialAddresses[0].id;
    });

    const [currentStep, setCurrentStep] = React.useState(selectedAddressId ? 2 : 1);
    const [isLoadingAddresses, setIsLoadingAddresses] = React.useState(!initialAddresses || initialAddresses.length === 0);
    const [showAddressForm, setShowAddressForm] = React.useState(false);
    const [formData, setFormData] = React.useState<AddressFormType>(initialFormData);
    const [isSavingAddress, setIsSavingAddress] = React.useState(false);
    const [isOrderPlaced, setIsOrderPlaced] = React.useState(false);
    const [processing, setProcessing] = React.useState(false);
    const [loadingMessage, setLoadingMessage] = React.useState("Initializing Secure Payment...");
    const [isMounted, setIsMounted] = React.useState(false);
    const [idempotencyKey] = React.useState(() => crypto.randomUUID());
    const [vendorSettings, setVendorSettings] = React.useState<{ shippingCharge: number; freeShippingThreshold: number } | null>(null);
    const [availableRewards, setAvailableRewards] = React.useState<Array<{
        id: string;
        coupon_id: string | null;
        is_used: boolean;
        created_at?: string;
        coupon: {
            id: string;
            code: string;
            name: string;
            expires_at: string | null;
            discount_value?: number;
            discount_type?: string;
            min_order_amount?: number;
        } | null;
        coupons: {
            id?: string;
            code: string;
            name: string;
            expires_at: string | null;
            discount_value?: number;
            discount_type?: string;
            min_order_amount?: number;
        } | null;
    }>>([]);
    const [selectedCouponId, setSelectedCouponId] = React.useState<string | null>(null);

    React.useEffect(() => {
        setIsMounted(true);
    }, []);

    // Load Razorpay script
    React.useEffect(() => {
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.async = true;
        document.body.appendChild(script);
        return () => {
            document.body.removeChild(script);
        };
    }, []);

    // Redirects
    React.useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push("/login?redirect=/checkout");
        }
    }, [authLoading, isAuthenticated, router]);

    React.useEffect(() => {
        if (!authLoading && items.length === 0 && !isOrderPlaced) {
            if (cartItems.length > 0) {
                setCheckoutItems(cartItems);
                setIsFullCartCheckout(true);
            } else {
                router.push("/cart");
            }
        }
    }, [authLoading, items.length, cartItems, router, setCheckoutItems, setIsFullCartCheckout, isOrderPlaced]);

    // Fetch addresses
    const fetchAddresses = React.useCallback(async (silent = false) => {
        if (!user) return;
        try {
            if (!silent && addresses.length === 0) setIsLoadingAddresses(true);
            const supabase = createBrowserClient();
            const { data, error } = await supabase
                .from("addresses")
                .select("*")
                .eq("user_id", user.id)
                .order("is_default", { ascending: false })
                .order("created_at", { ascending: false });

            if (error) throw error;
            setAddresses((data as Address[]) || []);

            if (!selectedAddressId) {
                const defaultAddr = (data as Address[])?.find((a) => a.is_default);
                if (defaultAddr) {
                    setSelectedAddressId(defaultAddr.id);
                    setCurrentStep(2);
                } else if (data && data.length > 0) {
                    setSelectedAddressId(data[0].id);
                    setCurrentStep(2);
                }
            }
        } catch (err: unknown) {
            console.error(err);
            toast.error("Failed to load addresses");
        } finally {
            setIsLoadingAddresses(false);
        }
    }, [user, selectedAddressId, addresses.length]);

    React.useEffect(() => {
        if (user) fetchAddresses(addresses.length > 0);
    }, [user, fetchAddresses, addresses.length]);

    React.useEffect(() => {
        const fetchRewards = async () => {
            if (!user) return;
            try {
                const response = await fetch("/api/rewards");
                if (!response.ok) return;
                const data = await response.json();
                const rewards = (data?.rewards || []) as Array<{
                    id: string;
                    coupon_id: string | null;
                    is_used: boolean;
                    created_at?: string;
                    coupon: { id: string; code: string; name: string; expires_at: string | null; discount_value?: number; discount_type?: string; min_order_amount?: number } | null;
                    coupons: { id?: string; code: string; name: string; expires_at: string | null; discount_value?: number; discount_type?: string; min_order_amount?: number } | null;
                }>;

                const usableRewards = rewards.filter(
                    (reward) =>
                        (reward.coupon || reward.coupons) &&
                        !!(reward.coupon?.id || reward.coupon_id) &&
                        !reward.is_used &&
                        (!(reward.coupon?.expires_at || reward.coupons?.expires_at) || new Date(reward.coupon?.expires_at || reward.coupons?.expires_at || "") >= new Date())
                );

                // Deduplicate by coupon_id to prevent showing same coupon multiple times
                const uniqueCoupons = new Map<string, any>();
                usableRewards.forEach(reward => {
                    const couponId = reward.coupon_id;
                    if (couponId && !uniqueCoupons.has(couponId)) {
                        uniqueCoupons.set(couponId, reward);
                    }
                });
                const deduplicatedRewards = Array.from(uniqueCoupons.values()) as typeof availableRewards;

                setAvailableRewards(deduplicatedRewards);
                if (usableRewards.length === 0) setSelectedCouponId(null);
            } catch (error) {
                console.error("Failed to fetch rewards for checkout", error);
            }
        };

        fetchRewards();
    }, [user]);

    // Fetch Vendor Settings
    React.useEffect(() => {
        const fetchVendorSettings = async () => {
            const vendorId = items[0]?.vendorId || cartItems[0]?.vendorId;
            if (!vendorId) return;

            try {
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
            }
        };

        if (items.length > 0 || cartItems.length > 0) {
            fetchVendorSettings();
        }
    }, [items, cartItems]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (type === "checkbox") {
            setFormData((prev) => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
        } else {
            setFormData((prev) => ({ ...prev, [name]: value }));
        }
    };

    const handleSaveAddress = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        try {
            setIsSavingAddress(true);
            const supabase = createBrowserClient();
            const addressData: Omit<Address, "id"> = {
                ...formData,
                user_id: user.id,
                is_default: addresses.length === 0,
            };

            const { data, error } = await supabase.from("addresses").insert(addressData).select().single();
            if (error) throw error;

            toast.success("Address added");
            setShowAddressForm(false);
            setFormData(initialFormData);
            await fetchAddresses();
            if (data) {
                setSelectedAddressId((data as Address).id);
                setCurrentStep(2);
            }
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to save address");
        } finally {
            setIsSavingAddress(false);
        }
    };

    const verifyPayment = async (response: RazorpayPaymentResponse, orderId: string) => {
        try {
            setLoadingMessage("Verifying Payment...");
            const edgeFunctionUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/razorpay`;
            const verifyResponse = await fetchWithRetry(edgeFunctionUrl, {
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
                setLoadingMessage("Payment Verified! Redirecting...");
                // Clear cart state (industry standard)
                if (isFullCartCheckout) {
                    useCartStore.getState().clearCart();
                }
                useCartStore.getState().setCheckoutItems([]);
                
                // Redirect to order details instead of non-existent confirmation
                router.replace(`/orders/${orderId}`);
                // Overlay stays active until page transition completes
            } else {
                const errorData = await verifyResponse.json();
                throw new Error(errorData.error || "Payment verification failed");
            }
        } catch (err: unknown) {
            console.error("Verification error:", err);
            toast.error(err instanceof Error ? err.message : "Failed to verify payment");
            setProcessing(false);
        }
    };

    const handlePlaceOrder = async () => {
        if (!selectedAddressId || items.length === 0) {
            toast.error("Please ensure all steps are complete");
            return;
        }

        try {
            setLoadingMessage("Initializing Secure Payment...");
            setProcessing(true);
            const supabase = createBrowserClient();
            
            // Create Order
            const { data: order, error: orderError } = await supabase.rpc("create_order_v2", {
                p_user_id: user?.id,
                p_address_id: selectedAddressId,
                p_payment_gateway: PaymentGateway.RAZORPAY,
                p_idempotency_key: idempotencyKey,
                p_coupon_id: selectedCouponId,
                p_items: items.map(item => ({
                    product_id: item.productId,
                    variant_id: item.variantId,
                    quantity: item.quantity,
                    price: item.price
                }))
            });

            if (orderError) throw orderError;

            // 1. Mark order as placed to prevent redirects
            setIsOrderPlaced(true);

            // 2. Clear items from cart (Background)
            if (isFullCartCheckout) {
                clearCart().catch(console.error);
            } else {
                Promise.all(items.map(item => removeItem(item.id))).catch(console.error);
            }

            // 3. Initiate Razorpay (Parallel with above)
            const edgeFunctionUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/razorpay`;
            const subtotalPrice = getTotalPrice();
            const shipCharge = vendorSettings?.shippingCharge ?? 0;
            const shipThreshold = vendorSettings?.freeShippingThreshold ?? 0;
            const shippingAmount = (subtotalPrice > shipThreshold || subtotalPrice === 0) ? 0 : shipCharge;
            const totalAmount = subtotalPrice + shippingAmount;

            const razorpayResponsePromise = fetchWithRetry(edgeFunctionUrl, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
                },
                body: JSON.stringify({
                    action: "create_order",
                    amount: totalAmount,
                    currency: "INR",
                    receipt: order.order_number,
                }),
            });

            const razorpayResponse = await razorpayResponsePromise;
            if (!razorpayResponse.ok) {
                const errorData = await razorpayResponse.json();
                throw new Error(errorData.error || "Failed to initialize payment gateway");
            }
            
            const razorpayOrder = await razorpayResponse.json();
            
            const options: RazorpayOptions = {
                key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                amount: razorpayOrder.amount,
                currency: "INR",
                name: "Glanz Costumes",
                description: `Order #${order.order_number}`,
                order_id: razorpayOrder.id,
                handler: (response: RazorpayPaymentResponse) => verifyPayment(response, order.id),
                prefill: {
                    name: user?.fullName || "",
                    email: user?.email || "",
                    contact: user?.phone || "",
                },
                theme: { color: "#3B82F6" },
                modal: {
                    ondismiss: () => {
                        // Don't setProcessing(false) immediately to avoid flicker
                        setLoadingMessage("Redirecting to your order...");
                        router.replace(`/orders/${order.id}`);
                    },
                },
            };

            const rzp = new (
                window as unknown as Window & { Razorpay: new (options: RazorpayOptions) => RazorpayInstance }
            ).Razorpay(options);
            rzp.open();
        } catch (err: unknown) {
            console.error(err);
            const errorMessage = err instanceof Error ? err.message : "Failed to process order";
            toast.error(errorMessage);
            setProcessing(false);
        }
    };

    if (!isMounted || ((authLoading || (isLoadingAddresses && addresses.length === 0)) && items.length > 0)) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8">
                <div className="w-full max-w-lg space-y-8 animate-pulse text-center">
                    <div className="h-64 bg-neutral-100 rounded-[2rem]"></div>
                    <div className="h-32 bg-neutral-100 rounded-[2rem]"></div>
                    <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">Syncing your checkout...</p>
                </div>
            </div>
        );
    }

    if (!authLoading && items.length === 0 && !isOrderPlaced) {
        return null; // Redirect handled by useEffect
    }

    const subtotal = getTotalPrice();
    const isShippingLoading = !vendorSettings;
    const shippingCharge = vendorSettings?.shippingCharge ?? 0;
    const shippingThreshold = vendorSettings?.freeShippingThreshold ?? 0;
    const shipping = isShippingLoading ? 0 : (subtotal > shippingThreshold || subtotal === 0) ? 0 : shippingCharge;
    const totalDiscount = items.reduce((acc, item) => acc + ((item.originalPrice || item.price) - item.price) * item.quantity, 0);
    const total = subtotal + shipping;

    return (
        <div className="bg-background min-h-screen pb-12 safe-area-pb">
            {processing && (
                <div className="fixed inset-0 z-[100] backdrop-blur-md bg-white/40 animate-in fade-in flex flex-col items-center justify-center gap-4">
                    <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                    <p className="text-primary font-black text-xs uppercase tracking-[0.2em] animate-pulse">
                        {loadingMessage}
                    </p>
                </div>
            )}
            
            <div className="container mx-auto px-4 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-6">
                        <AddressStep
                            currentStep={currentStep}
                            addresses={addresses}
                            selectedAddressId={selectedAddressId}
                            showAddressForm={showAddressForm}
                            formData={formData}
                            isSavingAddress={isSavingAddress}
                            onSelectAddress={(id) => {
                                setSelectedAddressId(id);
                                setTimeout(() => setCurrentStep(2), 300);
                            }}
                            onShowForm={() => setShowAddressForm(true)}
                            onHideForm={() => setShowAddressForm(false)}
                            onFormChange={handleInputChange}
                            onFormSubmit={handleSaveAddress}
                            setFormData={setFormData}
                            onGoToStep={setCurrentStep}
                        />

                        <OrderSummary
                            currentStep={currentStep}
                            items={items}
                            selectedAddressId={selectedAddressId}
                        />
                    </div>

                    <CheckoutSidebar
                        subtotal={subtotal}
                        shipping={shipping}
                        totalDiscount={totalDiscount}
                        total={total}
                        processing={processing}
                        onPlaceOrder={handlePlaceOrder}
                        currentStep={currentStep}
                        selectedAddressId={selectedAddressId}
                        isShippingLoading={isShippingLoading}
                        availableRewards={availableRewards.filter((reward) => !!(reward.coupon?.id || reward.coupon_id))}
                        selectedRewardId={selectedCouponId}
                        onSelectReward={setSelectedCouponId}
                    />
                </div>
            </div>
        </div>
    );
}
