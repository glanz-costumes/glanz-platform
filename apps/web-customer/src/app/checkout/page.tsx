"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-provider";
import { PaymentGateway } from "@glanz/contracts";

interface CartItem {
    id: string;
    product_id: string;
    variant_id?: string;
    name: string;
    price: number;
    originalPrice?: number;
    image: string;
    variant: string;
    quantity: number;
}

interface Address {
    id: string;
    full_name: string;
    phone: string;
    address_line1: string;
    address_line2?: string | null;
    landmark?: string | null;
    city: string;
    state: string;
    pincode: string;
    country: string;
    type: string;
    is_default: boolean;
}

export default function CheckoutPage() {
    const router = useRouter();
    const { user, isLoading: authLoading } = useAuth();
    const [cartItems, setCartItems] = useState<CartItem[]>([]);
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [selectedAddressId, setSelectedAddressId] = useState<string>("");
    const [paymentMethod, setPaymentMethod] = useState<PaymentGateway>(PaymentGateway.RAZORPAY);
    const [customerNotes, setCustomerNotes] = useState("");
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Load cart and addresses
    useEffect(() => {
        if (authLoading) return;

        if (!user) {
            router.push("/auth/signin?redirect=/checkout");
            return;
        }

        const loadData = async () => {
            try {
                setLoading(true);

                // Load cart from localStorage (for now - can be moved to API later)
                const cartData = localStorage.getItem("cart");
                if (cartData) {
                    const items = JSON.parse(cartData);
                    setCartItems(items);
                } else {
                    router.push("/cart");
                    return;
                }

                // Load addresses
                const addressesRes = await fetch("/api/account/addresses");
                if (addressesRes.ok) {
                    const data = await addressesRes.json();
                    setAddresses(data.addresses || []);
                    const defaultAddress = data.addresses?.find((a: Address) => a.is_default);
                    if (defaultAddress) {
                        setSelectedAddressId(defaultAddress.id);
                    } else if (data.addresses?.length > 0) {
                        setSelectedAddressId(data.addresses[0].id);
                    }
                }
            } catch (err) {
                console.error("Error loading checkout data:", err);
                setError("Failed to load checkout data");
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, [user, authLoading, router]);

    // Calculate totals
    const subtotal = cartItems.reduce((acc, item) => acc + item.price * item.quantity, 0);
    const shipping = subtotal > 1999 ? 0 : 99;
    const tax = subtotal * 0.18; // 18% GST
    const total = subtotal + shipping + tax;

    // Handle checkout
    const handleCheckout = async () => {
        if (!selectedAddressId) {
            setError("Please select a shipping address");
            return;
        }

        if (cartItems.length === 0) {
            setError("Your cart is empty");
            return;
        }

        try {
            setProcessing(true);
            setError(null);

            const orderData = {
                items: cartItems.map((item) => ({
                    product_id: item.product_id,
                    variant_id: item.variant_id,
                    quantity: item.quantity,
                })),
                shipping_address_id: selectedAddressId,
                customer_notes: customerNotes || undefined,
                payment_method: paymentMethod,
            };

            const response = await fetch("/api/orders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(orderData),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.error || "Failed to create order");
            }

            const { order, payment } = await response.json();

            // Clear cart
            localStorage.removeItem("cart");

            // Redirect based on payment method
            if (paymentMethod === PaymentGateway.CASH_ON_DELIVERY) {
                router.push(`/orders/${order.id}/confirmation`);
            } else if (payment.payment_url) {
                // Redirect to payment gateway
                window.location.href = payment.payment_url;
            } else {
                router.push(`/orders/${order.id}/confirmation`);
            }
        } catch (err: any) {
            console.error("Checkout error:", err);
            setError(err.message || "Failed to process checkout");
            setProcessing(false);
        }
    };

    if (authLoading || loading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-[var(--primary)] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading checkout...</p>
                </div>
            </div>
        );
    }

    if (cartItems.length === 0) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
                <div className="text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">Your cart is empty</h1>
                    <p className="text-gray-500 mb-8">Add items to your cart to proceed with checkout</p>
                    <Link
                        href="/products"
                        className="px-6 py-3 bg-[var(--primary)] text-white font-semibold rounded-lg hover:bg-[var(--primary)]/90 transition-colors"
                    >
                        Continue Shopping
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-gray-50 min-h-screen pb-12">
            <div className="container mx-auto px-6 py-8">
                <h1 className="text-3xl font-bold text-gray-900 mb-8">Checkout</h1>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-red-800">{error}</p>
                    </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Content */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Shipping Address */}
                        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Shipping Address</h2>

                            {addresses.length === 0 ? (
                                <div className="text-center py-8">
                                    <p className="text-gray-500 mb-4">No addresses found</p>
                                    <Link
                                        href="/account/addresses"
                                        className="text-[var(--primary)] hover:underline font-medium"
                                    >
                                        Add New Address
                                    </Link>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {addresses.map((address) => (
                                        <label
                                            key={address.id}
                                            className={`block p-4 border-2 rounded-lg cursor-pointer transition-all ${
                                                selectedAddressId === address.id
                                                    ? "border-[var(--primary)] bg-blue-50"
                                                    : "border-gray-200 hover:border-gray-300"
                                            }`}
                                        >
                                            <input
                                                type="radio"
                                                name="address"
                                                value={address.id}
                                                checked={selectedAddressId === address.id}
                                                onChange={(e) => setSelectedAddressId(e.target.value)}
                                                className="sr-only"
                                            />
                                            <div className="flex items-start justify-between">
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <p className="font-semibold text-gray-900">{address.full_name}</p>
                                                        {address.is_default && (
                                                            <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                                                                Default
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-sm text-gray-600">{address.address_line1}</p>
                                                    {address.address_line2 && (
                                                        <p className="text-sm text-gray-600">{address.address_line2}</p>
                                                    )}
                                                    <p className="text-sm text-gray-600">
                                                        {address.city}, {address.state} - {address.pincode}
                                                    </p>
                                                    <p className="text-sm text-gray-600 mt-1">Phone: {address.phone}</p>
                                                </div>
                                            </div>
                                        </label>
                                    ))}
                                    <Link
                                        href="/account/addresses"
                                        className="block text-center py-3 text-[var(--primary)] hover:underline font-medium border-2 border-dashed border-gray-300 rounded-lg"
                                    >
                                        + Add New Address
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Payment Method */}
                        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Payment Method</h2>
                            <div className="space-y-3">
                                <label
                                    className={`block p-4 border-2 rounded-lg cursor-pointer transition-all ${
                                        paymentMethod === PaymentGateway.RAZORPAY
                                            ? "border-[var(--primary)] bg-blue-50"
                                            : "border-gray-200 hover:border-gray-300"
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="payment"
                                        value={PaymentGateway.RAZORPAY}
                                        checked={paymentMethod === PaymentGateway.RAZORPAY}
                                        onChange={(e) => setPaymentMethod(e.target.value as PaymentGateway)}
                                        className="sr-only"
                                    />
                                    <div className="flex items-center gap-3">
                                        <div className="w-5 h-5 rounded-full border-2 border-[var(--primary)] flex items-center justify-center">
                                            {paymentMethod === PaymentGateway.RAZORPAY && (
                                                <div className="w-3 h-3 rounded-full bg-[var(--primary)]"></div>
                                            )}
                                        </div>
                                        <span className="font-medium text-gray-900">Razorpay (Card, UPI, Net Banking)</span>
                                    </div>
                                </label>
                                <label
                                    className={`block p-4 border-2 rounded-lg cursor-pointer transition-all ${
                                        paymentMethod === PaymentGateway.CASH_ON_DELIVERY
                                            ? "border-[var(--primary)] bg-blue-50"
                                            : "border-gray-200 hover:border-gray-300"
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="payment"
                                        value={PaymentGateway.CASH_ON_DELIVERY}
                                        checked={paymentMethod === PaymentGateway.CASH_ON_DELIVERY}
                                        onChange={(e) => setPaymentMethod(e.target.value as PaymentGateway)}
                                        className="sr-only"
                                    />
                                    <div className="flex items-center gap-3">
                                        <div className="w-5 h-5 rounded-full border-2 border-[var(--primary)] flex items-center justify-center">
                                            {paymentMethod === PaymentGateway.CASH_ON_DELIVERY && (
                                                <div className="w-3 h-3 rounded-full bg-[var(--primary)]"></div>
                                            )}
                                        </div>
                                        <span className="font-medium text-gray-900">Cash on Delivery</span>
                                    </div>
                                </label>
                            </div>
                        </div>

                        {/* Order Notes */}
                        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                            <h2 className="text-xl font-bold text-gray-900 mb-4">Order Notes (Optional)</h2>
                            <textarea
                                value={customerNotes}
                                onChange={(e) => setCustomerNotes(e.target.value)}
                                placeholder="Any special instructions for your order..."
                                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[var(--primary)] focus:border-[var(--primary)] resize-none"
                                rows={4}
                            />
                        </div>
                    </div>

                    {/* Order Summary */}
                    <div className="lg:sticky lg:top-24">
                        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                            <h2 className="text-xl font-bold text-gray-900 mb-6">Order Summary</h2>

                            {/* Items */}
                            <div className="space-y-4 mb-6">
                                {cartItems.map((item) => (
                                    <div key={item.id} className="flex gap-4">
                                        <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                                            <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium text-gray-900 truncate">{item.name}</p>
                                            <p className="text-sm text-gray-500">{item.variant}</p>
                                            <p className="text-sm text-gray-600">Qty: {item.quantity}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-semibold text-gray-900">
                                                ₹{(item.price * item.quantity).toLocaleString()}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Totals */}
                            <div className="space-y-3 pt-6 border-t border-gray-200">
                                <div className="flex justify-between text-gray-600">
                                    <span>Subtotal</span>
                                    <span className="font-medium text-gray-900">₹{subtotal.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between text-gray-600">
                                    <span>Shipping</span>
                                    <span className="font-medium text-gray-900">
                                        {shipping === 0 ? (
                                            <span className="text-green-600">Free</span>
                                        ) : (
                                            `₹${shipping}`
                                        )}
                                    </span>
                                </div>
                                <div className="flex justify-between text-gray-600">
                                    <span>Tax (GST)</span>
                                    <span className="font-medium text-gray-900">₹{tax.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                                    <span className="font-bold text-lg text-gray-900">Total</span>
                                    <span className="font-bold text-xl text-[var(--primary)]">₹{total.toFixed(2)}</span>
                                </div>
                            </div>

                            {/* Checkout Button */}
                            <button
                                onClick={handleCheckout}
                                disabled={processing || !selectedAddressId}
                                className="w-full mt-6 h-14 bg-[var(--primary)] text-white font-bold text-lg rounded-xl shadow-lg shadow-[var(--primary)]/20 hover:bg-[var(--primary)]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                            >
                                {processing ? (
                                    <>
                                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        Place Order
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M13 7l5 5m0 0l-5 5m5-5H6"
                                            />
                                        </svg>
                                    </>
                                )}
                            </button>

                            <p className="text-xs text-gray-500 text-center mt-4">
                                By placing this order, you agree to our Terms & Conditions
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

