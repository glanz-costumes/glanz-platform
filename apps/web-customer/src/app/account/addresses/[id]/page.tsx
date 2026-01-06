/**
 * Address Add/Edit Page
 * Form to add or edit a user address
 */

"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import { useAuth } from "@/lib/auth-provider";
import { ProtectedRoute } from "@/components/protected-route";
import { createBrowserClient } from "@glanz/supabase-client";
import { AddressType } from "@glanz/contracts";

// Indian states list
const INDIAN_STATES = [
    "Andhra Pradesh",
    "Arunachal Pradesh",
    "Assam",
    "Bihar",
    "Chhattisgarh",
    "Goa",
    "Gujarat",
    "Haryana",
    "Himachal Pradesh",
    "Jharkhand",
    "Karnataka",
    "Kerala",
    "Madhya Pradesh",
    "Maharashtra",
    "Manipur",
    "Meghalaya",
    "Mizoram",
    "Nagaland",
    "Odisha",
    "Punjab",
    "Rajasthan",
    "Sikkim",
    "Tamil Nadu",
    "Telangana",
    "Tripura",
    "Uttar Pradesh",
    "Uttarakhand",
    "West Bengal",
    "Andaman and Nicobar Islands",
    "Chandigarh",
    "Dadra and Nagar Haveli and Daman and Diu",
    "Delhi",
    "Jammu and Kashmir",
    "Ladakh",
    "Lakshadweep",
    "Puducherry",
];

