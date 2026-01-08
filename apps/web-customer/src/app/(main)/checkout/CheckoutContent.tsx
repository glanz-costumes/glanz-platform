"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Check, Minus, Plus, Shield } from "lucide-react"; // Removed unused imports
import { useCartStore } from "@/stores/use-cart-store";
import { useAuthStore } from "@/stores/use-auth-store";
import { createBrowserClient } from "@glanz/supabase-client";
import { formatPrice } from "@/lib/formatters";
import { toast } from "sonner";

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
    user_id?: string; // Added user_id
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

export default function CheckoutContent() {
    const router = useRouter();
    const {
        checkoutItems: items, // Alias to items to minimize changes
        getCheckoutTotalPrice: getTotalPrice,
        updateCheckoutQuantity: updateQuantity,
        removeCheckoutItem: removeItem,
    } = useCartStore();
    const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();

    // Steps: 1=Login (Done), 2=Address, 3=OrderSummary
    const [currentStep, setCurrentStep] = React.useState(2);

    // Data State
    const [addresses, setAddresses] = React.useState<Address[]>([]);
    const [selectedAddressId, setSelectedAddressId] = React.useState<string | null>(null);
    const [isLoadingAddresses, setIsLoadingAddresses] = React.useState(true);

    // Address Form State
    const [showAddressForm, setShowAddressForm] = React.useState(false);
    const [formData, setFormData] = React.useState<AddressForm>(initialFormData);
    const [isSavingAddress, setIsSavingAddress] = React.useState(false);

    // Calculations
    const subtotal = getTotalPrice();
    const shipping = subtotal > 1000 ? 0 : 99;
    const total = subtotal + shipping;
    const totalDiscount = items.reduce((acc, item) => {
        const original = item.originalPrice || item.price;
        return acc + (original - item.price) * item.quantity;
    }, 0);

    // Redirects
    React.useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push("/login?redirect=/checkout");
        }
    }, [authLoading, isAuthenticated, router]);

    React.useEffect(() => {
        // If no checkout items, redirect to cart (or home if easier, but cart makes sense)
        if (!authLoading && items.length === 0) {
            router.push("/cart");
        }
    }, [authLoading, items.length, router]);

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
                if (defaultAddr) setSelectedAddressId(defaultAddr.id);
                else if (data && data.length > 0) setSelectedAddressId(data[0].id);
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

        // Simple validation
        if (!formData.full_name || !formData.phone || !formData.address_line1 || !formData.pincode) {
            toast.error("Please fill required fields");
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
            if (data) setSelectedAddressId((data as Address).id);
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : "Failed to save address");
        } finally {
            setIsSavingAddress(false);
        }
    };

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

    // Loading Spinner
    if (authLoading || items.length === 0) {
        return (
            <div className="min-h-screen bg-gray-100 flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    // Step Renderers
    const renderLoginStep = () => (
        <div className="bg-white mb-4 shadow-sm rounded-sm">
            <div className="p-4 flex items-start justify-between">
                <div className="flex gap-4">
                    <div className="bg-gray-100 text-primary font-bold px-2 py-0.5 h-6 text-xs flex items-center justify-center rounded-[2px]">
                        1
                    </div>
                    <div>
                        <div className="flex items-center gap-4 mb-1">
                            <h3 className="text-gray-500 font-bold text-base uppercase tracking-wide">Login</h3>
                            <Check className="w-4 h-4 text-primary" />
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="font-semibold text-gray-900">{user?.fullName || user?.email}</span>
                            <span className="text-gray-500 text-sm">+91 {user?.phone || "9999999999"}</span>
                        </div>
                    </div>
                </div>
                <button className="text-primary font-medium text-sm border border-gray-200 px-4 py-2 hover:shadow-xs transition-shadow uppercase rounded-sm">
                    Change
                </button>
            </div>
        </div>
    );

    const renderAddressStep = () => {
        const isActive = currentStep === 2;

        if (!isActive) {
            // Compressed View
            return (
                <div className="bg-white mb-4 shadow-sm rounded-sm">
                    <div className="p-4 flex items-start justify-between">
                        <div className="flex gap-4">
                            <div className="bg-gray-100 text-primary font-bold px-2 py-0.5 h-6 text-xs flex items-center justify-center rounded-[2px]">
                                2
                            </div>
                            <div>
                                <div className="flex items-center gap-4 mb-1">
                                    <h3 className="text-gray-500 font-bold text-base uppercase tracking-wide">
                                        Delivery Address
                                    </h3>
                                    <Check className="w-4 h-4 text-primary" />
                                </div>
                                {selectedAddress && (
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 text-sm">
                                        <span className="font-semibold text-gray-900">{selectedAddress.full_name}</span>
                                        <span className="hidden sm:inline text-gray-300">|</span>
                                        <span className="text-gray-600">
                                            {selectedAddress.address_line1}, {selectedAddress.city} -{" "}
                                            {selectedAddress.pincode}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                        <button
                            onClick={() => setCurrentStep(2)}
                            className="text-primary font-medium text-sm border border-gray-200 px-4 py-2 hover:shadow-xs transition-shadow uppercase rounded-sm"
                        >
                            Change
                        </button>
                    </div>
                </div>
            );
        }

        // Active View
        return (
            <div className="bg-white mb-4 shadow-sm rounded-sm overflow-hidden">
                <div className="p-4 bg-primary text-white flex items-center gap-4">
                    <span className="bg-white text-primary font-bold px-2 py-0.5 text-xs rounded-[2px]">2</span>
                    <h3 className="font-bold text-base uppercase tracking-wide">Delivery Address</h3>
                </div>

                <div className="p-6">
                    {/* Loading State */}
                    {isLoadingAddresses && (
                        <div className="py-8 text-center text-gray-500 text-sm">Loading addresses...</div>
                    )}

                    {/* Address List */}
                    {!showAddressForm &&
                        !isLoadingAddresses &&
                        addresses.map((addr) => (
                            <div
                                key={addr.id}
                                className="border-b border-gray-100 last:border-0 py-4 flex items-start gap-4"
                            >
                                <input
                                    type="radio"
                                    name="address"
                                    checked={selectedAddressId === addr.id}
                                    onChange={() => setSelectedAddressId(addr.id)}
                                    className="mt-1 w-4 h-4 text-primary focus:ring-primary cursor-pointer"
                                />
                                <div className="flex-1">
                                    <div className="flex items-center gap-3 mb-2">
                                        <span className="font-semibold text-gray-900">{addr.full_name}</span>
                                        <span className="px-1.5 py-0.5 bg-gray-100 text-gray-500 text-[10px] uppercase font-bold rounded-sm tracking-wide">
                                            {addr.type}
                                        </span>
                                        <span className="text-gray-900 font-medium text-sm">{addr.phone}</span>
                                    </div>
                                    <p className="text-sm text-gray-600 mb-4">
                                        {addr.address_line1}, {addr.address_line2 ? addr.address_line2 + ", " : ""}
                                        {addr.city}, {addr.state} - <span className="font-semibold">{addr.pincode}</span>
                                    </p>

                                    {selectedAddressId === addr.id && (
                                        <button
                                            onClick={() => setCurrentStep(3)}
                                            className="bg-secondary text-white font-bold py-3 px-6 text-sm uppercase rounded-sm shadow-sm hover:shadow-md transition-all"
                                        >
                                            Continue
                                        </button>
                                    )}
                                </div>
                                {selectedAddressId === addr.id && (
                                    <button className="text-primary font-semibold text-xs uppercase tracking-wide hover:underline">
                                        Edit
                                    </button>
                                )}
                            </div>
                        ))}

                    {/* Add New Trigger */}
                    {!showAddressForm && (
                        <div
                            onClick={() => setShowAddressForm(true)}
                            className="py-4 flex items-center gap-3 cursor-pointer text-primary hover:bg-gray-50 -mx-6 px-6 mt-2 border-t border-gray-100"
                        >
                            <Plus className="w-4 h-4" />
                            <span className="font-semibold text-sm">Add a new address</span>
                        </div>
                    )}

                    {/* Add New Form */}
                    {showAddressForm && (
                        <div className="bg-blue-50/50 p-4 -mx-2 rounded-sm border border-blue-100">
                            <h4 className="font-semibold text-sm text-gray-700 mb-4 uppercase tracking-wide">
                                Add New Address
                            </h4>
                            <form onSubmit={handleSaveAddress} className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <input
                                        name="full_name"
                                        placeholder="Name"
                                        value={formData.full_name}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-300 p-2.5 rounded-sm outline-none focus:border-primary text-sm"
                                    />
                                    <input
                                        name="phone"
                                        placeholder="10-digit mobile number"
                                        value={formData.phone}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-300 p-2.5 rounded-sm outline-none focus:border-primary text-sm"
                                    />
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <input
                                        name="pincode"
                                        placeholder="Pincode"
                                        value={formData.pincode}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-300 p-2.5 rounded-sm outline-none focus:border-primary text-sm"
                                    />
                                    <input
                                        name="city"
                                        placeholder="City/District/Town"
                                        value={formData.city}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-300 p-2.5 rounded-sm outline-none focus:border-primary text-sm"
                                    />
                                </div>
                                <textarea
                                    name="address_line1"
                                    placeholder="Address (Area and Street)"
                                    value={formData.address_line1}
                                    onChange={handleInputChange}
                                    rows={3}
                                    className="w-full border border-gray-300 p-2.5 rounded-sm outline-none focus:border-primary text-sm resize-none"
                                />
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <input
                                        name="state"
                                        placeholder="State"
                                        value={formData.state}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-300 p-2.5 rounded-sm outline-none focus:border-primary text-sm"
                                    />
                                    <input
                                        name="landmark"
                                        placeholder="Landmark (Optional)"
                                        value={formData.landmark}
                                        onChange={handleInputChange}
                                        className="w-full border border-gray-300 p-2.5 rounded-sm outline-none focus:border-primary text-sm"
                                    />
                                </div>

                                <div className="flex gap-4 items-center mb-2">
                                    <label className="text-gray-500 text-xs uppercase font-bold tracking-wide">
                                        Address Type
                                    </label>
                                    <div className="flex gap-4">
                                        {["home", "work", "other"].map((t) => (
                                            <label key={t} className="flex items-center gap-2 cursor-pointer">
                                                <input
                                                    type="radio"
                                                    name="type"
                                                    value={t}
                                                    checked={formData.type === t}
                                                    onChange={handleInputChange}
                                                    className="text-primary focus:ring-primary"
                                                />
                                                <span className="text-sm capitalize text-gray-700">{t}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex gap-2 pt-2">
                                    <button
                                        type="submit"
                                        disabled={isSavingAddress}
                                        className="bg-secondary text-white font-bold py-3 px-6 text-sm uppercase rounded-sm shadow-sm hover:shadow-md transition-all"
                                    >
                                        Save and Deliver Here
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowAddressForm(false)}
                                        className="text-primary font-semibold py-3 px-6 text-sm uppercase hover:bg-gray-50 rounded-sm"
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
            router.push(`/payment?addressId=${selectedAddressId}`);
        } else {
            toast.error("Please select a delivery address");
            setCurrentStep(2);
        }
    };

    const renderOrderSummaryStep = () => {
        // Always Expanded View
        return (
            <div className="bg-white mb-4 shadow-sm rounded-sm overflow-hidden">
                <div className="p-4 bg-primary text-white flex items-center gap-4">
                    <span className="bg-white text-primary font-bold px-2 py-0.5 text-xs rounded-[2px]">3</span>
                    <h3 className="font-bold text-base uppercase tracking-wide">Order Summary ({items.length} items)</h3>
                </div>

                <div className="p-6">
                    <div className="space-y-6">
                        {items.map((item) => (
                            <div key={item.id} className="flex gap-4 md:gap-6">
                                <div className="w-20 h-20 relative shrink-0">
                                    <Image src={item.image} alt={item.name} fill className="object-contain" />
                                </div>
                                <div className="flex-1">
                                    <h4 className="text-gray-900 font-medium mb-1">{item.name}</h4>
                                    <p className="text-sm text-gray-500 mb-2">{item.variant}</p>

                                    <div className="flex items-center gap-2 mb-4">
                                        <span className="text-gray-500 text-sm line-through">
                                            ₹{formatPrice(item.originalPrice || item.price * 1.2)}
                                        </span>
                                        <span className="font-bold text-lg text-gray-900">₹{formatPrice(item.price)}</span>
                                        <span className="text-green-600 text-sm font-medium">
                                            {item.originalPrice
                                                ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
                                                : 20}
                                            % Off
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <div className="flex items-center gap-2">
                                            <button
                                                onClick={() => updateQuantity(item.id, -1)}
                                                disabled={item.quantity <= 1}
                                                className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 disabled:opacity-30 hover:shadow-sm"
                                            >
                                                <Minus className="w-3 h-3" />
                                            </button>
                                            <span className="w-8 text-center font-medium text-sm border-gray-200">
                                                {item.quantity}
                                            </span>
                                            <button
                                                onClick={() => updateQuantity(item.id, 1)}
                                                className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:shadow-sm"
                                            >
                                                <Plus className="w-3 h-3" />
                                            </button>
                                        </div>
                                        <button
                                            onClick={() => removeItem(item.id)}
                                            className="font-semibold text-gray-900 text-sm hover:text-primary uppercase"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 pt-4 border-t border-gray-100">
                        <div className="flex items-center justify-between">
                            <p className="text-sm text-gray-600">
                                Order confirmation email will be sent to{" "}
                                <span className="font-semibold text-gray-900">{user?.email}</span>
                            </p>
                            <button
                                onClick={handleContinueToPayment}
                                className="bg-secondary text-white font-bold py-3 px-12 text-sm uppercase rounded-sm shadow-sm hover:shadow-md transition-all"
                            >
                                Continue to Payment
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="bg-[#f1f3f6] min-h-screen pb-12">
            <div className="container mx-auto px-4 py-8">
                <div className="flex flex-col lg:flex-row gap-6">
                    {/* Left Column - Steps */}
                    <div className="flex-1">
                        {renderLoginStep()}
                        {renderAddressStep()}
                        {renderOrderSummaryStep()}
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
                                    <span className="text-green-600 font-medium">
                                        {shipping === 0 ? "Free" : `₹${shipping}`}
                                    </span>
                                </div>

                                <div className="border-t border-dashed border-gray-200 my-4"></div>

                                <div className="flex justify-between items-center font-bold text-lg text-gray-900">
                                    <span>Total Payable</span>
                                    <span>₹{formatPrice(total)}</span>
                                </div>
                            </div>

                            <div className="p-4 border-t border-gray-100">
                                <p className="text-green-600 font-medium text-xs mb-4">
                                    You will save ₹{formatPrice(totalDiscount)} on this order
                                </p>

                                {((currentStep === 2 && selectedAddressId && !showAddressForm) || currentStep === 3) && (
                                    <button
                                        onClick={() => {
                                            if (currentStep === 2) setCurrentStep(3);
                                            else handleContinueToPayment();
                                        }}
                                        className="w-full bg-secondary text-white font-bold py-3 text-sm uppercase rounded-sm shadow-sm hover:shadow-md transition-all"
                                    >
                                        {currentStep === 2 ? "Continue" : "Continue to Payment"}
                                    </button>
                                )}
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
