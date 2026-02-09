"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus, Shield } from "lucide-react";
import { useCartStore } from "@/stores/use-cart-store";
import { useAuth } from "@/hooks/use-auth";
import { createBrowserClient } from "@glanz/supabase-client";
import { formatPrice } from "@/lib/formatters";
import { toast } from "sonner";
import { PaymentGateway } from "@glanz/contracts";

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
    user_id?: string;
}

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

interface AddressForm {
    type: "home" | "work" | "other";
    full_name: string;
    phone: string;
    address_line1: string;
    address_line2: string;
    landmark: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
    is_default: boolean;
}

const initialFormData: AddressForm = {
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
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    initialAddresses?: any[];
}

export default function CheckoutContent({ initialAddresses = [] }: CheckoutContentProps) {
    const router = useRouter();
    const {
        items: cartItems,
        checkoutItems: items, // Alias to items to minimize changes
        getCheckoutTotalPrice: getTotalPrice,
        updateCheckoutQuantity: updateQuantity,
        removeCheckoutItem: removeItem,
        setCheckoutItems,
        setIsFullCartCheckout,
        isFullCartCheckout,
    } = useCartStore();
    const { user, isLoading: authLoading } = useAuth();
    const isAuthenticated = !!user;

    // Data State
    const [addresses, setAddresses] = React.useState<Address[]>(initialAddresses);

    // Determine initial selected address and step
    const getInitialSelectedId = () => {
        if (!initialAddresses || initialAddresses.length === 0) return null;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const defaultAddr = initialAddresses.find((a: any) => a.is_default);
        return defaultAddr ? defaultAddr.id : initialAddresses[0].id;
    };

    const initialSelectedId = getInitialSelectedId();
    const [selectedAddressId, setSelectedAddressId] = React.useState<string | null>(initialSelectedId);

    // Always start at Step 1 to ensure address is explicitly confirmed/seen as requested
    const [currentStep, setCurrentStep] = React.useState(1);

    // If we have initial data, we aren't loading addresses (unless we want to re-fetch/sync in background)
    const [isLoadingAddresses, setIsLoadingAddresses] = React.useState(!initialAddresses || initialAddresses.length === 0);

    // Address Form State
    const [showAddressForm, setShowAddressForm] = React.useState(false);
    const [formData, setFormData] = React.useState<AddressForm>(initialFormData);
    const [isSavingAddress, setIsSavingAddress] = React.useState(false);

    // Order Success State (to prevent redirect loop)
    const [isOrderPlaced, setIsOrderPlaced] = React.useState(false);

    // Payment State
    const [paymentMethod, setPaymentMethod] = React.useState<string>(PaymentGateway.RAZORPAY);
    const [processing, setProcessing] = React.useState(false);

    // Calculations
    const subtotal = getTotalPrice();
    const shipping = subtotal > 1999 ? 0 : 99;

    const total = subtotal + shipping;
    const totalDiscount = items.reduce((acc, item) => {
        const original = item.originalPrice || item.price;
        return acc + (original - item.price) * item.quantity;
    }, 0);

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
        // If no checkout items, try to load from main cart
        if (!authLoading && items.length === 0 && !isOrderPlaced) {
            if (cartItems.length > 0) {
                setCheckoutItems(cartItems);
                setIsFullCartCheckout(true);
            } else {
                // Wait a moment for potential async cart fetch to complete
                const timer = setTimeout(() => {
                    // Check directly from store state to get latest value
                    const currentItems = useCartStore.getState().items;
                    if (currentItems.length === 0 && !isOrderPlaced) {
                        router.push("/cart");
                    } else {
                        setCheckoutItems(currentItems);
                        setIsFullCartCheckout(true);
                    }
                }, 1000); // 1 second grace period
                return () => clearTimeout(timer);
            }
        }
    }, [authLoading, items.length, cartItems, router, setCheckoutItems, setIsFullCartCheckout, isOrderPlaced]);

    // Fetch addresses
    const fetchAddresses = React.useCallback(async () => {
        if (!user) return;
        try {
            setIsLoadingAddresses(true);
            const supabase = createBrowserClient();
            const { data, error } = await supabase
                .from("addresses")
                .select("*")
                .eq("user_id", user.id)
                .order("is_default", { ascending: false })
                .order("created_at", { ascending: false });

            if (error) throw error;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            setAddresses((data as any[]) || []);

            // Auto-select
            if (!selectedAddressId) {
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const defaultAddr = (data as any[])?.find((a) => a.is_default);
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
    }, [user, selectedAddressId]);

    React.useEffect(() => {
        if (user) fetchAddresses();
    }, [user, fetchAddresses]);

    // Handle Address Save
    const handleSaveAddress = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        // Enhanced validation
        const requiredFields: (keyof AddressForm)[] = [
            "full_name",
            "phone",
            "pincode",
            "address_line1",
            "city",
            "state",
        ];
        const missing = requiredFields.filter((f) => !formData[f]);

        if (missing.length > 0) {
            toast.error("Please fill all mandatory fields marked with *");
            return;
        }

        if (formData.phone.length !== 10) {
            toast.error("Please enter a valid 10-digit phone number");
            return;
        }

        if (formData.pincode.length !== 6) {
            toast.error("Please enter a valid 6-digit pincode");
            return;
        }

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
                setCurrentStep(2); // Auto-advance to summary
            }
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to save address");
        } finally {
            setIsSavingAddress(false);
        }
    };

    // Pre-fill user info when form opens
    React.useEffect(() => {
        if (showAddressForm && user && !formData.full_name) {
            setFormData((prev) => ({
                ...prev,
                full_name: user.fullName || "",
                phone: user.phone || "",
            }));
        }
    }, [showAddressForm, user, formData.full_name]);

    // Pincode Autofill Logic
    React.useEffect(() => {
        const fetchPincodeDetails = async (pin: string) => {
            try {
                const response = await fetch(`https://api.postalpincode.in/pincode/${pin}`);
                const data = await response.json();

                if (data?.[0]?.Status === "Success") {
                    const details = data[0].PostOffice[0];
                    setFormData((prev) => ({
                        ...prev,
                        city: details.District || details.Taluk || "",
                        state: details.State || "",
                    }));
                }
            } catch (err) {
                console.error("Pincode fetch error:", err);
            }
        };

        if (formData.pincode.length === 6) {
            fetchPincodeDetails(formData.pincode);
        }
    }, [formData.pincode]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (type === "checkbox") {
            setFormData((prev) => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
        } else {
            setFormData((prev) => ({
                ...prev,
                [name]: value,
            }));
        }
    };

    const selectedAddress = addresses.find((a) => a.id === selectedAddressId);

    // Show loading only if we have items but auth is still loading
    // Don't block if items are empty - let the redirect handle it
    if ((authLoading || isLoadingAddresses) && items.length > 0) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8 animate-pulse">
                <div className="w-12 h-12 bg-gray-100 rounded-lg mb-4"></div>
                <div className="h-4 w-32 bg-gray-100 rounded mb-2"></div>
                <div className="h-3 w-48 bg-gray-100 rounded"></div>
            </div>
        );
    }

    // If no items and not loading, show empty state (will redirect)
    if (!authLoading && items.length === 0 && !isOrderPlaced) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center px-4">
                <div className="text-center">
                    <p className="text-sm sm:text-base text-gray-600 mb-3 sm:mb-4">Your cart is empty</p>
                    <button
                        onClick={() => router.push("/cart")}
                        className="px-8 py-2.5 bg-primary text-white text-sm font-bold uppercase tracking-wider rounded-full shadow-sm hover:shadow-md transition-all"
                    >
                        Explore Products
                    </button>
                </div>
            </div>
        );
    }

    const renderAddressStep = () => {
        const isActive = currentStep === 1; // Changed from 2

        if (!isActive) {
            // Compressed View
            return (
                <div className="bg-background mb-3 sm:mb-4 shadow-sm rounded-2xl overflow-hidden border border-gray-100">
                    <div className="p-3 sm:p-4 flex items-start justify-between gap-2">
                        <div className="flex gap-2 sm:gap-4">
                            <div className="bg-background text-primary font-bold px-1.5 sm:px-2 py-0.5 h-5 sm:h-6 text-[10px] sm:text-xs flex items-center justify-center rounded-[2px]">
                                1
                            </div>
                            <div>
                                <div className="flex items-center gap-2 sm:gap-4 mb-1">
                                    <h3 className="text-gray-500 font-bold text-xs sm:text-base uppercase tracking-wide">
                                        Delivery Address
                                    </h3>
                                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
                                </div>
                                {selectedAddress && (
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-2 text-xs sm:text-sm">
                                        <span className="font-semibold text-gray-900">{selectedAddress.full_name}</span>
                                        <span className="hidden sm:inline text-gray-300">|</span>
                                        <span className="text-gray-600 line-clamp-1">
                                            {selectedAddress.address_line1}, {selectedAddress.city} -{" "}
                                            {selectedAddress.pincode}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={() => setCurrentStep(1)} // Changed from 2
                            className="text-primary font-bold text-[10px] sm:text-xs border border-primary/20 px-3 sm:px-5 py-1.5 sm:py-2 transition-all uppercase rounded-full shrink-0 hover:bg-primary/5"
                        >
                            Change
                        </button>
                    </div>
                </div>
            );
        }

        // Active View
        return (
            <div className="bg-background mb-3 sm:mb-4 shadow-sm rounded-2xl overflow-hidden border border-gray-100">
                <div className="p-3 sm:p-4 bg-primary text-white flex items-center gap-2 sm:gap-4">
                    <span className="bg-background text-primary font-bold px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs rounded-lg">
                        1
                    </span>
                    <h3 className="font-bold text-sm sm:text-base uppercase tracking-wide">Delivery Address</h3>
                </div>

                <div className="p-4 sm:p-6">
                    {/* Loading State */}
                    {isLoadingAddresses && (
                        <div className="py-6 sm:py-8 text-center text-gray-500 text-xs sm:text-sm">
                            Loading addresses...
                        </div>
                    )}

                    {/* Address List */}
                    {!showAddressForm &&
                        !isLoadingAddresses &&
                        addresses.map((addr) => (
                            <div
                                key={addr.id}
                                className="border-b border-gray-100 last:border-0 py-3 sm:py-4 flex items-start gap-3 sm:gap-4"
                            >
                                <input
                                    type="radio"
                                    name="address"
                                    checked={selectedAddressId === addr.id}
                                    onChange={() => setSelectedAddressId(addr.id)}
                                    className="mt-0.5 sm:mt-1 w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary focus:ring-primary cursor-pointer"
                                />
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 sm:gap-3 mb-1.5 sm:mb-2 flex-wrap">
                                        <span className="font-semibold text-gray-900 text-sm sm:text-base">
                                            {addr.full_name}
                                        </span>
                                        <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-[8px] sm:text-[10px] uppercase font-bold rounded-full tracking-wide">
                                            {addr.type}
                                        </span>
                                        <span className="text-gray-900 font-medium text-xs sm:text-sm">{addr.phone}</span>
                                    </div>
                                    <p className="text-xs sm:text-sm text-gray-600 mb-3 sm:mb-4">
                                        {addr.address_line1}, {addr.address_line2 ? addr.address_line2 + ", " : ""}
                                        {addr.city}, {addr.state} - <span className="font-semibold">{addr.pincode}</span>
                                    </p>

                                    {selectedAddressId === addr.id && (
                                        <button
                                            onClick={() => setCurrentStep(2)}
                                            className="bg-primary text-white font-bold py-2.5 sm:py-3 px-6 sm:px-10 text-xs sm:text-sm uppercase rounded-full shadow-sm hover:shadow-md active:scale-95 transition-all"
                                        >
                                            Deliver Here
                                        </button>
                                    )}
                                </div>
                                {selectedAddressId === addr.id && (
                                    <button className="text-primary font-semibold text-[10px] sm:text-xs uppercase tracking-wide hover:underline shrink-0">
                                        Edit
                                    </button>
                                )}
                            </div>
                        ))}

                    {/* Add New Trigger */}
                    {!showAddressForm && (
                        <div
                            onClick={() => setShowAddressForm(true)}
                            className="py-3 sm:py-4 flex items-center gap-2 sm:gap-3 cursor-pointer text-primary hover:bg-gray-50 -mx-4 sm:-mx-6 px-4 sm:px-6 mt-2 border-t border-gray-100"
                        >
                            <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                            <span className="font-semibold text-xs sm:text-sm">Add a new address</span>
                        </div>
                    )}

                    {/* Add New Form */}
                    {showAddressForm && (
                        <div className="p-3 sm:p-4 -mx-2 rounded-2xl border border-blue-100 bg-blue-50/10">
                            <h4 className="font-semibold text-xs sm:text-sm text-gray-700 mb-3 sm:mb-4 uppercase tracking-wide">
                                Add New Address
                            </h4>
                            <form onSubmit={handleSaveAddress} className="space-y-3 sm:space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                                    <input
                                        name="full_name"
                                        placeholder="Name*"
                                        required
                                        value={formData.full_name}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-200 p-2.5 sm:p-3 rounded-xl bg-gray-50/50 outline-none focus:border-primary focus:bg-white transition-all text-xs sm:text-sm"
                                    />
                                    <input
                                        name="phone"
                                        placeholder="10-digit mobile number*"
                                        required
                                        maxLength={10}
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-200 p-2.5 sm:p-3 rounded-xl bg-gray-50/50 outline-none focus:border-primary focus:bg-white transition-all text-xs sm:text-sm"
                                    />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                                    <input
                                        name="pincode"
                                        placeholder="Pincode*"
                                        required
                                        maxLength={6}
                                        value={formData.pincode}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-200 p-2.5 sm:p-3 rounded-xl bg-gray-50/50 outline-none focus:border-primary focus:bg-white transition-all text-xs sm:text-sm"
                                    />
                                    <input
                                        name="city"
                                        placeholder="City/District/Town*"
                                        required
                                        value={formData.city}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-200 p-2.5 sm:p-3 rounded-xl bg-gray-50/50 outline-none focus:border-primary focus:bg-white transition-all text-xs sm:text-sm"
                                    />
                                </div>
                                <textarea
                                    name="address_line1"
                                    placeholder="Address (Area and Street)*"
                                    required
                                    value={formData.address_line1}
                                    onChange={handleInputChange}
                                    rows={3}
                                    className="w-full border border-gray-200 p-2.5 sm:p-3 rounded-xl bg-gray-50/50 outline-none focus:border-primary focus:bg-white transition-all text-xs sm:text-sm resize-none"
                                />
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                                    <input
                                        name="state"
                                        placeholder="State*"
                                        required
                                        value={formData.state}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-200 p-2.5 sm:p-3 rounded-xl bg-gray-50/50 outline-none focus:border-primary focus:bg-white transition-all text-xs sm:text-sm"
                                    />
                                    <input
                                        name="landmark"
                                        placeholder="Landmark (Optional)"
                                        value={formData.landmark}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-200 p-2.5 sm:p-3 rounded-xl bg-gray-50/50 outline-none focus:border-primary focus:bg-white transition-all text-xs sm:text-sm"
                                    />
                                </div>

                                <div className="flex flex-wrap gap-2 sm:gap-4 items-center mb-2">
                                    <label className="text-gray-500 text-[10px] sm:text-xs uppercase font-bold tracking-wide">
                                        Address Type
                                    </label>
                                    <div className="flex gap-3 sm:gap-4">
                                        {["home", "work", "other"].map((t) => (
                                            <label key={t} className="flex items-center gap-1.5 sm:gap-2 cursor-pointer">
                                                <input
                                                    type="radio"
                                                    name="type"
                                                    value={t}
                                                    checked={formData.type === t}
                                                    onChange={handleInputChange}
                                                    className="text-primary focus:ring-primary w-3.5 h-3.5 sm:w-4 sm:h-4"
                                                />
                                                <span className="text-xs sm:text-sm capitalize text-gray-700">{t}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                                    <button
                                        type="submit"
                                        disabled={isSavingAddress}
                                        className="bg-primary text-white font-bold py-3 px-8 text-xs sm:text-sm uppercase rounded-full shadow-lg shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5 transition-all"
                                    >
                                        Save and Deliver Here
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowAddressForm(false)}
                                        className="text-gray-500 font-bold py-3 px-8 text-xs sm:text-sm uppercase border border-gray-200 rounded-full hover:bg-gray-50 transition-all"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    const handleContinueToPayment = () => {
        if (selectedAddressId) {
            setPaymentMethod(PaymentGateway.RAZORPAY); // Ensure Razorpay is default
            setCurrentStep(3);
        } else {
            toast.error("Please select a delivery address");
            setCurrentStep(1);
        }
    };

    const verifyPayment = async (response: RazorpayPaymentResponse, orderId: string) => {
        try {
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
                // Increment order_count for products in this order
                try {
                    await fetch(`/api/orders/${orderId}/increment-order-count`, {
                        method: "POST",
                        headers: {
                            Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
                        },
                    });
                } catch (err) {
                    // Non-critical error, log but don't fail the payment flow
                    console.error("Failed to increment order count:", err);
                }

                // Send confirmation email
                // Fire and forget - don't block UI
                fetch(`/api/orders/${orderId}/confirmation-email`, {
                    method: "POST",
                }).catch((err) => console.error("Failed to send confirmation email:", err));

                toast.success("Payment successful!");

                // Prevent redirect to cart
                setIsOrderPlaced(true);

                // Clear cart
                if (isFullCartCheckout) {
                    useCartStore.getState().clearCart();
                }
                useCartStore.getState().setCheckoutItems([]);

                // Redirect to confirmation page
                router.push(`/orders/${orderId}/confirmation`);
            } else {
                const errorData = await verifyResponse.json();
                console.error("Verification failed:", errorData);
                throw new Error(errorData.error || "Payment verification failed");
            }
        } catch (err: unknown) {
            console.error("Verification error:", err);
            toast.error(err instanceof Error ? err.message : "Failed to verify payment");
            setProcessing(false);
        }
    };

    const handlePlaceOrder = async () => {
        // Re-check store directly to prevent duplicate orders (in case user navigated back)
        const currentCheckoutItems = useCartStore.getState().checkoutItems;
        if (currentCheckoutItems.length === 0) {
            toast.error("Your cart is empty. This order may have already been placed.");
            router.push("/cart");
            return;
        }

        if (!selectedAddressId) {
            toast.error("Please select a delivery address");
            setCurrentStep(1);
            return;
        }

        if (items.length === 0) {
            toast.error("Your cart is empty");
            return;
        }

        try {
            setProcessing(true);

            const orderData = {
                items: items.map((item) => ({
                    product_id: item.productId,
                    variant_id: item.variantId,
                    quantity: item.quantity,
                })),
                shipping_address_id: selectedAddressId,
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

            const { order, razorpay_order_id } = await response.json();

            // Prevent redirect to cart
            setIsOrderPlaced(true);

            // Clear cart immediately after order creation (even if payment pending)
            if (isFullCartCheckout) {
                useCartStore.getState().clearCart();
            }
            useCartStore.getState().setCheckoutItems([]);

            if (paymentMethod === PaymentGateway.RAZORPAY) {
                if (!razorpay_order_id) {
                    throw new Error(
                        "Failed to initialize payment gateway. Please try again or choose another payment method.",
                    );
                }

                const options = {
                    key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
                    amount: total * 100,
                    currency: "INR",
                    name: "Glanz Platform",
                    description: `Order ${order.order_number}`,
                    order_id: razorpay_order_id,
                    handler: function (response: RazorpayPaymentResponse) {
                        verifyPayment(response, order.id);
                    },
                    prefill: {
                        name: user?.fullName || "",
                        email: user?.email || "",
                        contact: selectedAddress?.phone || "",
                    },
                    theme: {
                        color: "#0ea5e9", // Your primary color (blue)
                    },
                    modal: {
                        ondismiss: function () {
                            setProcessing(false);
                            // Redirect to order details page so user can retry payment
                            router.push(`/orders/${order.id}`);
                        },
                    },
                };

                const rzp = new (
                    window as unknown as Window & { Razorpay: new (options: RazorpayOptions) => RazorpayInstance }
                ).Razorpay(options);
                rzp.open();
                return;
            }

            // Redirect to confirmation page for non-online payments
            router.push(`/orders/${order.id}/confirmation`);
        } catch (err: unknown) {
            console.error("Checkout error:", err);
            toast.error(err instanceof Error ? err.message : "Failed to process checkout");
            setProcessing(false);
        }
    };

    const renderOrderSummaryStep = () => {
        // Always Expanded View
        return (
            <div className="bg-background mb-3 sm:mb-4 shadow-sm rounded-2xl overflow-hidden border border-gray-100">
                <div className="p-3 sm:p-4 bg-primary text-white flex items-center gap-2 sm:gap-4">
                    <span className="text-primary font-bold px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs rounded-lg">
                        2
                    </span>
                    <h3 className="font-bold text-sm sm:text-base uppercase tracking-wide">
                        Order Summary ({items.length} items)
                    </h3>
                </div>

                <div className="p-4 sm:p-6">
                    <div className="space-y-4 sm:space-y-6">
                        {items.map((item) => (
                            <div key={item.id} className="flex gap-3 sm:gap-6">
                                <div className="w-16 h-16 sm:w-20 sm:h-20 relative shrink-0">
                                    <Image src={item.image} alt={item.name} fill sizes="80px" className="object-contain" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-gray-900 font-medium text-sm sm:text-base mb-0.5 sm:mb-1 line-clamp-2">
                                        {item.name}
                                    </h4>
                                    <p className="text-xs sm:text-sm text-gray-500 mb-1.5 sm:mb-2">
                                        {[
                                            item.size && `Size: ${item.size}`,
                                            item.color && item.color !== "Default" && `Color: ${item.color}`,
                                        ]
                                            .filter(Boolean)
                                            .join(" | ") || item.variant}
                                    </p>

                                    <div className="flex items-center gap-1.5 sm:gap-2 mb-3 sm:mb-4 flex-wrap">
                                        <span className="text-gray-500 text-xs sm:text-sm line-through">
                                            ₹{formatPrice(item.originalPrice || item.price * 1.2)}
                                        </span>
                                        <span className="font-bold text-base sm:text-lg text-gray-900">
                                            ₹{formatPrice(item.price)}
                                        </span>
                                        <span className="text-green-600 text-xs sm:text-sm font-medium">
                                            {item.originalPrice
                                                ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
                                                : 20}
                                            % Off
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
                                        <div className="flex items-center gap-1.5 sm:gap-2">
                                            <button
                                                onClick={() => updateQuantity(item.id, -1)}
                                                disabled={item.quantity <= 1}
                                                className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 disabled:opacity-30 hover:shadow-sm"
                                            >
                                                <Minus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                            </button>
                                            <span className="w-6 sm:w-8 text-center font-medium text-xs sm:text-sm border-gray-200">
                                                {item.quantity}
                                            </span>
                                            <button
                                                onClick={() => updateQuantity(item.id, 1)}
                                                className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:shadow-sm"
                                            >
                                                <Plus className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                                            </button>
                                        </div>
                                        <button
                                            onClick={() => removeItem(item.id)}
                                            className="font-semibold text-gray-900 text-xs sm:text-sm hover:text-primary uppercase"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-4 sm:mt-6 pt-3 sm:pt-4 border-t border-gray-100">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                            <p className="text-xs sm:text-sm text-gray-600">
                                Order confirmation email will be sent to{" "}
                                <span className="font-semibold text-gray-900">{user?.email}</span>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    const renderPaymentStep = () => {
        const isActive = currentStep === 3;

        if (!isActive && currentStep < 3) {
            return null;
        }

        if (!isActive) {
            // Compressed View
            return (
                <div className="bg-background mb-3 sm:mb-4 shadow-sm rounded-2xl overflow-hidden border border-gray-100">
                    <div className="p-3 sm:p-4 flex items-start justify-between gap-2">
                        <div className="flex gap-2 sm:gap-4">
                            <div className="bg-gray-100 text-primary font-bold px-1.5 sm:px-2 py-0.5 h-5 sm:h-6 text-[10px] sm:text-xs flex items-center justify-center rounded-[2px]">
                                3
                            </div>
                            <div>
                                <div className="flex items-center gap-2 sm:gap-4 mb-1">
                                    <h3 className="text-gray-500 font-bold text-xs sm:text-base uppercase tracking-wide">
                                        Payment Method
                                    </h3>
                                    <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary" />
                                </div>
                                <div className="text-xs sm:text-sm text-gray-600">
                                    {paymentMethod === PaymentGateway.CASH_ON_DELIVERY
                                        ? "Cash on Delivery"
                                        : paymentMethod === PaymentGateway.RAZORPAY
                                          ? "Online Payment"
                                          : "Payment Method"}
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => setCurrentStep(3)}
                            className="text-primary font-bold text-[10px] sm:text-xs border border-primary/20 px-3 sm:px-5 py-1.5 sm:py-2 transition-all uppercase rounded-full shrink-0 hover:bg-primary/5"
                        >
                            Change
                        </button>
                    </div>
                </div>
            );
        }

        // Active View
        return (
            <div className="bg-background mb-3 sm:mb-4 shadow-sm rounded-2xl overflow-hidden border border-gray-100">
                <div className="p-3 sm:p-4 bg-primary text-white flex items-center gap-2 sm:gap-4">
                    <span className="bg-white text-primary font-bold px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs rounded-lg">
                        3
                    </span>
                    <h3 className="font-bold text-sm sm:text-base uppercase tracking-wide">Payment Method</h3>
                </div>

                <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
                    {/* UPI/Online Payment */}
                    <label
                        className={`block p-4 sm:p-5 border-2 rounded-2xl cursor-pointer transition-all ${
                            paymentMethod === PaymentGateway.RAZORPAY
                                ? "border-primary bg-primary/5 ring-1 ring-primary"
                                : "border-gray-200 hover:border-gray-300"
                        }`}
                    >
                        <input
                            type="radio"
                            name="payment"
                            value={PaymentGateway.RAZORPAY}
                            checked={paymentMethod === PaymentGateway.RAZORPAY}
                            onChange={(e) => setPaymentMethod(e.target.value)}
                            className="sr-only"
                        />
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 sm:gap-4">
                                <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                                    paymentMethod === PaymentGateway.RAZORPAY ? "border-primary" : "border-gray-300"
                                }`}>
                                    {paymentMethod === PaymentGateway.RAZORPAY && (
                                        <div className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-primary animate-in zoom-in-50 duration-300"></div>
                                    )}
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-bold text-gray-900 text-sm sm:text-base">UPI / Online Payment</span>
                                    <span className="text-xs text-primary font-semibold mt-0.5">Recommended</span>
                                </div>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                                <div className="flex items-center gap-2">
                                    <Image
                                        src="/google-pay.svg"
                                        alt="GPay"
                                        width={32}
                                        height={16}
                                        className="grayscale opacity-50 sm:w-10"
                                    />
                                    <Image
                                        src="/phonepe.svg"
                                        alt="PhonePe"
                                        width={32}
                                        height={16}
                                        className="grayscale opacity-50 sm:w-10"
                                    />
                                </div>
                                <span className="text-[10px] text-gray-400 font-medium">Extra 2% off on Online Payments</span>
                            </div>
                        </div>
                    </label>

                </div>
            </div>
        );
    };

    return (
        <div className="bg-background min-h-screen pb-8 sm:pb-12">
            <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
                <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
                    {/* Left Column - Steps */}
                    <div className="flex-1">
                        {renderAddressStep()}
                        {renderOrderSummaryStep()}
                        {renderPaymentStep()}
                    </div>

                    {/* Right Column - Price Details */}
                    <div className="lg:w-[320px] shrink-0">
                        <div className="bg-background rounded-2xl border border-gray-100 shadow-sm sticky top-24">
                            <div className="p-3 sm:p-4 border-b border-gray-100">
                                <h2 className="text-gray-500 font-bold uppercase tracking-wide text-xs sm:text-sm">
                                    Price Details
                                </h2>
                            </div>
                            <div className="p-3 sm:p-4 space-y-3 sm:space-y-4">
                                <div className="flex justify-between items-center text-gray-900">
                                    <span className="text-xs sm:text-sm">Price ({items.length} items)</span>
                                    <span className="font-medium text-sm sm:text-base">
                                        ₹{formatPrice(subtotal + totalDiscount)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center text-gray-900">
                                    <span className="text-xs sm:text-sm">Discount</span>
                                    <span className="text-green-600 font-medium text-sm sm:text-base">
                                        − ₹{formatPrice(totalDiscount)}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center text-gray-900">
                                    <span className="text-xs sm:text-sm">Delivery Charges</span>
                                    <span className="text-green-600 font-medium text-sm sm:text-base">
                                        {shipping === 0 ? "Free" : `₹${shipping}`}
                                    </span>
                                </div>
                                {/* <div className="flex justify-between items-center text-gray-900">
                                    <span className="text-sm">Tax (GST)</span>
                                    <span className="font-medium">₹{formatPrice(tax)}</span>
                                </div> */}

                                <div className="border-t border-dashed border-gray-200 my-3 sm:my-4"></div>

                                <div className="flex justify-between items-center font-bold text-base sm:text-lg text-gray-900">
                                    <span>Total Payable</span>
                                    <span>₹{formatPrice(total)}</span>
                                </div>
                            </div>

                            <div className="p-3 sm:p-4 border-t border-gray-100">
                                <p className="text-green-600 font-medium text-[10px] sm:text-xs mb-3 sm:mb-4">
                                    You will save ₹{formatPrice(totalDiscount)} on this order
                                </p>

                                <div className="space-y-3">
                                    <button
                                        onClick={
                                            currentStep === 1
                                                ? () => selectedAddressId && setCurrentStep(2)
                                                : currentStep === 2
                                                  ? handleContinueToPayment
                                                  : handlePlaceOrder
                                        }
                                        disabled={
                                            processing ||
                                            (currentStep === 1 && !selectedAddressId) ||
                                            (currentStep === 3 && !selectedAddressId)
                                        }
                                        className={`w-full cursor-pointer font-bold py-3.5 text-xs sm:text-sm uppercase rounded-full shadow-lg transition-all flex items-center justify-center gap-2 ${
                                            (currentStep === 1 && !selectedAddressId) || (currentStep === 3 && processing)
                                                ? "bg-gray-200 text-gray-400 cursor-not-allowed shadow-none"
                                                : "bg-primary text-white shadow-primary/20 hover:shadow-xl hover:-translate-y-0.5"
                                        }`}
                                    >
                                        {processing ? (
                                            <>
                                                <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                                Processing...
                                            </>
                                        ) : currentStep === 1 ? (
                                            "Continue"
                                        ) : currentStep === 2 ? (
                                            "Continue to Payment"
                                        ) : paymentMethod === PaymentGateway.RAZORPAY ? (
                                            "Pay Now"
                                        ) : (
                                            "Place Order"
                                        )}
                                    </button>

                                    {/* Helper Message for Disabled State */}
                                    {((currentStep === 1 && !selectedAddressId) || (currentStep === 3 && !selectedAddressId)) && (
                                        <p className="text-center text-red-500 text-[10px] sm:text-xs font-medium animate-pulse">
                                            Please select/add an address to continue
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="mt-3 sm:mt-4 flex items-center justify-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] text-gray-400 font-medium uppercase tracking-wide">
                            <Shield className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            Safe and Secure Payments. Easy returns.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
