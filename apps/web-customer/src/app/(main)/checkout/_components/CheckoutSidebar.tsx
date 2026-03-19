"use client";

import * as React from "react";
import { Shield, Ticket, Check, AlertCircle } from "lucide-react";
import { formatPrice } from "@/lib/formatters";
import { RewardSelectionDialog } from "./RewardSelectionDialog";

interface CheckoutSidebarProps {
    mrpTotal: number;
    productDiscount: number;
    couponDiscount: number;
    shipping: number;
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
    mrpTotal,
    productDiscount,
    couponDiscount,
    shipping,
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
    const [isRewardDialogOpen, setIsRewardDialogOpen] = React.useState(false);
    const isStep2 = currentStep === 2;
    const canPlaceOrder = isStep2 && selectedAddressId && !processing;

    const subtotal = mrpTotal - productDiscount;
    const totalBeforeCoupon = subtotal + shipping;
    const totalDiscount = productDiscount + couponDiscount;

    return (
        <div className="lg:col-span-1">
            <div className="sticky top-32 space-y-6">
                <div className="bg-white shadow-xl rounded-[2.5rem] overflow-hidden border border-gray-100">
                    <div className="p-6 sm:p-8 bg-primary text-white">
                        <h3 className="font-black text-xs uppercase tracking-[0.3em] mb-1 opacity-60">Price Details</h3>
                        <div className="flex items-baseline gap-1">
                            <span className="text-3xl font-black">₹{formatPrice(total)}</span>
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Payable</span>
                        </div>
                    </div>

                    <div className="p-6 sm:p-8 space-y-6">
                        <div className="space-y-4">
                            <div className="flex justify-between text-sm sm:text-base">
                                <span className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">Total MRP</span>
                                <span className="font-black text-gray-900">₹{formatPrice(mrpTotal)}</span>
                            </div>
                            {productDiscount > 0 && (
                                <div className="flex justify-between text-sm sm:text-base">
                                    <span className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">Discount on MRP</span>
                                    <span className="font-black text-green-600">- ₹{formatPrice(productDiscount)}</span>
                                </div>
                            )}
                            <div className="flex justify-between text-sm sm:text-base border-t border-gray-50 pt-2">
                                <span className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">Subtotal (GST Included)</span>
                                <span className="font-black text-gray-900">₹{formatPrice(subtotal)}</span>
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
                            
                            {couponDiscount > 0 && (
                                <div className="flex justify-between text-sm sm:text-base pt-2 border-t border-dashed border-gray-200">
                                    <span className="text-gray-500 font-bold uppercase tracking-wider text-[10px]">Order Total</span>
                                    <span className="font-black text-gray-500 line-through decoration-gray-400">₹{formatPrice(totalBeforeCoupon)}</span>
                                </div>
                            )}

                            {couponDiscount > 0 && (
                                <div className="flex justify-between text-sm sm:text-base bg-green-50/50 p-2 rounded-xl border border-green-100/50">
                                    <span className="text-green-700 font-bold uppercase tracking-wider text-[10px]">Coupon Discount</span>
                                    <span className="font-black text-green-600">- ₹{formatPrice(couponDiscount)}</span>
                                </div>
                            )}
                            <div className="space-y-3">
                                <label className="text-gray-500 font-bold uppercase tracking-wider text-[10px] block">Apply Reward Coupon</label>
                                
                                {selectedRewardId ? (
                                    <div className="group relative">
                                        <div className="w-full flex items-center justify-between gap-3 p-4 bg-primary/5 border-2 border-primary rounded-2xl transition-all">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-8 h-8 rounded-lg bg-primary text-white flex items-center justify-center shrink-0">
                                                    <Ticket size={16} />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-[10px] font-black text-primary uppercase tracking-widest leading-none mb-1">Applied</p>
                                                    <p className="font-bold text-slate-900 truncate text-sm">
                                                        {availableRewards.find(r => r.id === selectedRewardId)?.coupon?.code || 
                                                         availableRewards.find(r => r.id === selectedRewardId)?.coupons?.code || "Coupon"}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => onSelectReward?.(null)}
                                                className="p-1 px-3 text-[10px] font-black uppercase tracking-widest text-primary hover:bg-primary/10 rounded-lg transition-colors"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <button
                                        onClick={() => setIsRewardDialogOpen(true)}
                                        className="w-full flex items-center justify-between gap-3 p-4 bg-slate-50 border-2 border-slate-100 hover:border-primary/30 hover:bg-slate-100/50 rounded-2xl transition-all text-left group"
                                    >
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 flex items-center justify-center shrink-0 group-hover:text-primary group-hover:border-primary/20 transition-colors">
                                                <Ticket size={16} />
                                            </div>
                                            <span className="text-sm font-bold text-slate-600 group-hover:text-slate-900 transition-colors">Select a reward coupon</span>
                                        </div>
                                        <div className="p-1 px-3 bg-white border border-slate-200 rounded-lg shadow-sm group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-all flex items-center gap-2">
                                            <span className="text-[10px] font-black uppercase tracking-widest">Select</span>
                                        </div>
                                    </button>
                                )}

                                <RewardSelectionDialog
                                    isOpen={isRewardDialogOpen}
                                    onClose={() => setIsRewardDialogOpen(false)}
                                    rewards={availableRewards}
                                    onSelect={(id: string) => {
                                        onSelectReward?.(id);
                                        setIsRewardDialogOpen(false);
                                    }}
                                    selectedRewardId={selectedRewardId}
                                    subtotal={subtotal}
                                />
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
