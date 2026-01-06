/**
 * Addresses List Page
 * Display and manage user addresses
 */

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/lib/auth-provider";
import { ProtectedRoute } from "@/components/protected-route";
import { createBrowserClient } from "@glanz/supabase-client";
import { Address, AddressType } from "@glanz/contracts";

function AddressesContent() {
    const router = useRouter();
    const { user } = useAuth();
    const [addresses, setAddresses] = React.useState<Address[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);

    React.useEffect(() => {
        if (user) {
            fetchAddresses();
        }
    }, [user]);

    const fetchAddresses = async () => {
        try {
            setIsLoading(true);
            const supabase = createBrowserClient();

            const { data, error: fetchError } = await supabase
                .from("addresses")
                .select("*")
                .eq("user_id", user!.id)
                .eq("is_active", true)
                .order("is_default", { ascending: false })
                .order("created_at", { ascending: false });

            if (fetchError) {
                setError(fetchError.message);
                return;
            }

            setAddresses(data || []);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSetDefault = async (addressId: string) => {
        try {
            const supabase = createBrowserClient();

            // First, unset all defaults
            await supabase.from("addresses").update({ is_default: false }).eq("user_id", user!.id);

            // Then set the selected address as default
            const { error } = await supabase
                .from("addresses")
                .update({ is_default: true })
                .eq("id", addressId)
                .eq("user_id", user!.id);

            if (error) {
                setError(error.message);
                return;
            }

            fetchAddresses();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            setError(message);
        }
    };

    const handleDelete = async (addressId: string) => {
        if (!confirm("Are you sure you want to delete this address?")) {
            return;
        }

        try {
            const supabase = createBrowserClient();

            const { error } = await supabase
                .from("addresses")
                .update({ is_active: false })
                .eq("id", addressId)
                .eq("user_id", user!.id);

            if (error) {
                setError(error.message);
                return;
            }

            fetchAddresses();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An error occurred";
            setError(message);
        }
    };

    const getAddressTypeLabel = (type: AddressType) => {
        switch (type) {
            case AddressType.HOME:
                return "Home";
            case AddressType.WORK:
                return "Work";
            case AddressType.OTHER:
                return "Other";
            default:
                return type;
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
                <div className="text-center">
                    <div className="w-12 h-12 border-4 border-gray-200 border-t-[var(--primary)] rounded-full animate-spin mx-auto"></div>
                    <p className="mt-4 text-sm text-gray-600">Loading addresses...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[var(--background)] py-8">
            <div className="container mx-auto px-4 max-w-5xl">
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <button
                            onClick={() => router.back()}
                            className="text-sm text-gray-600 hover:text-[var(--primary)] mb-4 block"
                        >
                            ← Back
                        </button>
                        <h1 className="text-3xl font-bold text-[var(--foreground)]">Addresses</h1>
                        <p className="text-gray-600 mt-2">Manage your delivery addresses</p>
                    </div>
                    <Link
                        href="/account/addresses/new"
                        className="px-6 py-2.5 rounded-lg font-medium text-white bg-[var(--primary)] hover:bg-[#0320a0] transition-colors"
                    >
                        Add New Address
                    </Link>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
                        {error}
                    </div>
                )}

                {addresses.length === 0 ? (
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
                        <svg
                            className="w-16 h-16 text-gray-400 mx-auto mb-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                            />
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                        </svg>
                        <h3 className="text-lg font-semibold text-gray-700 mb-2">No addresses yet</h3>
                        <p className="text-gray-500 mb-6">Add your first address to get started</p>
                        <Link
                            href="/account/addresses/new"
                            className="inline-block px-6 py-2.5 rounded-lg font-medium text-white bg-[var(--primary)] hover:bg-[#0320a0] transition-colors"
                        >
                            Add Address
                        </Link>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {addresses.map((address) => (
                            <div
                                key={address.id}
                                className={`bg-white rounded-lg shadow-sm border-2 p-6 ${
                                    address.is_default ? "border-[var(--primary)]" : "border-gray-200"
                                }`}
                            >
                                <div className="flex items-start justify-between mb-4">
                                    <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded">
                                                {getAddressTypeLabel(address.type)}
                                            </span>
                                            {address.is_default && (
                                                <span className="px-2 py-1 text-xs font-medium bg-[var(--primary)] text-white rounded">
                                                    Default
                                                </span>
                                            )}
                                        </div>
                                        <h3 className="font-semibold text-[var(--foreground)]">{address.full_name}</h3>
                                        <p className="text-sm text-gray-600">{address.phone}</p>
                                    </div>
                                </div>

                                <div className="text-sm text-gray-700 mb-4">
                                    <p>{address.address_line1}</p>
                                    {address.address_line2 && <p>{address.address_line2}</p>}
                                    {address.landmark && <p className="text-gray-500">Landmark: {address.landmark}</p>}
                                    <p>
                                        {address.city}, {address.state} {address.pincode}
                                    </p>
                                    <p>{address.country}</p>
                                </div>

                                <div className="flex gap-2 pt-4 border-t border-gray-200">
                                    <Link
                                        href={`/account/addresses/${address.id}`}
                                        className="flex-1 px-4 py-2 text-sm font-medium text-[var(--primary)] border border-[var(--primary)] rounded-lg hover:bg-[var(--primary)] hover:text-white transition-colors text-center"
                                    >
                                        Edit
                                    </Link>
                                    {!address.is_default && (
                                        <button
                                            onClick={() => handleSetDefault(address.id)}
                                            className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                                        >
                                            Set Default
                                        </button>
                                    )}
                                    <button
                                        onClick={() => handleDelete(address.id)}
                                        className="px-4 py-2 text-sm font-medium text-red-600 border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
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

export default function AddressesPage() {
    return (
        <ProtectedRoute>
            <AddressesContent />
        </ProtectedRoute>
    );
}

