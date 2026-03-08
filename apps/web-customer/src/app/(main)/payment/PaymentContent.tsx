"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Shield, Loader2 } from "lucide-react";
import { useCartStore } from "@/stores/use-cart-store";
import { useAuth } from "@/hooks/use-auth";
import { createBrowserClient } from "@glanz/supabase-client";
import { formatPrice } from "@/lib/formatters";
import { toast } from "sonner";
import { fetchWithRetry } from "@/lib/http";


type PaymentMethod = "razorpay" | "upi" | "card";

interface Address {
    id: string;
    type: "home" | "work" | "other";
    full_name: string;
    phone: string;
    address_line1: string;
    address_line2: string | null;
    landmark: string | null;
    city: string;
    state: string;
    country: string;
    pincode: string;
    is_default: boolean;
}

export default function PaymentContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const addressId = searchParams.get("addressId");

    const {
        checkoutItems: items,
        getCheckoutTotalPrice: getTotalPrice,
        clearCart,
        setCheckoutItems,
        isFullCartCheckout,
    } = useCartStore();
    const { user, isLoading: authLoading } = useAuth();
    const isAuthenticated = !!user;

    const [selectedPayment, setSelectedPayment] = React.useState<PaymentMethod | null>("razorpay");
    const [selectedAddress, setSelectedAddress] = React.useState<Address | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);
    const [isPlacingOrder, setIsPlacingOrder] = React.useState(false);
    const [vendorSettings, setVendorSettings] = React.useState<{ shippingCharge: number; freeShippingThreshold: number } | null>(null);

    // Calculations
    const subtotal = getTotalPrice();
    const shippingCharge = vendorSettings?.shippingCharge ?? 0;
    const shippingThreshold = vendorSettings?.freeShippingThreshold ?? 0;
    const isShippingLoading = !vendorSettings;
    const shipping = isShippingLoading ? 0 : (subtotal > (vendorSettings?.freeShippingThreshold ?? 0) || subtotal === 0) ? 0 : (vendorSettings?.shippingCharge ?? 0);
    const total = subtotal + shipping;
    const totalDiscount = items.reduce((acc, item) => {
        const original = item.originalPrice || item.price;
        return acc + (original - item.price) * item.quantity;
    }, 0);

    // Initial Checks
    React.useEffect(() => {
        if (!authLoading) {
            if (!isAuthenticated) {
                router.push("/login?redirect=/checkout");
                return;
            }
            if (!items.length) {
                router.push("/cart");
                return;
            }
            if (!addressId) {
                router.push("/checkout");
                return;
            }
        }
    }, [authLoading, isAuthenticated, items.length, addressId, router]);

    // Fetch Address
    React.useEffect(() => {
        const fetchAddress = async () => {
            if (!addressId || !user) return;
            try {
                const supabase = createBrowserClient();
                const { data, error } = await supabase.from("addresses").select("*").eq("id", addressId).single();

                if (error) throw error;
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                setSelectedAddress(data as any);
            } catch (err) {
                console.error(err);
                toast.error("Failed to load delivery address");
                router.push("/checkout");
            } finally {
                setIsLoading(false);
            }
        };

        if (user && addressId) {
            fetchAddress();
        }
    }, [user, addressId, router]);

    // Fetch Vendor Settings
    React.useEffect(() => {
        const fetchVendorSettings = async () => {
            const vendorId = items[0]?.vendorId;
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

        if (items.length > 0) {
            fetchVendorSettings();
        }
    }, [items]);

    const handlePlaceOrder = async () => {
        if (!selectedPayment || !selectedAddress || !user) return;

        try {
            setIsPlacingOrder(true);
            const supabase = createBrowserClient();

            // Get current session for token and user for security
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            const { data: { session } } = await supabase.auth.getSession();
            
            if (userError || !user || !session) {
                toast.error("Please log in again");
                router.push("/login?redirect=/checkout");
                return;
            }

            const response = await fetchWithRetry("/api/orders", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify({
                    items,
                    addressId: selectedAddress.id,
                    paymentMethod: selectedPayment,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to place order");
            }

            // Success
            toast.success("Order placed successfully!");

            if (isFullCartCheckout) {
                await clearCart();
                setCheckoutItems([]);
            } else {
                setCheckoutItems([]);
            }

            router.push(`/orders/${result.orderId}`); // Or success page
        } catch (error) {
            console.error(error);
            toast.error("Failed to place order. Please try again.");
        } finally {
            setIsPlacingOrder(false);
        }
    };

    if (isLoading || authLoading) {
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8 animate-pulse">
                <div className="flex flex-col items-center">
                    <div className="w-12 h-12 bg-gray-200 rounded-lg mb-4"></div>
                    <div className="h-4 w-32 bg-gray-200 rounded"></div>
                </div>
            </div>
    }

    return (
        <div className="min-h-screen pb-12">
            <div className="container mx-auto px-4 py-8">
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Left Column */}
                    <div className="flex-1">
                        {/* Address Summary Box */}
                        <div className="bg-white mb-4 shadow-sm rounded-sm p-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h3 className="text-gray-500 font-bold text-sm uppercase tracking-wide mb-1">
                                        Deliver to:
                                    </h3>
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-gray-900">{selectedAddress?.full_name}</span>
                                        <span className="px-1.5 py-0.5 bg-gray-100 text-gray-500 text-[10px] uppercase font-bold rounded-sm">
                                            {selectedAddress?.type}
                                        </span>
                                    </div>
                                    <p className="text-sm text-gray-600 mt-1">
                                        {selectedAddress?.address_line1}, {selectedAddress?.city} -{" "}
                                        {selectedAddress?.pincode}
                                    </p>
                                    <p className="text-sm text-gray-600 font-medium mt-1">{selectedAddress?.phone}</p>
                                </div>
                                <button
                                    onClick={() => router.push("/checkout")}
                                    className="text-primary font-medium text-sm border border-gray-200 px-4 py-2 hover:shadow-xs transition-shadow uppercase rounded-sm"
                                >
                                    Change
                                </button>
                            </div>
                        </div>

                        {/* Payment Options */}
                        <div className="bg-white shadow-sm rounded-sm overflow-hidden">
                            <div className="p-4 bg-primary text-white flex items-center gap-4">
                                <span className="bg-white text-primary font-bold px-2 py-0.5 text-xs rounded-[2px]">4</span>
                                <h3 className="font-bold text-base uppercase tracking-wide">Payment Options</h3>
                            </div>

                            <div className="p-6">
                                <div className="space-y-4">
                                    { [
                                        { id: "razorpay", label: "Online Payment", sub: "UPI, Cards, Netbanking" },
                                    ].map((method) => (
                                        <label
                                            key={method.id}
                                            className="flex items-start gap-4 cursor-pointer p-3 border border-transparent hover:bg-gray-50 rounded-md transition-colors"
                                        >
                                            <input
                                                type="radio"
                                                name="payment"
                                                value={method.id}
                                                checked={selectedPayment === method.id}
                                                onChange={() => setSelectedPayment(method.id as PaymentMethod)}
                                                className="mt-1 w-4 h-4 text-primary focus:ring-primary"
                                            />
                                            <div className="flex-1">
                                                <p className="font-medium text-gray-900 text-sm">{method.label}</p>
                                                <p className="text-xs text-gray-500 mt-0.5">{method.sub}</p>
                                            </div>
                                        </label>
                                    ))}
                                </div>

                                {selectedPayment && (
                                    <div className="mt-8 border-t border-gray-100 pt-6">
                                        <div className="flex justify-end">
                                            <button
                                                onClick={handlePlaceOrder}
                                                disabled={isPlacingOrder}
                                                className="bg-primary text-white font-bold py-3.5 px-12 text-base uppercase rounded-sm shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
                                            >
                                                {isPlacingOrder ? (
                                                    <span className="flex items-center gap-2">Processing...</span>
                                                ) : selectedPayment === "razorpay" ? (
                                                    `Pay ₹${formatPrice(total)}`
                                                ) : (
                                                    `Confirm Order`
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Price Details */}
                    <div className="lg:w-[320px] shrink-0">
                        <div className="bg-white rounded-sm shadow-sm sticky top-24">
                            <div className="p-4 border-b border-gray-100">
                                <h2 className="text-gray-500 font-bold uppercase tracking-wide text-sm">Price Details</h2>
                            </div>
                            <div className="p-4 space-y-4">
                                <div className="flex justify-between items-center text-gray-900">
                                    <span className="text-sm">Price ({items.length} items)</span>
                                    <span className="font-medium">₹{formatPrice(subtotal + totalDiscount)}</span>
                                </div>
                                <div className="flex justify-between items-center text-gray-900">
                                    <span className="text-sm">Discount</span>
                                    <span className="text-green-600 font-medium">− ₹{formatPrice(totalDiscount)}</span>
                                </div>
                                <div className="flex justify-between items-center text-gray-900">
                                    <span className="text-sm">Delivery Charges</span>
                                    {isShippingLoading ? (
                                        <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
                                    ) : (
                                        <span className="text-green-600 font-medium">
                                            {shipping === 0 ? "Free" : `₹${shipping}`}
                                        </span>
                                    )}
                                </div>

                                <div className="border-t border-dashed border-gray-200 my-4"></div>

                                <div className="flex justify-between items-center font-bold text-lg text-gray-900">
                                    <span>Total Payable</span>
                                    <span>₹{formatPrice(total)}</span>
                                </div>
                            </div>

                            <div className="p-4 border-t border-gray-100">
                                <p className="text-green-600 font-medium text-xs">
                                    You will save ₹{formatPrice(totalDiscount)} on this order
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-gray-400 font-medium uppercase tracking-wide">
                            <Shield className="w-3 h-3" />
                            Safe and Secure Payments. Easy returns.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
