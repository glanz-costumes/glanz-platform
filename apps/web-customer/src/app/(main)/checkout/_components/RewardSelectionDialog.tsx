"use client";

import * as React from "react";
import { X, Ticket, Clock, Check, AlertCircle, Info } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { formatPrice } from "@/lib/formatters";

interface Reward {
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
        applicable_vendor_ids?: string[];
        applicable_category_ids?: string[];
        applicable_product_ids?: string[];
        applicable_vendor_names?: string[];
        applicable_category_names?: string[];
    } | null;
    coupons: {
        id?: string;
        code: string;
        name: string;
        expires_at: string | null;
        discount_value?: number;
        discount_type?: string;
        min_order_amount?: number;
        applicable_vendor_ids?: string[];
        applicable_category_ids?: string[];
        applicable_product_ids?: string[];
        applicable_vendor_names?: string[];
        applicable_category_names?: string[];
    } | null;
}

interface RewardSelectionDialogProps {
    isOpen: boolean;
    onClose: () => void;
    rewards: Reward[];
    onSelect: (rewardId: string) => void;
    selectedRewardId: string | null;
    subtotal: number;
}

export function RewardSelectionDialog({
    isOpen,
    onClose,
    rewards,
    onSelect,
    selectedRewardId,
    subtotal
}: RewardSelectionDialogProps) {
    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                    />
                    
                    <motion.div
                        initial={{ scale: 0.9, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.9, opacity: 0, y: 20 }}
                        className="relative bg-white border border-slate-200 rounded-[2.5rem] p-6 sm:p-8 max-w-xl w-full max-h-[85vh] overflow-hidden shadow-[0_24px_70px_rgba(15,23,42,0.18)] flex flex-col"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-6">
                            <div>
                                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Select Reward</h2>
                                <p className="text-slate-500 text-sm font-medium">Choose a voucher to apply to your order</p>
                            </div>
                            <button
                                onClick={onClose}
                                className="p-2 hover:bg-slate-100 rounded-full transition-colors transition-transform active:scale-90"
                            >
                                <X size={24} className="text-slate-400" />
                            </button>
                        </div>

                        {/* List */}
                        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4 pb-4">
                            {rewards.length === 0 ? (
                                <div className="text-center py-12 px-6">
                                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                                        <Ticket size={32} />
                                    </div>
                                    <h3 className="font-bold text-slate-900">No rewards available</h3>
                                    <p className="text-slate-500 text-sm mt-1">You haven't won any coupons yet.</p>
                                </div>
                            ) : (
                                rewards.map((reward) => {
                                    const coupon = reward.coupon || reward.coupons;
                                    const minOrder = Number(coupon?.min_order_amount || 0);
                                    const isEligible = subtotal >= minOrder;
                                    const discountValue = coupon?.discount_value ?? 0;
                                    const discountType = coupon?.discount_type === "percentage" ? "%" : "₹";
                                    const isSelected = selectedRewardId === reward.id;

                                    return (
                                        <div
                                            key={reward.id}
                                            className={`relative group rounded-3xl border-2 transition-all p-5 flex flex-col sm:flex-row gap-4 sm:items-center ${
                                                isSelected
                                                    ? "border-primary bg-primary/5 ring-4 ring-primary/10"
                                                    : !isEligible
                                                    ? "border-slate-100 bg-slate-50/50 opacity-80"
                                                    : "border-slate-100 hover:border-primary/30 hover:bg-slate-50"
                                            }`}
                                        >
                                            {/* Left side: Tag icon + Discount */}
                                            <div className="flex items-center gap-4 shrink-0">
                                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner ${
                                                    isSelected ? "bg-primary text-white" : "bg-white text-slate-400 border border-slate-100"
                                                }`}>
                                                    <Ticket size={24} />
                                                </div>
                                                <div className="sm:hidden">
                                                    <h3 className="font-black text-xl text-slate-900">
                                                        {discountType === "₹" ? "₹" : ""}{discountValue}{discountType === "%" ? "%" : ""} OFF
                                                    </h3>
                                                </div>
                                            </div>

                                            {/* Content */}
                                            <div className="flex-1 min-w-0">
                                                <div className="hidden sm:block">
                                                    <h3 className="font-black text-xl text-slate-900 tracking-tight">
                                                        {discountType === "₹" ? "₹" : ""}{discountValue}{discountType === "%" ? "%" : ""} OFF
                                                    </h3>
                                                </div>
                                                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mt-0.5 truncate">
                                                    {coupon?.name}
                                                </p>
                                                
                                                    <div className="mt-3 flex flex-wrap items-center gap-3">
                                                        <div className="px-2.5 py-1 bg-slate-100 rounded-lg text-[10px] font-black text-slate-600 uppercase tracking-wider font-mono">
                                                            {coupon?.code}
                                                        </div>
                                                        {minOrder > 0 && (
                                                            <div className={`flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${isEligible ? "text-slate-400" : "text-amber-600"}`}>
                                                                <Info size={12} />
                                                                Min: ₹{formatPrice(minOrder)}
                                                            </div>
                                                        )}
                                                        {/* Usage Restrictions Details */}
                                                        {coupon?.applicable_vendor_names?.length ? (
                                                            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                                                                <Ticket size={12} />
                                                                Only for {coupon.applicable_vendor_names.join(", ")}
                                                            </div>
                                                        ) : (coupon?.applicable_vendor_ids?.length || 0) > 0 && (
                                                            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                                                                <Ticket size={12} />
                                                                Specific Shops Only
                                                            </div>
                                                        )}

                                                        {coupon?.applicable_category_names?.length ? (
                                                            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                                                                <Ticket size={12} />
                                                                Only for {coupon.applicable_category_names.join(", ")}
                                                            </div>
                                                        ) : (coupon?.applicable_category_ids?.length || 0) > 0 && (
                                                            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                                                                <Ticket size={12} />
                                                                Selected Categories Only
                                                            </div>
                                                        )}

                                                        {(coupon?.applicable_product_ids?.length || 0) > 0 && (
                                                            <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-primary">
                                                                <Ticket size={12} />
                                                                Selected Products Only
                                                            </div>
                                                        )}
                                                    </div>

                                                {!isEligible && (
                                                    <div className="mt-3 flex items-start gap-2 p-2 bg-amber-50 rounded-xl border border-amber-100">
                                                        <AlertCircle size={14} className="text-amber-600 mt-0.5 shrink-0" />
                                                        <p className="text-[10px] font-bold text-amber-700 uppercase tracking-wider leading-relaxed">
                                                            Needs ₹{formatPrice(minOrder - subtotal)} more in cart to use this
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            {/* Action */}
                                            <div className="shrink-0 pt-2 sm:pt-0">
                                                <button
                                                    onClick={() => isEligible && onSelect(reward.id)}
                                                    disabled={!isEligible}
                                                    className={`w-full sm:w-auto px-6 py-3 rounded-[1.25rem] font-black text-xs uppercase tracking-widest transition-all ${
                                                        isSelected
                                                            ? "bg-primary text-white scale-105 shadow-lg shadow-primary/20"
                                                            : !isEligible
                                                            ? "bg-slate-200 text-slate-400 cursor-not-allowed"
                                                            : "bg-slate-900 text-white hover:bg-slate-800 active:scale-95 shadow-md shadow-slate-200"
                                                    }`}
                                                >
                                                    {isSelected ? (
                                                        <span className="flex items-center gap-2">
                                                            <Check size={14} strokeWidth={3} /> Selected
                                                        </span>
                                                    ) : isEligible ? (
                                                        "Apply"
                                                    ) : (
                                                        "Excluded"
                                                    )}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
