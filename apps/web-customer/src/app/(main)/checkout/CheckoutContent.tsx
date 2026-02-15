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

    // Hydration state
    const [isMounted, setIsMounted] = React.useState(false);
    React.useEffect(() => {
        setIsMounted(true);
    }, []);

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
                // Check directly from store state to get latest value
                const currentItems = useCartStore.getState().items;
                if (currentItems.length === 0 && !isOrderPlaced) {
                    router.push("/cart");
                } else {
                    setCheckoutItems(currentItems);
                    setIsFullCartCheckout(true);
                }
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
        if (user) fetchAddresses(addresses.length > 0);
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
    if ((authLoading || (isLoadingAddresses && addresses.length === 0)) && items.length > 0) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8">
                <div className="w-full max-w-lg space-y-8 animate-pulse text-center">
                    <div className="h-64 bg-neutral-100 rounded-[2rem]"></div>
                    <div className="h-32 bg-neutral-100 rounded-[2rem]"></div>
                    <p className="text-gray-400 font-bold text-xs uppercase tracking-widest">
                        Syncing your checkout...
                    </p>
                </div>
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
        const isActive = currentStep === 1;

        if (!isActive) {
            // Compressed View
            return (
                <div className="bg-white shadow-lg rounded-[2rem] overflow-hidden border border-gray-100">
                    <div className="p-4 sm:p-5 flex items-start justify-between gap-2">
                        <div className="flex gap-3 sm:gap-4">
                            <div className="bg-gray-100 text-primary font-bold px-2 py-0.5 h-6 text-xs flex items-center justify-center rounded-lg">
                                1
                            </div>
                            <div>
                                <div className="flex items-center gap-3 mb-1">
                                    <h3 className="text-gray-500 font-bold text-sm sm:text-base uppercase tracking-wide">
                                        Delivery Address
                                    </h3>
                                    <Check className="w-4 h-4 text-primary" />
                                </div>
                                {selectedAddress && (
                                    <div className="text-xs sm:text-sm text-gray-900 font-medium">
                                        {selectedAddress.full_name} | {selectedAddress.city}, {selectedAddress.pincode}
                                    </div>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={() => setCurrentStep(1)}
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
            <div className="bg-white shadow-lg rounded-[2rem] overflow-hidden border border-gray-100">
                <div className="p-4 sm:p-5 bg-primary text-white flex items-center gap-3 sm:gap-4">
                    <span className="bg-white text-primary font-bold px-2 py-0.5 text-xs rounded-lg">1</span>
                    <h3 className="font-bold text-sm sm:text-base uppercase tracking-wide">Delivery Address</h3>
                </div>

                <div className="p-5 sm:p-8">
                    {!showAddressForm ? (
                        <div className="space-y-4 sm:space-y-5">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {addresses.map((addr) => (
                                    <label
                                        key={addr.id}
                                        className={`relative p-5 sm:p-6 border-2 rounded-[1.5rem] cursor-pointer transition-all group ${
                                            selectedAddressId === addr.id
                                                ? "border-primary bg-primary/5 ring-1 ring-primary"
                                                : "border-gray-100 hover:border-gray-200"
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="address"
                                            value={addr.id}
                                            checked={selectedAddressId === addr.id}
                                            onChange={() => {
                                                setSelectedAddressId(addr.id);
                                                // Auto-advance after small delay for UX
                                                setTimeout(() => setCurrentStep(2), 300);
                                            }}
                                            className="sr-only"
                                        />
                                        <div className="flex justify-between items-start mb-3 sm:mb-4">
                                            <span className="bg-gray-100 text-gray-600 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest rounded-md group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                                                {addr.type}
                                            </span>
                                            {selectedAddressId === addr.id && (
                                                <div className="bg-primary text-white p-1 rounded-full animate-in zoom-in-50 duration-300">
                                                    <Check className="w-3 h-3" />
                                                </div>
                                            )}
                                        </div>
                                        <p className="font-black text-gray-900 text-base sm:text-lg mb-1">{addr.full_name}</p>
                                        <p className="text-gray-500 text-xs sm:text-sm leading-relaxed line-clamp-2 italic mb-3">
                                            {addr.address_line1}, {addr.address_line2 && `${addr.address_line2}, `}
                                            {addr.city}, {addr.state} - {addr.pincode}
                                        </p>
                                        <p className="font-bold text-gray-900 text-xs sm:text-sm flex items-center gap-2">
                                            <span className="text-primary opacity-50">#</span> {addr.phone}
                                        </p>
                                    </label>
                                ))}
                                <button
                                    onClick={() => setShowAddressForm(true)}
                                    className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-gray-200 rounded-[1.5rem] text-gray-400 hover:border-primary hover:text-primary hover:bg-primary/5 transition-all group"
                                >
                                    <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mb-3 group-hover:bg-primary/10 transition-colors">
                                        <Plus className="w-6 h-6" />
                                    </div>
                                    <span className="font-black text-xs sm:text-sm uppercase tracking-widest">Add New Address</span>
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="max-w-3xl mx-auto">
                            <form onSubmit={handleSaveAddress} className="space-y-6">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                                            Full Name <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            required
                                            name="full_name"
                                            value={formData.full_name}
                                            onChange={handleInputChange}
                                            className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                            placeholder="John Doe"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                                            Phone Number <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            required
                                            name="phone"
                                            maxLength={10}
                                            value={formData.phone}
                                            onChange={handleInputChange}
                                            className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                            placeholder="9876543210"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                                            Pincode <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            required
                                            name="pincode"
                                            maxLength={6}
                                            value={formData.pincode}
                                            onChange={handleInputChange}
                                            className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                            placeholder="600001"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-gray-400">
                                            Address Type
                                        </label>
                                        <div className="grid grid-cols-3 gap-3">
                                            {(["home", "work", "other"] as const).map((t) => (
                                                <button
                                                    key={t}
                                                    type="button"
                                                    onClick={() => setFormData(p => ({ ...p, type: t }))}
                                                    className={`py-3 text-[10px] font-black uppercase tracking-widest rounded-xl border-2 transition-all ${
                                                        formData.type === t
                                                            ? "border-primary bg-primary text-white"
                                                            : "border-gray-100 text-gray-400 bg-neutral-50"
                                                    }`}
                                                >
                                                    {t}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2">
                                        Address Line 1 <span className="text-red-500">*</span>
                                    </label>
                                    <textarea
                                        required
                                        name="address_line1"
                                        value={formData.address_line1}
                                        onChange={handleInputChange}
                                        rows={2}
                                        className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                        placeholder="Door No, Street Name, Area"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-5 sm:gap-6">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-gray-400">City</label>
                                        <input
                                            name="city"
                                            value={formData.city}
                                            onChange={handleInputChange}
                                            className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-gray-400">State</label>
                                        <input
                                            name="state"
                                            value={formData.state}
                                            onChange={handleInputChange}
                                            className="w-full px-5 py-3.5 bg-neutral-50 border border-neutral-100 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
                                        />
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-4 pt-4">
                                    <button
                                        type="submit"
                                        disabled={isSavingAddress}
                                        className="flex-1 bg-primary text-white py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50"
                                    >
                                        {isSavingAddress ? "Saving..." : "Save & Continue"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowAddressForm(false)}
                                        className="flex-1 bg-neutral-100 text-gray-500 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-neutral-200 transition-all"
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

    const renderReviewAndPaymentStep = () => {
        const isActive = currentStep === 2;

        return (
            <div className="space-y-4">
                {/* Unified Review & Payment */}
                <div className="bg-white shadow-lg rounded-[2rem] overflow-hidden border border-gray-100">
                    <div className="p-4 sm:p-5 bg-primary text-white flex items-center gap-3 sm:gap-4">
                        <span className="bg-white text-primary font-bold px-2 py-0.5 text-xs rounded-lg">2</span>
                        <h3 className="font-bold text-sm sm:text-base uppercase tracking-wide">Review & Payment</h3>
                    </div>
                    
                    <div className="p-5 sm:p-8">
                        <h4 className="text-gray-900 font-black text-xs uppercase tracking-[0.2em] mb-6 flex items-center gap-3">
                            Items in your order
                            <div className="flex-1 h-px bg-gray-100"></div>
                        </h4>
                        <div className="space-y-6 mb-10">
                            {items.map((item) => (
                                <div key={item.id} className="flex gap-4 sm:gap-6 items-center">
                                    <div className="w-16 h-20 relative shrink-0 rounded-xl overflow-hidden bg-neutral-50 border border-neutral-100">
                                        {item.image ? (
                                            <Image src={item.image} alt={item.name} fill sizes="64px" className="object-cover" />
                                        ) : (
                                            <div className="w-full h-full bg-neutral-50 flex items-center justify-center">
                                                <div className="w-4 h-4 rounded-full bg-primary/10 animate-pulse" />
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-gray-900 font-bold text-sm sm:text-base mb-1 line-clamp-1">
                                            {item.name}
                                        </h4>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <span className="text-xs font-bold text-gray-500">{item.quantity} x</span>
                                                <span className="text-sm sm:text-base font-black text-gray-900">₹{formatPrice(item.price)}</span>
                                            </div>
                                            <span className="text-sm sm:text-base font-black text-primary">₹{formatPrice(item.price * item.quantity)}</span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <h4 className="text-gray-900 font-black text-xs uppercase tracking-[0.2em] mb-5 flex items-center gap-3">
                            Payment Method
                            <div className="flex-1 h-px bg-gray-100"></div>
                        </h4>
                        
                        {!selectedAddressId ? (
                            <div className="p-6 border-2 border-dashed border-gray-100 rounded-[1.5rem] bg-gray-50/50 flex items-center justify-center">
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">
                                    Select address to enable payment
                                </p>
                            </div>
                        ) : (
                            <div className="relative group">
                                <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-[1.5rem] blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                                <div className="relative block p-5 sm:p-6 border-2 rounded-[1.5rem] border-primary bg-primary/5 ring-1 ring-primary transition-all">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-4 sm:gap-6">
                                            <div className="w-6 h-6 rounded-full border-2 border-primary flex items-center justify-center">
                                                <div className="w-4 h-4 rounded-full bg-primary animate-in zoom-in-50 duration-300"></div>
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="font-black text-gray-900 text-base sm:text-lg">UPI / Online Payment</span>
                                                <span className="text-[10px] text-primary font-black uppercase tracking-widest mt-0.5">Razorpay Secure</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="mt-8 pt-6 border-t border-gray-50 flex items-center gap-3 text-green-600">
                             <Shield className="w-4 h-4" />
                             <span className="text-[10px] font-bold uppercase tracking-wider">Fast & Secure SSL Encrypted Checkout</span>
                        </div>
                    </div>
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


    return (
        <div className="bg-background min-h-screen pb-8 sm:pb-12 relative">
            {/* Background Blur Overlay during Processing */}
            {processing && (
                <div className="fixed inset-0 z-[100] backdrop-blur-md bg-white/20 transition-all duration-500 animate-in fade-in" />
            )}
            
            <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
                <div className="flex flex-col lg:flex-row gap-4 sm:gap-6">
                    {/* Left Column - Steps */}
                    <div className="flex-1 space-y-4">
                        {renderAddressStep()}
                        {renderReviewAndPaymentStep()}
                    </div>

                    {/* Right Column - Price Details */}
                    <div className="lg:w-[320px] shrink-0">
                        <div className="sticky top-24 space-y-3 sm:space-y-4">
                            <div className="bg-white rounded-[2rem] border border-gray-100 shadow-lg overflow-hidden">
                            <div className="p-4 sm:p-5 border-b border-gray-100 bg-neutral-50/50">
                                <h2 className="text-gray-900 font-black font-playfair-custom tracking-tight text-lg sm:text-xl">
                                    Order Summary
                                </h2>
                            </div>
                            <div className="p-3 sm:p-4 space-y-3 sm:space-y-4">
                                <div className="flex justify-between items-center text-gray-900">
                                    <span className="text-xs sm:text-sm">Price ({items.length} items)</span>
                                    <span className="font-medium text-sm sm:text-base">
                                        ₹{isMounted ? formatPrice(subtotal + totalDiscount) : "0"}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center text-gray-900">
                                    <span className="text-xs sm:text-sm">Discount</span>
                                    <span className="text-green-600 font-medium text-sm sm:text-base">
                                        − ₹{isMounted ? formatPrice(totalDiscount) : "0"}
                                    </span>
                                </div>
                                <div className="flex justify-between items-center text-gray-900">
                                    <span className="text-xs sm:text-sm">Delivery Charges</span>
                                    <span className="text-green-600 font-medium text-sm sm:text-base">
                                        {isMounted ? (shipping === 0 ? "Free" : `₹${shipping}`) : "0"}
                                    </span>
                                </div>
                                {/* <div className="flex justify-between items-center text-gray-900">
                                    <span className="text-sm">Tax (GST)</span>
                                    <span className="font-medium">₹{formatPrice(tax)}</span>
                                </div> */}

                                <div className="border-t border-gray-100 my-4"></div>

                                <div className="flex justify-between items-center font-black text-lg sm:text-xl text-gray-900 tracking-tighter">
                                    <span>Total Payable</span>
                                    <span>₹{isMounted ? formatPrice(total) : "0"}</span>
                                </div>

                                {selectedAddress && (
                                    <div className="mt-6 pt-6 border-t border-gray-100">
                                        <div className="flex items-start gap-2 text-xs">
                                            <div className="mt-0.5 p-1 bg-green-50 rounded-md">
                                                <Check className="w-3 h-3 text-green-600" />
                                            </div>
                                            <div>
                                                <span className="block font-black text-[10px] text-gray-400 uppercase tracking-widest mb-1">
                                                    Delivering To
                                                </span>
                                                <span className="text-gray-900 font-bold block line-clamp-1">
                                                    {selectedAddress.full_name}
                                                </span>
                                                <span className="text-gray-500 leading-tight block line-clamp-1">
                                                    {selectedAddress.city}, {selectedAddress.pincode}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                )}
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
                                                : handlePlaceOrder
                                        }
                                        disabled={
                                            processing ||
                                            (currentStep === 1 && !selectedAddressId)
                                        }
                                        className={`w-full cursor-pointer font-black h-14 text-[11px] uppercase tracking-[0.2em] rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 ${
                                            (currentStep === 1 && !selectedAddressId) || processing
                                                ? "bg-gray-100 text-gray-400 cursor-not-allowed shadow-none"
                                                : "bg-primary text-white shadow-primary/20 hover:bg-primary/90 hover:shadow-2xl hover:scale-[1.01]"
                                        }`}
                                    >
                                        {processing ? (
                                            <>
                                                <div className="w-4 h-4 rounded-full bg-white/20 animate-pulse"></div>
                                                Processing...
                                            </>
                                        ) : currentStep === 1 ? (
                                            "Continue to Payment"
                                        ) : (
                                            <>
                                                Pay ₹{formatPrice(total)}
                                            </>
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

                        <div className="flex items-center justify-center gap-1.5 sm:gap-2 text-[10px] sm:text-[11px] text-gray-400 font-medium uppercase tracking-wide px-4">
                            <Shield className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                            Safe and Secure Payments. Easy returns.
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
    );
}
