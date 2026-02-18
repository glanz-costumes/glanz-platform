"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";

interface AddressHeaderSelectorProps {
    showHeaderAddress: boolean;
    addresses: any[];
    authLoading: boolean;
    showAddressDrawer: boolean;
    setShowAddressDrawer: (show: boolean) => void;
}

export function AddressHeaderSelector({
    showHeaderAddress,
    addresses,
    authLoading,
    showAddressDrawer,
    setShowAddressDrawer,
}: AddressHeaderSelectorProps) {
    const { user } = useAuth();

    return (
        <>
            {/* Address Row (Mobile & Desktop logic) */}
            <div 
                className={`px-4 bg-white border-b border-gray-100 flex items-center justify-between transition-[max-height,opacity,padding] duration-500 ease-in-out overflow-hidden ${
                    showHeaderAddress ? "max-h-12 opacity-100 py-2.5" : "max-h-0 opacity-0 py-0 border-none"
                }`}
            >
                <div className="flex items-center gap-2 truncate">
                    <svg className="w-3.5 h-3.5 text-primary flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="text-[11px] font-medium text-gray-600 truncate">
                        {authLoading ? (
                            "Loading..."
                        ) : user ? (
                            addresses.length > 0 ? (
                                <>
                                    Deliver to <span className="font-bold text-gray-900">{addresses[0].city} {addresses[0].pincode}</span>
                                </>
                            ) : (
                                "Add address for delivery details"
                            )
                        ) : (
                            "Select your address to see delivery timing"
                        )}
                    </span>
                </div>
                <button 
                    onClick={() => setShowAddressDrawer(true)}
                    className="text-[11px] font-bold text-primary uppercase tracking-wider pl-4 py-2 -mr-2 active:opacity-70 cursor-pointer"
                    aria-label="Change delivery address"
                    aria-expanded={showAddressDrawer}
                    aria-haspopup="true"
                >
                    Change
                </button>
            </div>

            {/* Mobile Address Drawer */}
            <div 
                className={`fixed inset-0 z-[60] bg-black/40 transition-opacity duration-300 lg:hidden ${
                    showAddressDrawer ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                }`}
                onClick={() => setShowAddressDrawer(false)}
            >
                <div 
                    className={`absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl p-6 transition-transform duration-300 ${
                        showAddressDrawer ? "translate-y-0" : "translate-y-full"
                    }`}
                    onClick={e => e.stopPropagation()}
                >
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-2xl font-bold text-gray-900 font-playfair-custom">Select Address</h3>
                        <button onClick={() => setShowAddressDrawer(false)} className="text-gray-400 p-2 -mr-2 cursor-pointer">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                    
                    <div className="space-y-3 mb-8 max-h-[40vh] overflow-y-auto pr-1">
                        <div className="space-y-3">
                            {authLoading ? (
                                <div className="py-4 text-center text-sm text-gray-500">Loading addresses...</div>
                            ) : !user ? (
                                <Link 
                                    href="/login"
                                    className="w-full text-left p-4 border border-gray-100 rounded-2xl flex items-start gap-4 hover:border-primary/30 hover:bg-primary/5 transition-all active:scale-[0.98] cursor-pointer group"
                                    onClick={() => setShowAddressDrawer(false)}
                                >
                                    <div className="w-5 h-5 rounded-full border border-gray-300 mt-0.5 shrink-0 group-hover:border-primary/50" />
                                    <div className="flex-1">
                                        <p className="font-bold text-gray-900">Login to see saved addresses</p>
                                        <p className="text-sm text-primary font-bold mt-1">Login Now</p>
                                    </div>
                                </Link>
                            ) : addresses.length > 0 ? (
                                <>
                                    <div className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-6 mb-2 ml-1">Saved Addresses</div>
                                    {addresses.map((address) => (
                                        <button 
                                            key={address.id}
                                            className={`w-full text-left p-4 border rounded-2xl flex items-start gap-4 transition-all active:scale-[0.98] cursor-pointer ${
                                                address.is_default ? "border-primary bg-primary/5" : "border-gray-100"
                                            }`}
                                            onClick={() => {
                                                setShowAddressDrawer(false);
                                            }}
                                        >
                                            <div className={`w-5 h-5 rounded-full border mt-0.5 shrink-0 flex items-center justify-center ${
                                                address.is_default ? "border-primary bg-primary" : "border-gray-300"
                                            }`}>
                                                {address.is_default && <div className="w-2 h-2 bg-white rounded-full" />}
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                    <p className="font-bold text-gray-900">Deliver to {address.city}</p>
                                                    <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded uppercase tracking-wider">{address.type}</span>
                                                </div>
                                                <p className="text-sm text-gray-500 mt-1 line-clamp-1">{address.address_line1}, {address.city} - {address.pincode}</p>
                                            </div>
                                        </button>
                                    ))}
                                </>
                            ) : (
                                <div className="text-center py-8">
                                    <p className="text-gray-500 mb-4">No saved addresses found</p>
                                    <Link 
                                        href="/account/addresses"
                                        className="inline-block px-6 py-3 bg-primary text-white rounded-xl font-bold text-sm"
                                        onClick={() => setShowAddressDrawer(false)}
                                    >
                                        Add New Address
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
