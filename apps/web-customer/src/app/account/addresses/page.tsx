/**
 * Customer Addresses Page
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/use-auth-store";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";

interface Address {
    id: string;
    label: string;
    full_name: string;
    phone: string;
    address_line_1: string;
    address_line_2?: string;
    city: string;
    state: string;
    country: string;
    pincode: string;
    is_default: boolean;
}

const emptyAddress = {
    label: "",
    full_name: "",
    phone: "",
    address_line_1: "",
    address_line_2: "",
    city: "",
    state: "",
    country: "India",
    pincode: "",
    is_default: false,
};

export default function AddressesPage() {
    const router = useRouter();
    const { user, isLoading, isAuthenticated, checkUser } = useAuthStore();

    // State
    const [addresses, setAddresses] = React.useState<Address[]>([]);
    const [isLoadingAddresses, setIsLoadingAddresses] = React.useState(true);
    const [isEditing, setIsEditing] = React.useState(false);
    const [editingAddress, setEditingAddress] = React.useState<Address | null>(null);
    const [formData, setFormData] = React.useState(emptyAddress);
    const [isSaving, setIsSaving] = React.useState(false);

    // Check auth on mount
    React.useEffect(() => {
        checkUser();
    }, [checkUser]);

    // Redirect to login if not authenticated
    React.useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            router.push("/login");
        }
    }, [isLoading, isAuthenticated, router]);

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

            if (error) {
                console.error("Error fetching addresses:", error);
                return;
            }

            setAddresses(data || []);
        } catch (err) {
            console.error("Error:", err);
        } finally {
            setIsLoadingAddresses(false);
        }
    }, [user]);

    React.useEffect(() => {
        if (user) {
            fetchAddresses();
        }
    }, [user, fetchAddresses]);

    // Handle form input change
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
        }));
    };

    // Open add form
    const handleAddNew = () => {
        setEditingAddress(null);
        setFormData({ ...emptyAddress, is_default: addresses.length === 0 });
        setIsEditing(true);
    };

    // Open edit form
    const handleEdit = (address: Address) => {
        setEditingAddress(address);
        setFormData({
            label: address.label,
            full_name: address.full_name,
            phone: address.phone,
            address_line_1: address.address_line_1,
            address_line_2: address.address_line_2 || "",
            city: address.city,
            state: address.state,
            country: address.country,
            pincode: address.pincode,
            is_default: address.is_default,
        });
        setIsEditing(true);
    };

    // Cancel editing
    const handleCancel = () => {
        setIsEditing(false);
        setEditingAddress(null);
        setFormData(emptyAddress);
    };

    // Save address
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!user) return;

        // Validation
        if (
            !formData.full_name ||
            !formData.phone ||
            !formData.address_line_1 ||
            !formData.city ||
            !formData.state ||
            !formData.pincode
        ) {
            toast.error("Please fill in all required fields");
            return;
        }

        try {
            setIsSaving(true);
            const supabase = createBrowserClient();

            // If setting as default, unset other defaults first
            if (formData.is_default) {
                await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);
            }

            if (editingAddress) {
                // Update existing
                const { error } = await supabase
                    .from("addresses")
                    .update({
                        ...formData,
                        updated_at: new Date().toISOString(),
                    })
                    .eq("id", editingAddress.id);

                if (error) throw error;
                toast.success("Address updated successfully!");
            } else {
                // Create new
                const { error } = await supabase.from("addresses").insert({
                    ...formData,
                    user_id: user.id,
                });

                if (error) throw error;
                toast.success("Address added successfully!");
            }

            // Refresh and close form
            await fetchAddresses();
            handleCancel();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsSaving(false);
        }
    };

    // Delete address
    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this address?")) return;

        try {
            const supabase = createBrowserClient();
            const { error } = await supabase.from("addresses").delete().eq("id", id);

            if (error) throw error;

            toast.success("Address deleted successfully!");
            await fetchAddresses();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        }
    };

    // Set as default
    const handleSetDefault = async (id: string) => {
        if (!user) return;

        try {
            const supabase = createBrowserClient();

            // Unset all defaults first
            await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);

            // Set new default
            const { error } = await supabase.from("addresses").update({ is_default: true }).eq("id", id);

            if (error) throw error;

            toast.success("Default address updated!");
            await fetchAddresses();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        }
    };

    // Loading state
    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 py-12">
                <div className="container mx-auto px-6 max-w-2xl">
                    <div className="animate-pulse">
                        <div className="h-8 bg-gray-200 rounded w-48 mb-8" />
                        <div className="space-y-4">
                            <div className="h-32 bg-gray-200 rounded-xl" />
                            <div className="h-32 bg-gray-200 rounded-xl" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!isAuthenticated || !user) {
        return null;
    }

    return (
        <div className="min-h-screen bg-gray-50 py-12">
            <div className="container mx-auto px-6 max-w-2xl">
                {/* Breadcrumb */}
                <div className="mb-8">
                    <Link href="/account" className="text-[var(--primary)] hover:underline text-sm">
                        ← Back to Account
                    </Link>
                </div>

                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">My Addresses</h1>
                    {!isEditing && (
                        <button
                            onClick={handleAddNew}
                            className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-white bg-[var(--primary)] hover:bg-[var(--primary)]/90 transition-all cursor-pointer"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Add Address
                        </button>
                    )}
                </div>

                {/* Add/Edit Form */}
                {isEditing && (
                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
                        <h2 className="text-lg font-semibold text-gray-900 mb-4">
                            {editingAddress ? "Edit Address" : "Add New Address"}
                        </h2>

                        <form onSubmit={handleSave} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                                        Label (e.g., Home, Work)
                                    </label>
                                    <input
                                        type="text"
                                        name="label"
                                        value={formData.label}
                                        onChange={handleInputChange}
                                        placeholder="Home"
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name *</label>
                                    <input
                                        type="text"
                                        name="full_name"
                                        value={formData.full_name}
                                        onChange={handleInputChange}
                                        required
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone *</label>
                                <input
                                    type="tel"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Address Line 1 *</label>
                                <input
                                    type="text"
                                    name="address_line_1"
                                    value={formData.address_line_1}
                                    onChange={handleInputChange}
                                    required
                                    placeholder="House/Flat No., Building, Street"
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1.5">Address Line 2</label>
                                <input
                                    type="text"
                                    name="address_line_2"
                                    value={formData.address_line_2}
                                    onChange={handleInputChange}
                                    placeholder="Landmark, Area (Optional)"
                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">City *</label>
                                    <input
                                        type="text"
                                        name="city"
                                        value={formData.city}
                                        onChange={handleInputChange}
                                        required
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">State *</label>
                                    <input
                                        type="text"
                                        name="state"
                                        value={formData.state}
                                        onChange={handleInputChange}
                                        required
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Country</label>
                                    <input
                                        type="text"
                                        name="country"
                                        value={formData.country}
                                        onChange={handleInputChange}
                                        disabled
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Pincode *</label>
                                    <input
                                        type="text"
                                        name="pincode"
                                        value={formData.pincode}
                                        onChange={handleInputChange}
                                        required
                                        maxLength={6}
                                        className="w-full px-4 py-3 rounded-xl border border-gray-200 outline-none focus:ring-2 focus:ring-[var(--primary)]/20 focus:border-[var(--primary)]"
                                    />
                                </div>
                            </div>

                            <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    name="is_default"
                                    checked={formData.is_default}
                                    onChange={handleInputChange}
                                    className="w-4 h-4 rounded border-gray-300 text-[var(--primary)] focus:ring-[var(--primary)]"
                                />
                                <span className="text-sm text-gray-700">Set as default address</span>
                            </label>

                            <div className="flex gap-3 pt-2">
                                <button
                                    type="submit"
                                    disabled={isSaving}
                                    className="px-6 py-3 rounded-xl font-semibold text-white bg-[var(--primary)] hover:bg-[var(--primary)]/90 disabled:opacity-60 transition-all cursor-pointer"
                                >
                                    {isSaving ? "Saving..." : editingAddress ? "Update Address" : "Save Address"}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleCancel}
                                    className="px-6 py-3 rounded-xl font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-all cursor-pointer"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Address List */}
                {isLoadingAddresses ? (
                    <div className="space-y-4">
                        <div className="h-32 bg-gray-200 rounded-xl animate-pulse" />
                        <div className="h-32 bg-gray-200 rounded-xl animate-pulse" />
                    </div>
                ) : addresses.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-xl border border-gray-100">
                        <svg
                            className="w-16 h-16 mx-auto text-gray-300 mb-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                            />
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1.5}
                                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                        </svg>
                        <p className="text-gray-500 mb-4">No addresses saved yet</p>
                        {!isEditing && (
                            <button
                                onClick={handleAddNew}
                                className="text-[var(--primary)] font-semibold hover:underline cursor-pointer"
                            >
                                Add your first address
                            </button>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        {addresses.map((address) => (
                            <div
                                key={address.id}
                                className={`bg-white rounded-xl border p-5 ${
                                    address.is_default
                                        ? "border-[var(--primary)] ring-1 ring-[var(--primary)]"
                                        : "border-gray-100"
                                }`}
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-2">
                                            {address.label && (
                                                <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs font-medium rounded">
                                                    {address.label}
                                                </span>
                                            )}
                                            {address.is_default && (
                                                <span className="px-2 py-0.5 bg-[var(--primary)]/10 text-[var(--primary)] text-xs font-medium rounded">
                                                    Default
                                                </span>
                                            )}
                                        </div>
                                        <p className="font-semibold text-gray-900">{address.full_name}</p>
                                        <p className="text-sm text-gray-600 mt-1">
                                            {address.address_line_1}
                                            {address.address_line_2 && `, ${address.address_line_2}`}
                                        </p>
                                        <p className="text-sm text-gray-600">
                                            {address.city}, {address.state} - {address.pincode}
                                        </p>
                                        <p className="text-sm text-gray-500 mt-1">{address.phone}</p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-4 mt-4 pt-4 border-t border-gray-100">
                                    <button
                                        onClick={() => handleEdit(address)}
                                        className="text-sm font-medium text-[var(--primary)] hover:underline cursor-pointer"
                                    >
                                        Edit
                                    </button>
                                    {!address.is_default && (
                                        <button
                                            onClick={() => handleSetDefault(address.id)}
                                            className="text-sm font-medium text-gray-600 hover:underline cursor-pointer"
                                        >
                                            Set as Default
                                        </button>
                                    )}
                                    <button
                                        onClick={() => handleDelete(address.id)}
                                        className="text-sm font-medium text-red-600 hover:underline cursor-pointer"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
