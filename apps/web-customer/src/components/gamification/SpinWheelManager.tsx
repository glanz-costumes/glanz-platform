"use client";

import React, { useState, useEffect } from "react";
import { createClient } from "@glanz/supabase-client";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { Gift, X, Wand2, Sparkles } from "lucide-react";
import SpinWheel, { SpinWheelSlice } from "./SpinWheel";
import { toast } from "sonner";

const DEFAULT_SPIN_WHEEL_SETTINGS = {
  is_enabled: false,
};

const SpinWheelManager = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winningSliceId, setWinningSliceId] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [hasCheckedEligibility, setHasCheckedEligibility] = useState(false);
  
  const supabase = createClient();

  // 1. Fetch Global Settings
  const { data: settings } = useQuery({
    queryKey: ["platform_settings", "spin_wheel_settings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("platform_settings")
        .select("setting_value")
        .eq("setting_key", "spin_wheel_settings")
        .limit(1);

      if (error) {
        console.warn("[SpinWheelManager] Failed to load spin settings:", error.message);
        return DEFAULT_SPIN_WHEEL_SETTINGS;
      }

      const row = data?.[0] as { setting_value?: { is_enabled?: boolean } } | undefined;
      return row?.setting_value || DEFAULT_SPIN_WHEEL_SETTINGS;
    },
    initialData: DEFAULT_SPIN_WHEEL_SETTINGS,
  });

  // 2. Fetch Active Campaign & Slices
  const { data: campaignData, isLoading: isLoadingCampaign } = useQuery({
    queryKey: ["active_spin_campaign"],
    queryFn: async () => {
      const { data: campaigns, error: campaignError } = await supabase
        .from("spin_wheel_campaigns")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(1);

      if (campaignError) {
        console.warn("[SpinWheelManager] Failed to load active campaign:", campaignError.message);
        return null;
      }

      const campaign = campaigns?.[0];

      if (!campaign) return null;

      const { data: slices } = await supabase
        .from("spin_wheel_slices")
        .select("*")
        .eq("campaign_id", campaign.id);

      return { campaign, slices: (slices || []) as SpinWheelSlice[] };
    },
    enabled: !!settings?.is_enabled,
  });

  const isEnabled = settings?.is_enabled && campaignData?.campaign;

  const handleOpen = () => {
    setResult(null);
    setWinningSliceId(null);
    setIsSpinning(false);
    setIsOpen(true);
  };

  const executeSpin = async () => {
    if (isSpinning) return;
    
    setIsSpinning(true);
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast.error("Please login to spin the wheel!");
        setIsOpen(false);
        return;
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/execute-spin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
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
      {/* Floating Trigger Button */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={handleOpen}
        className="fixed bottom-24 right-6 min-w-16 h-16 bg-gradient-to-tr from-primary to-rose-500 text-white rounded-full shadow-[0_0_20px_rgba(231,76,60,0.5)] z-40 flex items-center justify-center overflow-hidden group"
      >
        <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
        <Wand2 className="relative z-10 animate-bounce" />
        <div className="absolute -top-1 -right-1">
            <Sparkles className="text-yellow-300 w-6 h-6 animate-pulse" />
        </div>
      </motion.button>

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
              className="relative bg-neutral-900 border border-white/10 rounded-3xl p-8 max-w-lg w-full overflow-hidden shadow-2xl"
            >
              {/* Background Glow */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-primary/20 blur-[100px]" />
              
              <button
                disabled={isSpinning}
                onClick={() => setIsOpen(false)}
                className="absolute top-4 right-4 text-white/40 hover:text-white disabled:opacity-0 transition-all"
              >
                <X size={24} />
              </button>

              <div className="text-center mb-8 relative z-10">
                <h2 className="text-3xl font-bold text-white mb-2">Daily Lucky Spin</h2>
                <p className="text-white/60">Spin the wheel and win exclusive vouchers!</p>
              </div>

              <div className="flex flex-col items-center gap-8 relative z-10">
                <SpinWheel
                  slices={campaignData?.slices || []}
                  winningSliceId={winningSliceId}
                  isSpinning={isSpinning}
                  onFinished={(slice) => {
                    setIsSpinning(false);
                    toast.success(`Congratulations! You won: ${slice.label}`);
                  }}
                  size={300}
                />

                {!winningSliceId ? (
                   <button
                    disabled={isSpinning}
                    onClick={executeSpin}
                    className="w-full py-4 bg-primary text-white font-bold rounded-2xl shadow-xl shadow-primary/20 hover:bg-primary/90 disabled:opacity-50 transition-all active:scale-95 text-lg"
                   >
                    {isSpinning ? "Good Luck..." : "SPIN NOW"}
                   </button>
                ) : !isSpinning && (
                    <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="w-full p-4 bg-white/5 border border-white/10 rounded-2xl text-center"
                    >
                        <p className="text-white/60 text-sm mb-1">Your Reward:</p>
                        <h3 className="text-2xl font-bold text-primary mb-3">{result?.label}</h3>
                        <p className="text-xs text-white/40">The discount will be applied automatically at checkout.</p>
                        <button 
                            onClick={() => setIsOpen(false)}
                            className="mt-4 px-8 py-2 bg-white/10 hover:bg-white/20 text-white rounded-full text-sm transition-all"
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
    </>
  );
};

export default SpinWheelManager;
