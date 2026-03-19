"use client";

import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import SpinWheel, { SpinWheelSlice } from "./SpinWheel";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";

const DEFAULT_SPIN_WHEEL_SETTINGS = {
  is_enabled: false,
};

const SpinWheelManager = () => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winningSliceId, setWinningSliceId] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [showCelebration, setShowCelebration] = useState(false);
  const [hasShownEntryHint, setHasShownEntryHint] = useState(false);
  const [pendingOpen, setPendingOpen] = useState(false);

  // 1. Fetch spin-wheel public payload (settings + active campaign + slices)
  const { data: spinPayload, isLoading: isLoadingCampaign } = useQuery({
    queryKey: ["spin_wheel_public_payload", "v2"],
    queryFn: async () => {
      const response = await fetch("/api/spin-wheel/public", {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error("Failed to load spin wheel settings");
      }
      return response.json();
    },
    initialData: {
      settings: DEFAULT_SPIN_WHEEL_SETTINGS,
      campaign: null,
      slices: [],
    },
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

  const { data: rewardsData, refetch: refetchRewards } = useQuery({
    queryKey: ["spin_rewards_indicator", user?.id],
    queryFn: async () => {
      const response = await fetch("/api/rewards");
      const payload = await response.json().catch(() => ({}));

      if (response.status === 401) {
        return { status: "unauthorized", rewards: [] };
      }

      if (!response.ok) {
        return { status: "error", rewards: [] };
      }

      return payload;
    },
    enabled: !!user,
    staleTime: 60 * 1000,
  });

  const settings = spinPayload?.settings || DEFAULT_SPIN_WHEEL_SETTINGS;
  const campaignData = {
    campaign: spinPayload?.campaign || null,
    slices: (spinPayload?.slices || []) as SpinWheelSlice[],
  };
  const isEnabled = Boolean(settings?.is_enabled && campaignData?.campaign);
  const hasReliableRewardsData = rewardsData?.status === "ok";
  const activeRewardsCount = hasReliableRewardsData
    ? (rewardsData?.rewards || []).filter((reward: any) => !reward.is_used).length
    : 0;

  useEffect(() => {
    if (!pendingOpen || isLoadingCampaign) return;

    if (!isEnabled) {
      toast.error("Spin wheel is currently unavailable.");
      setPendingOpen(false);
      return;
    }

    setResult(null);
    setWinningSliceId(null);
    setIsSpinning(false);
    setIsOpen(true);
    setPendingOpen(false);
  }, [pendingOpen, isLoadingCampaign, isEnabled]);

  useEffect(() => {
    if (!user || !isEnabled || hasShownEntryHint) return;

    const hintMessage = hasReliableRewardsData && activeRewardsCount > 0
      ? `You have ${activeRewardsCount} active reward${activeRewardsCount > 1 ? "s" : ""}.`
      : "Daily Lucky Spin is available now.";

    window.dispatchEvent(
      new CustomEvent("spin-entry-hint", {
        detail: {
          message: hintMessage,
          activeRewardsCount,
        },
      })
    );

    setHasShownEntryHint(true);
  }, [user, isEnabled, activeRewardsCount, hasReliableRewardsData, hasShownEntryHint]);

  useEffect(() => {
    const handleOpenSpinWheel = () => {
      if (isLoadingCampaign) {
        setPendingOpen(true);
        return;
      }

      if (!isEnabled) {
        toast.error("Spin wheel is currently unavailable.");
        return;
      }
      setResult(null);
      setWinningSliceId(null);
      setIsSpinning(false);
      setIsOpen(true);
    };

    window.addEventListener("open-spin-wheel", handleOpenSpinWheel);
    return () => {
      window.removeEventListener("open-spin-wheel", handleOpenSpinWheel);
    };
  }, [isEnabled, isLoadingCampaign]);

  const executeSpin = async () => {
    if (isSpinning) return;

    if (!campaignData?.campaign?.id) {
      toast.error("Spin campaign is unavailable.");
      return;
    }
    
    setIsSpinning(true);
    
    try {
      const response = await fetch("/api/spin-wheel/execute", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ campaign_id: campaignData?.campaign.id }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to spin");
      }

      setWinningSliceId(data.result.slice_id);
      setResult(data.result);
      
    } catch (error: any) {
      toast.error(error.message);
      setIsSpinning(false);
    }
  };

  if (!isEnabled) return null;

  return (
    <>
      {/* Spin Wheel Modal */}
      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isSpinning && setIsOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative bg-white border border-slate-200 rounded-3xl p-8 max-w-lg w-full overflow-hidden shadow-[0_24px_70px_rgba(15,23,42,0.18)]"
            >
              {showCelebration && (
                <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
                  {Array.from({ length: 26 }).map((_, index) => (
                    <span
                      key={`celebrate-${index}`}
                      className="absolute top-[-12%] text-lg"
                      style={{
                        left: `${(index * 17) % 100}%`,
                        animation: `rewardFall ${2.2 + (index % 4) * 0.35}s linear ${(index % 8) * 0.08}s forwards`,
                        opacity: 0.95,
                      }}
                    >
                      {index % 3 === 0 ? "*" : index % 3 === 1 ? "$" : "+"}
                    </span>
                  ))}
                </div>
              )}

              {/* Background Glow */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-72 h-72 bg-gradient-to-br from-sky-100 via-white to-violet-100 blur-[80px]" />
              
              <button
                disabled={isSpinning}
                onClick={() => setIsOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 disabled:opacity-0 transition-all"
              >
                <X size={24} />
              </button>

              <div className="text-center mb-8 relative z-10">
                <h2 className="text-3xl font-bold text-slate-900 mb-2">Daily Lucky Spin</h2>
                <p className="text-slate-600">Spin the wheel and win exclusive vouchers!</p>
              </div>

              <div className="flex flex-col items-center gap-8 relative z-10">
                <SpinWheel
                  slices={campaignData?.slices || []}
                  winningSliceId={winningSliceId}
                  isSpinning={isSpinning}
                  onFinished={(slice) => {
                    setIsSpinning(false);
                    // Notify other components (like AccountSpinPage) to refresh limits
                    window.dispatchEvent(new Event("spin-finished"));
                    
                    if (slice.result_type === "coupon") {
                      setShowCelebration(true);
                      setTimeout(() => setShowCelebration(false), 3200);
                      refetchRewards();
                      toast.success(`Congratulations! You won: ${slice.label}`);
                    } else {
                      toast.message("Better luck next time. Try again tomorrow!");
                    }
                  }}
                  size={300}
                />

                {!winningSliceId ? (
                   <button
                    disabled={isSpinning}
                    onClick={executeSpin}
                    className="w-full py-4 bg-gradient-to-r from-sky-600 to-violet-600 text-white font-bold rounded-2xl shadow-xl shadow-sky-200 hover:opacity-95 disabled:opacity-50 transition-all active:scale-95 text-lg"
                   >
                    {isSpinning ? "Good Luck..." : "SPIN NOW"}
                   </button>
                ) : !isSpinning && (
                    <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                      className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl text-center"
                    >
                      <p className="text-slate-600 text-sm mb-1">Your Reward:</p>
                        <h3 className="text-2xl font-bold text-primary mb-3">{result?.label}</h3>
                      <p className="text-xs text-slate-500">Select this reward coupon at checkout to apply the discount.</p>
                        <button 
                            onClick={() => setIsOpen(false)}
                        className="mt-4 px-8 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-full text-sm transition-all"
                        >
                            Awesome!
                        </button>
                    </motion.div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      <style jsx>{`
        @keyframes rewardFall {
          0% {
            transform: translateY(-10%) rotate(0deg);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          100% {
            transform: translateY(130%) rotate(420deg);
            opacity: 0;
          }
        }
      `}</style>
    </>
  );
};

export default SpinWheelManager;
