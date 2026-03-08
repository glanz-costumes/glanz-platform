/**
 * Customer Addresses Page
 */

"use client";

import * as React from "react";
import { useAuth } from "@/hooks/use-auth";
import { createBrowserClient } from "@glanz/supabase-client";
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
}

const initialFormData = {
    type: "home" as "home" | "work" | "other",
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

export default function AddressesPage() {
    const { user } = useAuth();

    // Addresses state
    const [addresses, setAddresses] = React.useState<Address[]>([]);
    const [isLoadingAddresses, setIsLoadingAddresses] = React.useState(true);

    // Form state
    const [isEditing, setIsEditing] = React.useState(false);
    const [editingAddress, setEditingAddress] = React.useState<Address | null>(null);
    const [formData, setFormData] = React.useState(initialFormData);
    const [isSaving, setIsSaving] = React.useState(false);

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
            setAddresses(data || []);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            toast.error(message);
        } finally {
            setIsLoadingAddresses(false);
        }
    }, [user]);

    React.useEffect(() => {
        fetchAddresses();
    }, [fetchAddresses]);

    // Handle form input change
    const handleInputChange = async (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;
        
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));

        // Auto-fill City and State based on Pincode
        if (name === "pincode" && value.length === 6) {
            try {
                // Using api.postalpincode.in for Indian pincodes (Free)
                const response = await fetch(`https://api.postalpincode.in/pincode/${value}`);
                const data = await response.json();
                
                if (data?.[0]?.Status === "Success" && data[0].PostOffice?.[0]) {
                    const postOffice = data[0].PostOffice[0];
                    setFormData((prev) => ({
                        ...prev,
                        city: postOffice.District || prev.city,
                        state: postOffice.State || prev.state,
                    }));
                }
            } catch (err) {
                console.error("Error fetching pincode details:", err);
            }
        }
    };

    // Start add new
    const handleAddNew = () => {
        // Check address limit
        if (addresses.length >= 3) {
            toast.error("You can only save up to 3 addresses");
            return;
        }
        setEditingAddress(null);
        setFormData(initialFormData);
        setIsEditing(true);
    };

    // Start edit
    const handleEdit = (address: Address) => {
        setEditingAddress(address);
        setFormData({
            type: address.type || "home",
            full_name: address.full_name,
            phone: address.phone,
            address_line1: address.address_line1,
            address_line2: address.address_line2 || "",
            landmark: address.landmark || "",
            city: address.city,
            state: address.state,
            country: address.country || "India",
            pincode: address.pincode,
            is_default: address.is_default,
        });
        setIsEditing(true);
    };

    // Cancel edit
    const handleCancel = () => {
        setIsEditing(false);
        setEditingAddress(null);
        setFormData(initialFormData);
    };

    // Save address
    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) {
            toast.error("You must be logged in to save addresses");
            return;
        }

        // Validate required fields
        if (!formData.full_name.trim()) {
            toast.error("Full name is required");
            return;
        }

        if (!formData.phone.trim()) {
            toast.error("Phone number is required");
            return;
        }

        // Validate Indian phone number (10 digits starting with 6, 7, 8, or 9)
        const phoneRegex = /^[6-9]\d{9}$/;
        const cleanPhone = formData.phone.replace(/\s+/g, "").replace(/^(\+91|91|0)/, "");
        if (!phoneRegex.test(cleanPhone)) {
            toast.error("Please enter a valid 10-digit Indian mobile number");
            return;
        }

        if (!formData.address_line1.trim()) {
            toast.error("Address Line 1 is required");
            return;
        }

        if (!formData.city.trim()) {
            toast.error("City is required");
            return;
        }

        if (!formData.state.trim()) {
            toast.error("State is required");
            return;
        }

        if (!formData.pincode.trim()) {
            toast.error("Pincode is required");
            return;
        }

        // Validate Indian pincode (6 digits)
        const pincodeRegex = /^\d{6}$/;
        if (!pincodeRegex.test(formData.pincode)) {
            toast.error("Please enter a valid 6-digit pincode");
            return;
        }

        try {
            setIsSaving(true);
            const supabase = createBrowserClient();

            // console.log("Form data before submit:", formData);

            // Prepare data with correct column names
            const addressData = {
                type: formData.type,
                full_name: formData.full_name,
                phone: formData.phone,
                address_line1: formData.address_line1,
                address_line2: formData.address_line2 || null,
                landmark: formData.landmark || null,
                city: formData.city,
                state: formData.state,
                country: formData.country,
                pincode: formData.pincode,
                is_default: formData.is_default,
            };

            // console.log("Address data to insert:", addressData);

            // If setting as default, unset other defaults first
            if (formData.is_default) {
                await supabase.from("addresses").update({ is_default: false }).eq("user_id", user.id);
            }

            if (editingAddress) {
                // Update existing
                const { error } = await supabase.from("addresses").update(addressData).eq("id", editingAddress.id);

                if (error) {
                    console.error("Update error:", error);
                    toast.error(error.message || "Failed to update address");
                    return;
                }
                toast.success("Address updated successfully!");
            } else {
                // Create new
                const { error } = await supabase.from("addresses").insert({
                    ...addressData,
                    user_id: user.id,
                });

                if (error) {
                    console.error("Insert error:", error);
                    toast.error(error.message || "Failed to add address");
                    return;
                }
                toast.success("Address added successfully!");
            }

            handleCancel();
            await fetchAddresses();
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

    const getTypeLabel = (type: string) => {
        switch (type) {
            case "home":
                return "Home";
            case "work":
                return "Work";
            default:
                return "Other";
        }
    };

    return (
        <div className="space-y-4 sm:space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h2 className="text-xl sm:text-2xl font-black font-playfair-custom text-gray-900 tracking-tight">My Addresses</h2>
                {!isEditing && addresses.length < 3 && (
                    <button
                        onClick={handleAddNew}
                        className="flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm uppercase tracking-widest text-white bg-primary hover:bg-primary/90 transition-all cursor-pointer shadow-lg shadow-primary/20"
                    >
                        <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Add Address
                    </button>
                )}
                {!isEditing && addresses.length >= 3 && (
                    <span className="text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest">Maximum 3 addresses</span>
                )}
            </div>

            {/* Add/Edit Form */}
            {isEditing && (
                <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-4 sm:p-6 lg:p-8">
                    <h3 className="text-xl sm:text-2xl font-black font-playfair-custom text-gray-900 tracking-tight mb-4 sm:mb-6 border-b border-gray-100 pb-4">
                        {editingAddress ? "Edit Address" : "Add New Address"}
                    </h3>

                    <form onSubmit={handleSave} className="space-y-3 sm:space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                            <div>
                                <label className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none">
                                    Address Type
                                </label>
                                <select
                                    name="type"
                                    value={formData.type}
                                    onChange={handleInputChange}
                                    className="w-full px-4 sm:px-5 py-3 sm:py-4 bg-white rounded-xl sm:rounded-2xl border border-gray-200 outline-none text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                >
                                    <option value="home">Home</option>
                                    <option value="work">Work</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none">
                                    Full Name *
                                </label>
                                <input
                                    type="text"
                                    name="full_name"
                                    value={formData.full_name}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-4 sm:px-5 py-3 sm:py-4 bg-white rounded-xl sm:rounded-2xl border border-gray-200 outline-none text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none">
                                Phone *
                            </label>
                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleInputChange}
                                required
                                className="w-full px-4 sm:px-5 py-3 sm:py-4 bg-white rounded-xl sm:rounded-2xl border border-gray-200 outline-none text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                            <div>
                                <label className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none">
                                    Pincode *
                                </label>
                                <input
                                    type="text"
                                    name="pincode"
                                    value={formData.pincode}
                                    onChange={handleInputChange}
                                    required
                                    maxLength={6}
                                    placeholder="6-digit pincode"
                                    className="w-full px-4 sm:px-5 py-3 sm:py-4 bg-white rounded-xl sm:rounded-2xl border border-gray-200 outline-none text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none">
                                    Country
                                </label>
                                <input
                                    type="text"
                                    name="country"
                                    value={formData.country}
                                    onChange={handleInputChange}
                                    disabled
                                    className="w-full px-4 sm:px-5 py-3 sm:py-4 rounded-xl sm:rounded-2xl border border-gray-200 bg-gray-50 text-gray-500 text-sm sm:text-base font-medium cursor-not-allowed"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none">
                                Address Line 1 *
                            </label>
                            <input
                                type="text"
                                name="address_line1"
                                value={formData.address_line1}
                                onChange={handleInputChange}
                                required
                                placeholder="House/Flat No., Building, Street"
                                className="w-full px-4 sm:px-5 py-3 sm:py-4 bg-white rounded-xl sm:rounded-2xl border border-gray-200 outline-none text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary"
                            />
                        </div>

                        <div>
                            <label className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none">
                                Address Line 2
                            </label>
                            <input
                                type="text"
                                name="address_line2"
                                value={formData.address_line2}
                                onChange={handleInputChange}
                                placeholder="Area, Locality (Optional)"
                                className="w-full px-4 sm:px-5 py-3 sm:py-4 bg-white rounded-xl sm:rounded-2xl border border-gray-200 outline-none text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary"
                            />
                        </div>

                        <div>
                            <label className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none">
                                Landmark
                            </label>
                            <input
                                type="text"
                                name="landmark"
                                value={formData.landmark}
                                onChange={handleInputChange}
                                placeholder="Near landmark (Optional)"
                                className="w-full px-4 sm:px-5 py-3 sm:py-4 bg-white rounded-xl sm:rounded-2xl border border-gray-200 outline-none text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                            <div>
                                <label className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none">
                                    City *
                                </label>
                                <input
                                    type="text"
                                    name="city"
                                    value={formData.city}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-4 sm:px-5 py-3 sm:py-4 bg-white rounded-xl sm:rounded-2xl border border-gray-200 outline-none text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] sm:text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5 sm:mb-2 leading-none">
                                    State *
                                </label>
                                <input
                                    type="text"
                                    name="state"
                                    value={formData.state}
                                    onChange={handleInputChange}
                                    required
                                    className="w-full px-4 sm:px-5 py-3 sm:py-4 bg-white rounded-xl sm:rounded-2xl border border-gray-200 outline-none text-sm sm:text-base font-medium focus:ring-2 focus:ring-primary/20 focus:border-primary"
                                />
                            </div>
                        </div>

                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                name="is_default"
                                checked={formData.is_default}
                                onChange={handleInputChange}
                                className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary"
                            />
                            <span className="text-xs sm:text-sm font-bold text-gray-700 uppercase tracking-wider">Set as default address</span>
                        </label>

                        <div className="flex gap-2 sm:gap-3 pt-2">
                            <button
                                type="submit"
                                disabled={isSaving}
                                className="px-6 sm:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm uppercase tracking-widest text-white bg-primary hover:bg-primary/90 disabled:opacity-60 transition-all cursor-pointer shadow-lg shadow-primary/20"
                            >
                                {isSaving ? "Saving..." : editingAddress ? "Update Address" : "Save Address"}
                            </button>
                            <button
                                type="button"
                                onClick={handleCancel}
                                className="px-6 sm:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm uppercase tracking-widest text-gray-700 bg-gray-100 hover:bg-gray-200 transition-all cursor-pointer"
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Address List */}
            {isLoadingAddresses ? (
                <div className="space-y-3 sm:space-y-4">
                    <div className="h-28 sm:h-32 bg-gray-200 rounded-lg sm:rounded-xl animate-pulse" />
                    <div className="h-28 sm:h-32 bg-gray-200 rounded-lg sm:rounded-xl animate-pulse" />
                </div>
            ) : addresses.length === 0 ? (
                <div className="text-center py-12 sm:py-20 bg-white rounded-[2rem] border border-gray-100 shadow-sm">
                    <svg
                        className="w-12 h-12 sm:w-16 sm:h-16 mx-auto text-gray-200 mb-4 sm:mb-6"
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
                    <h3 className="text-lg sm:text-xl font-black font-playfair-custom text-gray-900 mb-2">No addresses saved yet</h3>
                    <p className="text-xs sm:text-sm text-gray-500 mb-4 sm:mb-6">Add your first address to get started</p>
                    {!isEditing && (
                        <button
                            onClick={handleAddNew}
                            className="px-6 sm:px-8 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm uppercase tracking-widest text-white bg-primary hover:bg-primary/90 transition-all cursor-pointer shadow-lg shadow-primary/20"
                        >
                            Add your first address
                        </button>
                    )}
                </div>
            ) : (
                <div className="space-y-3 sm:space-y-4">
                    {addresses.map((address) => (
                        <div
                            key={address.id}
                            className={`rounded-xl sm:rounded-2xl border p-4 sm:p-5 ${
                                address.is_default ? "border-primary ring-1 ring-(--primary)" : "border-gray-100"
                            }`}
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-1.5 sm:gap-2 mb-2 sm:mb-3">
                                        <span className="px-2 sm:px-2.5 py-1 bg-gray-100 text-gray-600 text-[10px] sm:text-xs font-black uppercase tracking-widest rounded-lg">
                                            {getTypeLabel(address.type)}
                                        </span>
                                        {address.is_default && (
                                            <span className="px-2 sm:px-2.5 py-1 bg-primary/10 text-primary text-[10px] sm:text-xs font-black uppercase tracking-widest rounded-lg">
                                                Default
                                            </span>
                                        )}
                                    </div>
                                    <p className="font-black text-sm sm:text-base lg:text-lg text-gray-900 mb-1">{address.full_name}</p>
                                    <p className="text-xs sm:text-sm text-gray-600 mt-0.5 sm:mt-1 font-medium">
                                        {address.address_line1}
                                        {address.address_line2 && `, ${address.address_line2}`}
                                    </p>
                                    {address.landmark && (
                                        <p className="text-xs sm:text-sm text-gray-500 font-medium">Near: {address.landmark}</p>
                                    )}
                                    <p className="text-xs sm:text-sm text-gray-600 font-medium">
                                        {address.city}, {address.state} - {address.pincode}
                                    </p>
                                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5 sm:mt-1 font-medium">{address.phone}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3 sm:gap-4 mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-gray-100">
                                <button
                                    onClick={() => handleEdit(address)}
                                    className="text-xs sm:text-sm font-black uppercase tracking-widest text-primary hover:text-primary/80 cursor-pointer transition-colors"
                                >
                                    Edit
                                </button>
                                {!address.is_default && (
                                    <button
                                        onClick={() => handleSetDefault(address.id)}
                                        className="text-xs sm:text-sm font-black uppercase tracking-widest text-gray-600 hover:text-gray-900 cursor-pointer transition-colors"
                                    >
                                        Set as Default
                                    </button>
                                )}
                                <button
                                    onClick={() => handleDelete(address.id)}
                                    className="text-xs sm:text-sm font-black uppercase tracking-widest text-red-600 hover:text-red-700 cursor-pointer transition-colors"
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
