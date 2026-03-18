"use client";

import Link from "next/link";
import { Sparkles, Gift, Ticket } from "lucide-react";

export default function AccountSpinPage() {
  return (
    <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 p-6 sm:p-8 space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-black font-playfair-custom text-gray-900 flex items-center gap-3">
          <Sparkles className="text-primary" />
          Lucky Spin
        </h2>
        <p className="text-gray-600 mt-2 text-sm sm:text-base">
          Spin daily to win exclusive coupons and use them during checkout.
        </p>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 sm:p-5">
        <p className="text-sm font-semibold text-gray-800">
          Tap the button below whenever you want to open the spin wheel.
        </p>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("open-spin-wheel"))}
          className="mt-4 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary/90 transition-colors"
        >
          <Ticket size={16} />
          Open Spin Wheel
        </button>
      </div>

      <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 sm:p-5">
        <p className="text-sm text-sky-900">
          Won a coupon? You can view all won rewards in
          {" "}
          <Link href="/account/rewards" className="font-bold underline underline-offset-2">
            My Rewards
          </Link>
          .
        </p>
        <Link
          href="/account/rewards"
          className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-sky-700 hover:text-sky-800"
        >
          <Gift size={16} />
          Go to My Rewards
        </Link>
      </div>
    </div>
  );
}