function AddressFormContent() {
    const router = useRouter();
    const params = useParams();
    const addressId = params.id as string;
    const isEdit = addressId !== "new";
    const { user } = useAuth();

    const [formData, setFormData] = React.useState({
        full_name: "",
        phone: "",
        address_line1: "",
        address_line2: "",
        landmark: "",
        city: "",
        state: "",
        pincode: "",
        country: "India",
        type: AddressType.HOME,
        is_default: false,
    });

    const [isLoading, setIsLoading] = React.useState(isEdit);
    const [isSaving, setIsSaving] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    React.useEffect(() => {
        if (isEdit && user) {
            fetchAddress();
        }
    }, [isEdit, user, addressId]);

    const fetchAddress = async () => {
        try {
            setIsLoading(true);
            const supabase = createBrowserClient();

            const { data, error: fetchError } = await supabase
                .from("addresses")
                .select("*")
                .eq("id", addressId)
                .eq("user_id", user!.id)
                .single();

            if (fetchError) {
                setError(fetchError.message);
                return;
            }

            if (data) {
                setFormData({
                    full_name: data.full_name || "",
                    phone: data.phone || "",
                    address_line1: data.address_line1 || "",
                    address_line2: data.address_line2 || "",
                    landmark: data.landmark || "",
                    city: data.city || "",
                    state: data.state || "",
                    pincode: data.pincode || "",
                    country: data.country || "India",
                    type: data.type || AddressType.HOME,
                    is_default: data.is_default || false,
                });
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        // Validation
        if (!formData.full_name.trim() || !formData.phone.trim() || !formData.address_line1.trim() || !formData.city.trim() || !formData.state.trim() || !formData.pincode.trim()) {
            setError("Please fill in all required fields");
            return;
        }

        if (formData.pincode.length !== 6 || !/^\d+$/.test(formData.pincode)) {
            setError("Pincode must be 6 digits");
            return;
        }

        try {
            setIsSaving(true);
            const supabase = createBrowserClient();

            if (isEdit) {
                // Update existing address
                const { error: updateError } = await supabase
                    .from("addresses")
                    .update({
                        full_name: formData.full_name.trim(),
                        phone: formData.phone.trim(),
                        address_line1: formData.address_line1.trim(),
                        address_line2: formData.address_line2.trim() || null,
                        landmark: formData.landmark.trim() || null,
                        city: formData.city.trim(),
                        state: formData.state,
                        pincode: formData.pincode,
                        country: formData.country,
                        type: formData.type,
                        is_default: formData.is_default,
                    })
                    .eq("id", addressId)
                    .eq("user_id", user!.id);

                if (updateError) {
                    setError(updateError.message);
                    return;
                }
            } else {
                // Create new address
                // If setting as default, unset other defaults first
                if (formData.is_default) {
                    await supabase.from("addresses").update({ is_default: false }).eq("user_id", user!.id);
                }

                const { error: insertError } = await supabase.from("addresses").insert({
                    user_id: user!.id,
                    full_name: formData.full_name.trim(),
                    phone: formData.phone.trim(),
                    address_line1: formData.address_line1.trim(),
                    address_line2: formData.address_line2.trim() || null,
                    landmark: formData.landmark.trim() || null,
                    city: formData.city.trim(),
                    state: formData.state,
                    pincode: formData.pincode,
                    country: formData.country,
                    type: formData.type,
                    is_default: formData.is_default,
                    is_active: true,
                });

                if (insertError) {
                    setError(insertError.message);
                    return;
                }
            }

            router.push("/account/addresses");
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            setError(message);
        } finally {
            setIsSaving(false);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-gray-200 border-t-[var(--primary)] rounded-full animate-spin mx-auto"></div>
                    <p className="mt-4 text-sm text-gray-600">Loading address...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[var(--background)] py-8">
            <div className="container mx-auto px-4 max-w-3xl">
                <div className="mb-6">
                    <button
                        onClick={() => router.back()}
                        className="text-sm text-gray-600 hover:text-[var(--primary)] mb-4"
                    >
                        ← Back
                    </button>
                    <h1 className="text-3xl font-bold text-[var(--foreground)]">
                        {isEdit ? "Edit Address" : "Add New Address"}
                    </h1>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 space-y-6">
                    {/* Full Name */}
                    <div>
                        <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 mb-1">
                            Full Name *
                        </label>
                        <input
                            id="fullName"
                            type="text"
                            required
                            value={formData.full_name}
                            onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                            disabled={isSaving}
                            placeholder="Enter full name"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                        />
                    </div>

                    {/* Phone */}
                    <div>
                        <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
                            Phone Number *
                        </label>
                        <input
                            id="phone"
                            type="tel"
                            required
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            disabled={isSaving}
                            placeholder="Enter phone number"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                        />
                    </div>

                    {/* Address Line 1 */}
                    <div>
                        <label htmlFor="addressLine1" className="block text-sm font-medium text-gray-700 mb-1">
                            Address Line 1 *
                        </label>
                        <input
                            id="addressLine1"
                            type="text"
                            required
                            value={formData.address_line1}
                            onChange={(e) => setFormData({ ...formData, address_line1: e.target.value })}
                            disabled={isSaving}
                            placeholder="House/Flat No., Building Name"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                        />
                    </div>

                    {/* Address Line 2 */}
                    <div>
                        <label htmlFor="addressLine2" className="block text-sm font-medium text-gray-700 mb-1">
                            Address Line 2
                        </label>
                        <input
                            id="addressLine2"
                            type="text"
                            value={formData.address_line2}
                            onChange={(e) => setFormData({ ...formData, address_line2: e.target.value })}
                            disabled={isSaving}
                            placeholder="Street, Area, Colony"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                        />
                    </div>

                    {/* Landmark */}
                    <div>
                        <label htmlFor="landmark" className="block text-sm font-medium text-gray-700 mb-1">
                            Landmark
                        </label>
                        <input
                            id="landmark"
                            type="text"
                            value={formData.landmark}
                            onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                            disabled={isSaving}
                            placeholder="Nearby landmark"
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                        />
                    </div>

                    {/* City, State, Pincode */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label htmlFor="city" className="block text-sm font-medium text-gray-700 mb-1">
                                City *
                            </label>
                            <input
                                id="city"
                                type="text"
                                required
                                value={formData.city}
                                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                disabled={isSaving}
                                placeholder="City"
                                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                            />
                        </div>

                        <div>
                            <label htmlFor="state" className="block text-sm font-medium text-gray-700 mb-1">
                                State *
                            </label>
                            <select
                                id="state"
                                required
                                value={formData.state}
                                onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                disabled={isSaving}
                                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                            >
                                <option value="">Select State</option>
                                {INDIAN_STATES.map((state) => (
                                    <option key={state} value={state}>
                                        {state}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="pincode" className="block text-sm font-medium text-gray-700 mb-1">
                                Pincode *
                            </label>
                            <input
                                id="pincode"
                                type="text"
                                required
                                maxLength={6}
                                value={formData.pincode}
                                onChange={(e) => setFormData({ ...formData, pincode: e.target.value.replace(/\D/g, "") })}
                                disabled={isSaving}
                                placeholder="6 digits"
                                className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                            />
                        </div>
                    </div>

                    {/* Country */}
                    <div>
                        <label htmlFor="country" className="block text-sm font-medium text-gray-700 mb-1">
                            Country
                        </label>
                        <input
                            id="country"
                            type="text"
                            value={formData.country}
                            disabled
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-gray-50 text-gray-500 cursor-not-allowed"
                        />
                    </div>

                    {/* Address Type */}
                    <div>
                        <label htmlFor="type" className="block text-sm font-medium text-gray-700 mb-1">
                            Address Type *
                        </label>
                        <select
                            id="type"
                            required
                            value={formData.type}
                            onChange={(e) => setFormData({ ...formData, type: e.target.value as AddressType })}
                            disabled={isSaving}
                            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent disabled:opacity-50"
                        >
                            <option value={AddressType.HOME}>Home</option>
                            <option value={AddressType.WORK}>Work</option>
                            <option value={AddressType.OTHER}>Other</option>
                        </select>
                    </div>

                    {/* Set as Default */}
                    <div className="flex items-center">
                        <input
                            id="isDefault"
                            type="checkbox"
                            checked={formData.is_default}
                            onChange={(e) => setFormData({ ...formData, is_default: e.target.checked })}
                            disabled={isSaving}
                            className="h-4 w-4 text-[var(--primary)] focus:ring-[var(--primary)] border-gray-300 rounded"
                        />
                        <label htmlFor="isDefault" className="ml-2 text-sm text-gray-700">
                            Set as default address
                        </label>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-4 pt-4 border-t border-gray-200">
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="px-6 py-2.5 rounded-lg font-medium text-white bg-[var(--primary)] hover:bg-[#0320a0] disabled:opacity-60 transition-colors"
                        >
                            {isSaving ? "Saving..." : isEdit ? "Update Address" : "Add Address"}
                        </button>
                        <button
                            type="button"
                            onClick={() => router.back()}
                            disabled={isSaving}
                            className="px-6 py-2.5 rounded-lg font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-60 transition-colors"
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function AddressFormPage() {
    return (
        <ProtectedRoute>
            <AddressFormContent />
        </ProtectedRoute>
    );
}

