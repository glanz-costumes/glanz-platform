"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Gift, Copy, Clock, Ticket, ShoppingBag, Sparkles } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { motion } from "framer-motion";

export default function RewardsPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["user_rewards"],
    queryFn: async () => {
      const response = await fetch("/api/rewards");
      const payload = await response.json().catch(() => ({}));

      if (response.status === 401) {
        return { status: "unauthorized", rewards: [] };
      }

      if (!response.ok) {
        throw new Error(payload?.error || "Failed to fetch rewards");
      }

      return payload;
    },
  });

  const copyToClipboard = async (text?: string) => {
    if (!text || !text.trim()) {
      toast.error("Coupon code is unavailable for this reward.");
      return;
    }

    await navigator.clipboard.writeText(text);
    toast.success("Coupon code copied to clipboard!");
  };

  const rewards = data?.rewards || [];

  if (isLoading) {
    return (
      <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-8 flex items-center justify-center min-h-[320px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-8 min-h-[240px] flex flex-col items-center justify-center text-center">
        <h3 className="text-lg font-bold text-gray-900">Unable to load rewards</h3>
        <p className="mt-2 text-sm text-gray-600">{(error as Error)?.message || "Please try again in a moment."}</p>
      </div>
    );
  }

  if (data?.status === "unauthorized") {
    return (
      <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-8 min-h-[240px] flex flex-col items-center justify-center text-center">
        <h3 className="text-lg font-bold text-gray-900">Sign in to view rewards</h3>
        <p className="mt-2 text-sm text-gray-600">Your rewards are linked to your account.</p>
        <Link
          href="/login?redirect=/account/rewards"
          className="mt-5 inline-flex items-center gap-2 px-5 py-3 bg-primary text-white rounded-xl font-bold hover:opacity-90 transition-all"
        >
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-6 sm:p-8">
        <h2 className="text-2xl sm:text-3xl font-black font-playfair-custom text-gray-900 flex items-center gap-3">
          <Gift className="text-primary" />
          My Rewards
        </h2>
        <p className="text-gray-600 mt-2 text-sm sm:text-base">
          Your exclusive vouchers won from the lucky spin wheel.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rewards.length === 0 ? (
          <div className="col-span-full bg-white rounded-[2rem] shadow-sm border border-gray-100 py-14 text-center px-6">
            <div className="w-14 h-14 rounded-full bg-primary/10 text-primary mx-auto mb-4 flex items-center justify-center">
              <Sparkles size={24} />
            </div>
            <h3 className="text-xl font-bold mb-2 text-gray-900">No rewards yet</h3>
            <p className="text-gray-600 mb-6">Try your daily spin and collect exciting coupons.</p>
            <Link
              href="/account/spin"
              className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-xl font-bold hover:opacity-90 transition-all"
            >
              <Ticket size={16} />
              Go to Lucky Spin
            </Link>
          </div>
        ) : (
          rewards.map((reward: any) => {
            const coupon = reward.coupon || reward.coupons || null;
            const couponCode = coupon?.code || "N/A";
            const hasCouponCode = Boolean(coupon?.code);

            return (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={reward.id}
              className={`relative overflow-hidden group p-6 rounded-[1.5rem] border transition-all bg-white ${
                reward.is_used
                  ? "border-gray-200 opacity-80"
                  : "border-sky-100 shadow-sm hover:shadow-md"
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="p-3 rounded-xl bg-sky-500/10 text-sky-700">
                  <Ticket />
                </div>
                {reward.is_used ? (
                  <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 bg-gray-100 text-gray-500 rounded-full border border-gray-200">
                    Used
                  </span>
                ) : (
                  <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 bg-sky-600 text-white rounded-full border border-sky-700 shadow-sm">
                    Active
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <h3 className="text-2xl font-black text-sky-900 leading-tight">
                  {coupon?.discount_value ?? ""} {coupon?.discount_type === "percentage" ? "%" : "INR"} OFF
                </h3>
                <p className="text-sm font-medium text-sky-800/70 uppercase tracking-wide">
                  {coupon?.name || "Reward Coupon"}
                </p>
              </div>

              <div className="mt-6 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => !reward.is_used && copyToClipboard(coupon?.code)}
                  className={`flex-1 flex items-center justify-between gap-3 px-4 py-3 rounded-xl border-2 border-dashed transition-all ${
                    reward.is_used || !hasCouponCode
                      ? "border-gray-200 text-gray-400 cursor-not-allowed"
                      : "border-sky-200 bg-sky-50/40 hover:border-sky-400 text-sky-900"
                  }`}
                >
                  <span className="font-mono font-bold tracking-tight">{couponCode}</span>
                  <Copy size={16} className="opacity-60" />
                </button>

                {!reward.is_used && (
                  <div className="flex flex-col gap-2">
                    <Link
                      href="/checkout"
                      className="p-3 bg-sky-900 text-white rounded-xl hover:scale-105 transition-transform flex items-center justify-center gap-2"
                      title="Use Now"
                    >
                      <ShoppingBag size={18} />
                      <span className="text-xs font-bold uppercase tracking-wider">Use Now</span>
                    </Link>
                  </div>
                )}

                {reward.is_used && reward.reserved_order_id && (
                  <Link
                    href={`/orders/${reward.reserved_order_id}`}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-slate-200 transition-all border border-slate-200"
                  >
                    <ShoppingBag size={16} />
                    View Order
                  </Link>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-sky-100 flex flex-col gap-2">
                <div className="flex flex-wrap items-center gap-4 text-[10px] text-sky-800/50 font-bold uppercase tracking-wider">
                  <div className="flex items-center gap-1.5">
                    <Clock size={12} />
                    Won: {new Date(reward.created_at).toLocaleDateString()}
                  </div>
                  {coupon?.min_order_amount > 0 && (
                    <div className="flex items-center gap-1.5 ml-auto">
                      Min: INR {coupon.min_order_amount}
                    </div>
                  )}
                </div>

                {/* Usage Detail */}
                <div className="flex flex-wrap gap-2 mt-1">
                  {coupon?.applicable_vendor_names?.length > 0 && (
                    <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">
                      <Ticket size={10} />
                      Only for {coupon.applicable_vendor_names.join(", ")}
                    </div>
                  )}
                  {coupon?.applicable_category_names?.length > 0 && (
                    <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">
                      <Ticket size={10} />
                      Only for {coupon.applicable_category_names.join(", ")}
                    </div>
                  )}
                  {coupon?.applicable_product_ids?.length > 0 && (
                    <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-sky-700 bg-sky-50 px-2 py-0.5 rounded-md border border-sky-100">
                      <Ticket size={10} />
                      Selected Products Only
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )})
        )}
      </div>
    </div>
  );
}
