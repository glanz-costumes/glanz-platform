"use client";

import Link from "next/link";
import { Sparkles, Gift, Ticket, Clock, AlertCircle } from "lucide-react";
import { useEffect, useState } from "react";

type LimitBreakdown = {
  used: number;
  bonus: number;
  limit: number;
  total_available: number;
  remaining: number;
};

export default function AccountSpinPage() {
  const [loading, setLoading] = useState(true);
  const [limits, setLimits] = useState<Record<string, LimitBreakdown> | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchLimits();

    window.addEventListener("spin-finished", fetchLimits);
    return () => {
      window.removeEventListener("spin-finished", fetchLimits);
    };
  }, []);

  const fetchLimits = async () => {
    try {
      if (!limits) setLoading(true);
      const response = await fetch("/api/spin-wheel/my-limits");
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to load spin limits");
      }

      setLimits(data.limits);
      setError(null);
    } catch (err: any) {
      console.error("Error fetching limits:", err);
      setError(err.message);
      setLimits(null);
    } finally {
      setLoading(false);
    }
  };

  const getPeriodLabel = (period: string) => {
    const labels: Record<string, string> = {
      daily: "Daily",
      weekly: "Weekly",
      monthly: "Monthly",
      yearly: "Yearly",
    };
    return labels[period] || period;
  };

  const canSpin = limits && Object.values(limits).some((l) => l.remaining > 0);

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
        <p className="text-sm font-semibold text-gray-800 mb-4">
          Tap the button below whenever you want to open the spin wheel.
        </p>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("open-spin-wheel"))}
          disabled={!canSpin || loading}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary/90 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          <Ticket size={16} />
          {loading ? "Loading..." : !canSpin ? "No Spins Available" : "Open Spin Wheel"}
        </button>
      </div>

      {!loading && limits && Object.keys(limits).length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Your Spin Limits
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {Object.entries(limits).map(([period, data]) => (
              <div
                key={period}
                className={`rounded-xl border-2 p-5 transition-all relative overflow-hidden ${
                  data.remaining > 0
                    ? "border-emerald-100 bg-emerald-50/50 shadow-sm"
                    : "border-rose-100 bg-rose-50/50 shadow-sm"
                }`}
              >
                {data.remaining === 0 && (
                  <div className="absolute top-0 right-0 p-2">
                    <AlertCircle size={14} className="text-rose-400" />
                  </div>
                )}
                <p className="text-xs font-semibold text-gray-600 uppercase">
                  {getPeriodLabel(period)}
                </p>
                <div className="mt-3 flex items-end justify-between">
                  <div>
                    <p className="text-2xl font-bold text-gray-900">
                      {data.remaining === 0 ? "Limit Reached" : data.remaining}
                    </p>
                    <p className={`text-[10px] font-bold uppercase tracking-wider mt-1 ${data.remaining > 0 ? "text-emerald-600/70" : "text-rose-600/70"}`}>
                      {data.remaining === 0 ? "Used all spins" : `of ${data.total_available} remaining`}
                    </p>
                  </div>
                  <div className="text-right text-xs text-gray-600">
                    {data.bonus > 0 && (
                      <p className="text-green-700 font-semibold">
                        +{data.bonus} bonus
                      </p>
                    )}
                    <p>Used: {data.used}</p>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-4 h-2 bg-gray-100 rounded-full overflow-hidden border border-gray-100/50">
                  <div
                    className={`h-full transition-all duration-700 ease-out ${
                      data.remaining > 0 ? "bg-emerald-500" : "bg-rose-500"
                    }`}
                    style={{
                      width: `${data.remaining === 0 
                        ? 100 
                        : Math.max(5, Math.min(100, ((data.total_available - data.used) / data.total_available) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 flex gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0" />
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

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
