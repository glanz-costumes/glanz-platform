"use client";

import * as React from "react";
import { Shield } from "lucide-react";
import { formatPrice } from "@/lib/formatters";

interface CheckoutSidebarProps {
    subtotal: number;
    shipping: number;
    totalDiscount: number;
    total: number;
    processing: boolean;
    onPlaceOrder: () => void;
    currentStep: number;
    selectedAddressId: string | null;
    isShippingLoading?: boolean;
    availableRewards?: Array<{
        id: string;
        coupon_id: string | null;
        is_used: boolean;
        created_at?: string;
        coupon: {
            id: string;
            code: string;
            name: string;
            expires_at: string | null;
            discount_value?: number;
            discount_type?: string;
            min_order_amount?: number;
        } | null;
        coupons: {
            id?: string;
            code: string;
            name: string;
            expires_at: string | null;
            discount_value?: number;
            discount_type?: string;
            min_order_amount?: number;
        } | null;
    }>;
    selectedRewardId?: string | null;
    onSelectReward?: (rewardId: string | null) => void;
}

export function CheckoutSidebar({
    subtotal,
    shipping,
    totalDiscount,
    total,
    processing,
    onPlaceOrder,
    currentStep,
    selectedAddressId,
    isShippingLoading,
    availableRewards = [],
    selectedRewardId = null,
    onSelectReward,
}: CheckoutSidebarProps) {
    const isStep2 = currentStep === 2;
    const canPlaceOrder = isStep2 && selectedAddressId && !processing;

    return (
        <div className="lg:col-span-1">
            <div className="sticky top-32 space-y-6">
                <div className="bg-white shadow-xl rounded-[2.5rem] overflow-hidden border border-gray-100">
                    <div className="p-6 sm:p-8 bg-primary text-white">
                        <h3 className="font-black text-xs uppercase tracking-[0.3em] mb-1 opacity-60">Price Details</h3>
                        <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-black">₹{formatPrice(total)}</span>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Pay</span>
                        </div>
                    </div>

                    <div className="p-6 sm:p-8 space-y-6">
                        <div className="space-y-4">
                            <div className="flex justify-between text-sm sm:text-base">
                                <span className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">Price Subtotal (GST Included)</span>
                                <span className="font-black text-gray-900">₹{formatPrice(subtotal)}</span>
                            </div>
                            {totalDiscount > 0 && (
                                <div className="flex justify-between text-sm sm:text-base">
                                    <span className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">Total Discount</span>
                                    <span className="font-black text-green-600">- ₹{formatPrice(totalDiscount)}</span>
                                </div>
                            )}
                            <div className="flex justify-between text-sm sm:text-base">
                                <span className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">Platform Fee</span>
                                <span className="font-black text-gray-900">FREE</span>
                            </div>
                            <div className="flex justify-between text-sm sm:text-base">
                                <span className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">Shipping Charges</span>
                                {isShippingLoading ? (
                                    <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                                ) : (
                                    <span className="font-black text-gray-900">
                                        {shipping === 0 ? "FREE" : `₹${formatPrice(shipping)}`}
                                    </span>
                                )}
                            </div>
                            <div className="space-y-2">
                                <label className="text-gray-500 font-bold uppercase tracking-wider text-[10px] block">Apply Reward Coupon</label>
                                <select
                                    value={selectedRewardId || ""}
                                    onChange={(e) => onSelectReward?.(e.target.value || null)}
                                    className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                                >
                                    <option value="">No coupon</option>
                                    {availableRewards
                                        .filter((reward) => !reward.is_used)
                                        .map((reward) => {
                                            const couponName = reward.coupon?.name || reward.coupons?.name || "Unknown";
                                            const couponCode = reward.coupon?.code || reward.coupons?.code || "Unknown";
                                            const expiresAt = reward.coupon?.expires_at || reward.coupons?.expires_at;
                                            return (
                                                <option key={reward.coupon_id || reward.id} value={reward.coupon_id || reward.id}>
                                                    {couponCode} - {couponName}
                                                    {expiresAt ? ` (exp ${new Date(expiresAt).toLocaleDateString()})` : ""}
                                                </option>
                                            );
                                        })}
                                </select>
                            </div>
                        </div>

                        <div className="pt-6 border-t border-gray-100">
                            <button
                                onClick={onPlaceOrder}
                                disabled={!canPlaceOrder}
                                className={`w-full py-5 rounded-2xl font-black text-xs uppercase tracking-[0.25em] transition-all duration-300 relative overflow-hidden group shadow-xl ${
                                    canPlaceOrder
                                        ? "bg-primary text-white shadow-primary/30 hover:scale-[1.02] active:scale-95"
                                        : "bg-gray-100 text-gray-400 cursor-not-allowed shadow-none"
                                }`}
                            >
                                <span className="relative z-10 flex items-center justify-center gap-3">
                                    {processing ? "Securing Payment..." : isStep2 ? "Place Order Now" : "Confirm Address First"}
                                </span>
                                {canPlaceOrder && (
                                    <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out"></div>
                                )}
                            </button>
                            
                            {!isStep2 && (
                                <p className="text-center text-[10px] font-bold text-primary uppercase tracking-[0.15em] mt-4 animate-pulse">
                                    Complete Address to Proceed
                                </p>
                            )}

                            {totalDiscount > 0 && (
                                <div className="mt-6 p-4 bg-green-50 rounded-2xl border border-green-100 flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                                        <Shield className="w-4 h-4 text-green-600" />
                                    </div>
                                    <p className="text-[10px] font-bold text-green-700 uppercase tracking-wider leading-relaxed">
                                        You are saving <span className="text-sm font-black">₹{formatPrice(totalDiscount)}</span> on this order
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="px-6 py-4 flex items-center justify-center gap-4 opacity-50 grayscale hover:grayscale-0 transition-all duration-500 cursor-default">
                    <img src="https://razorpay.com/assets/razorpay-logo.svg" alt="Razorpay" className="h-4" />
                    <div className="w-px h-4 bg-gray-200"></div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">Secure Checkout</span>
                </div>
            </div>
        </div>
    );
}
