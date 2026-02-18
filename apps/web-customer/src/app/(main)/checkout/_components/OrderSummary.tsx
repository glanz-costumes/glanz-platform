"use client";

import * as React from "react";
import Image from "next/image";
import { Shield } from "lucide-react";
import { formatPrice } from "@/lib/formatters";

interface OrderItem {
    id: string;
    productId: string;
    name: string;
    image: string | null;
    price: number;
    quantity: number;
    originalPrice?: number;
}

interface OrderSummaryProps {
    currentStep: number;
    items: OrderItem[];
    selectedAddressId: string | null;
}

export function OrderSummary({
    currentStep,
    items,
    selectedAddressId,
}: OrderSummaryProps) {
    return (
        <div className="space-y-4">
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
}
