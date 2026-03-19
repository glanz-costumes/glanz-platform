"use client";

import React, { useState, useEffect } from "react";
import { 
  Save, 
  Plus, 
  Trash2, 
  AlertTriangle, 
  RefreshCcw,
  Ticket,
  Palette,
  Gift,
  Sparkles
} from "lucide-react";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import SampleSetupGuideDialog from "@/components/promotions/sample-setup-guide-dialog";
import SpinWheelNav from "@/components/spin-wheel/spin-wheel-nav";

// Local component since we don't want to force extra deps on web-admin yet
// This is a simplified static preview for the admin
const SpinWheelPreview = ({ slices }: { slices: any[] }) => {
  const totalSlices = slices.length || 1;
  const anglePerSlice = 360 / totalSlices;

  return (
    <div className="relative w-64 h-64 mx-auto group">
      <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_45deg,_#1d4ed8,_#cbd5e1,_#1e40af,_#94a3b8,_#1d4ed8)] p-[8px] shadow-xl">
        <div className="w-full h-full rounded-full bg-white" />
      </div>
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-lg transition-transform duration-1000 ease-out group-hover:rotate-[360deg]">
        <circle cx="50" cy="50" r="44" fill="white" />
        {slices.map((slice, i) => {
          const startAngle = i * anglePerSlice;
          const endAngle = (i + 1) * anglePerSlice;
          const x1 = 50 + 44 * Math.cos((Math.PI * (startAngle - 90)) / 180);
          const y1 = 50 + 44 * Math.sin((Math.PI * (startAngle - 90)) / 180);
          const x2 = 50 + 44 * Math.cos((Math.PI * (endAngle - 90)) / 180);
          const y2 = 50 + 44 * Math.sin((Math.PI * (endAngle - 90)) / 180);
          const largeArcFlag = anglePerSlice > 180 ? 1 : 0;
          return (
            <path
              key={i}
              d={`M 50 50 L ${x1} ${y1} A 44 44 0 ${largeArcFlag} 1 ${x2} ${y2} Z`}
              fill="white"
              stroke="#cbd5e1"
              strokeWidth="0.45"
            />
          );
        })}
        <circle cx="50" cy="50" r="6" fill="#dbeafe" stroke="#1d4ed8" strokeWidth="0.8" />
        <circle cx="50" cy="50" r="3.5" fill="#1d4ed8" />
      </svg>
      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-2 w-4 h-6 bg-slate-100 rounded-b-full shadow-md z-10 border border-slate-300">
        <div className="w-0.5 h-4 bg-blue-600 mx-auto mt-1" />
      </div>
    </div>
  );
};

export default function SpinWheelConfigPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [settings, setSettings] = useState({ is_enabled: false, trigger_rules: "home_page" });
  const [campaign, setCampaign] = useState<any>(null);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [slices, setSlices] = useState<any[]>([]);
  const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);
  
  const supabase = createBrowserClient();

  useEffect(() => {
    fetchData();
  }, []);

  const openDateTimePicker = (event: React.MouseEvent<HTMLInputElement>) => {
    const input = event.currentTarget as HTMLInputElement & { showPicker?: () => void };
    if (typeof input.showPicker === "function") {
      try {
        input.showPicker();
      } catch {
        // Ignore NotAllowedError on browsers/environments that restrict picker invocation.
      }
    }
  };

  const fetchData = async (targetCampaignId?: string) => {
    try {
      setLoading(true);
      const url = targetCampaignId ? `/api/spin-wheel?campaign_id=${targetCampaignId}` : "/api/spin-wheel";
      const response = await fetch(url);
      const data = await response.json();

      if (data.error) throw new Error(data.error);

      setSettings(data.settings);
      setCampaign(data.campaign || {
        name: "",
        is_active: false,
        start_date: new Date().toISOString(),
        end_date: null,
        max_spins_per_user_per_day: 1,
      });
      setCampaigns(data.campaigns || []);
      setSlices(data.slices || []);
      setAvailableCoupons(data.availableCoupons || []);
    } catch (error: any) {
      toast.error("Failed to load configuration", { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew = () => {
    setCampaign({
      name: "New Campaign",
      is_active: false,
      start_date: new Date().toISOString(),
      end_date: null,
    });
    setSlices([
      { label: "10% OFF", probability: 25, result_type: "coupon", coupon_id: "", color: "#F59E0B" },
      { label: "Better Luck", probability: 75, result_type: "no_win", color: "#94A3B8" },
    ]);
    toast.info("Form reset for new campaign");
  };

  const handleSave = async () => {
    if (validationMessages.length > 0) {
      toast.error("Fix spin wheel configuration", { description: validationMessages.join(" | ") });
      return;
    }

    try {
      setSaving(true);
      const response = await fetch("/api/spin-wheel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ settings, campaign, slices }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to save");
      }
      toast.success("Spin wheel configuration updated successfully");
      fetchData(campaign.id); // Refresh to get the saved state (and IDs)
    } catch (error: any) {
      toast.error("Failed to save changes", { description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const persistMasterSwitch = async (nextEnabled: boolean) => {
    const nextSettings = { ...settings, is_enabled: nextEnabled };

    if (nextEnabled && validationMessages.length > 0) {
      toast.error("Cannot enable spin wheel", {
        description: "Fix validation warnings before enabling the master switch.",
      });
      return;
    }

    try {
      setSaving(true);
      setSettings(nextSettings);

      const response = await fetch("/api/spin-wheel", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ settings: nextSettings, campaign, slices }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to update master switch");
      }

      toast.success(nextEnabled ? "Spin wheel enabled" : "Spin wheel disabled");
      fetchData(campaign?.id);
    } catch (error: any) {
      setSettings(settings);
      toast.error("Master switch update failed", { description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const addSlice = () => {
    setSlices([...slices, {
      label: "New Prize",
      probability: "",
      result_type: "no_win",
      coupon_id: "",
      color: "#94A3B8"
    }]);
  };

  const removeSlice = (index: number) => {
    setSlices(slices.filter((_, i) => i !== index));
  };

  const updateSlice = (index: number, updates: any) => {
    const newSlices = [...slices];
    newSlices[index] = { ...newSlices[index], ...updates };
    setSlices(newSlices);
  };

  const totalProbability = slices.reduce((sum, s) => sum + (Number(s.probability) || 0), 0);
  const couponUsageMap = new Map(
    availableCoupons.map((coupon: any) => [coupon.id, coupon])
  );
  const now = new Date();
  
  const sliceDiagnostics = slices.map((slice) => {
    const configuredProbability = Number(slice.probability) || 0;
    let effectiveProbability = configuredProbability;
    let reason: string | null = null;

    if (slice.result_type === "coupon") {
      const coupon = slice.coupon_id ? couponUsageMap.get(slice.coupon_id) : null;
      const missingCoupon = !coupon;
      const exhausted = Boolean(
        coupon && coupon.total_max_uses !== null && coupon.total_max_uses > 0 && coupon.usage_count >= coupon.total_max_uses
      );
      const notStarted = Boolean(coupon?.starts_at) && new Date(coupon.starts_at) > now;
      const expired = Boolean(coupon?.expires_at) && new Date(coupon.expires_at) < now;

      if (missingCoupon || exhausted || notStarted || expired) {
        effectiveProbability = 0;
        if (missingCoupon) reason = "Missing coupon";
        else if (exhausted) reason = "Coupon exhausted";
        else if (notStarted) reason = "Coupon not started";
        else if (expired) reason = "Coupon expired";
      }
    }

    return {
      id: slice.id,
      label: String(slice.label || "Untitled"),
      resultType: slice.result_type,
      configuredProbability,
      effectiveProbability,
      reason,
    };
  });

  const effectiveTotalProbability = sliceDiagnostics.reduce((sum, item) => sum + item.effectiveProbability, 0);
  const configuredWinningProbability = sliceDiagnostics
    .filter((item) => item.resultType === "coupon")
    .reduce((sum, item) => sum + item.configuredProbability, 0);
  const effectiveWinningProbability = sliceDiagnostics
    .filter((item) => item.resultType === "coupon")
    .reduce((sum, item) => sum + item.effectiveProbability, 0);
  const degradedSlices = sliceDiagnostics.filter((item) => item.effectiveProbability < item.configuredProbability);

  const exhaustedWinningSlices = slices.filter((slice) => {
    if (slice.result_type !== "coupon" || !slice.coupon_id) return false;
    const coupon = couponUsageMap.get(slice.coupon_id);
    if (!coupon) return true;
    return coupon.total_max_uses !== null && coupon.total_max_uses > 0 && coupon.usage_count >= coupon.total_max_uses;
  }).length;
  
  const couponSliceWithoutCoupon = slices.filter((s) => s.result_type === "coupon" && !s.coupon_id).length;
  const noWinWithCoupon = slices.filter((s) => s.result_type === "no_win" && !!s.coupon_id).length;
  const invalidProbabilities = slices.filter((s) => {
    const probability = Number(s.probability);
    return !Number.isFinite(probability) || probability < 0 || probability > 100;
  }).length;
  const hasEmptyLabel = slices.some((s) => !String(s.label || "").trim());
  const isMasterEnabled = Boolean(settings.is_enabled);
  const isCampaignActive = Boolean(campaign?.is_active);

  const validationMessages: string[] = [];
  
  if (!String(campaign?.name || "").trim()) {
    validationMessages.push("Campaign name is required");
  }

  if (isMasterEnabled || isCampaignActive) {
    if (slices.length < 2) validationMessages.push("Add at least 2 slices");
    if (Math.abs(totalProbability - 100) > 0.001) validationMessages.push("Total probability must be exactly 100%");
    if (couponSliceWithoutCoupon > 0) validationMessages.push("Each coupon slice must have a coupon selected");
    if (noWinWithCoupon > 0) validationMessages.push("No-win slices cannot have coupons");
    if (invalidProbabilities > 0) validationMessages.push("Slice probabilities must be between 0 and 100");
    if (hasEmptyLabel) validationMessages.push("Each slice must have a label");
  }

  if (campaign?.start_date && campaign?.end_date) {
    const start = new Date(campaign.start_date);
    const end = new Date(campaign.end_date);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end < start) {
      validationMessages.push("Campaign end date must be after start date");
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <RefreshCcw className="animate-spin h-8 w-8 text-[var(--admin-secondary)]" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      <SpinWheelNav />
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Gift className="text-[var(--admin-secondary)]" />
            Spin Wheel Management
          </h1>
          <p className="text-[var(--admin-text-muted)] mt-1">
            Configure rewards, probabilities, and global wheel behavior.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowGuide(true)}
            className="flex items-center gap-2 px-4 py-3 border border-[var(--admin-border)] bg-[var(--admin-bg-card)] rounded-2xl text-sm font-bold hover:bg-[var(--admin-bg-subtle)] transition-all"
          >
            <Sparkles size={16} /> Sample Setup Guide
          </button>

          <div className="flex items-center gap-4 bg-[var(--admin-bg-card)] p-3 rounded-2xl border border-[var(--admin-border)]">
            <span className="text-sm font-medium">Master Switch</span>
            <button
              disabled={saving}
              onClick={() => persistMasterSwitch(!settings.is_enabled)}
              className={`w-12 h-6 rounded-full transition-all relative ${settings.is_enabled ? 'bg-[var(--admin-success)]' : 'bg-gray-300'}`}
            >
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.is_enabled ? 'right-1' : 'left-1'}`} />
            </button>
          </div>
        </div>
      </div>

      {/* Campaign Selector & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[var(--admin-bg-card)] p-4 rounded-3xl border border-[var(--admin-border)] shadow-sm">
        <div className="flex items-center gap-3">
          <label className="text-sm font-bold uppercase text-[var(--admin-text-muted)]">Select Campaign:</label>
          <select 
            value={campaign?.id || ""} 
            onChange={(e) => fetchData(e.target.value)}
            className="bg-[var(--admin-bg)] border-[var(--admin-border)] rounded-xl px-4 py-2 text-sm font-semibold focus:ring-2 focus:ring-[var(--admin-secondary)]"
          >
            <option value="">-- Active/Most Recent --</option>
            {campaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.is_active ? "🟢" : "⚪"}
              </option>
            ))}
          </select>
        </div>
        <button 
          onClick={handleCreateNew}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-[var(--admin-border)] text-[var(--admin-text)] rounded-xl text-sm font-bold hover:bg-[var(--admin-bg-subtle)] transition-all"
        >
          <Plus size={16} /> Create New Campaign
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Left Col: Slice Editor */}
        <div className="xl:col-span-2 space-y-6">
          <div className="bg-[var(--admin-bg-card)] rounded-3xl border border-[var(--admin-border)] overflow-hidden shadow-sm">
            <div className="p-6 border-b border-[var(--admin-border)] flex items-center justify-between bg-[var(--admin-bg-subtle)]">
              <h2 className="font-bold flex items-center gap-2">
                <Ticket className="w-5 h-5 text-[var(--admin-secondary)]" />
                Wheel Slices & Prizes
              </h2>
              <button 
                onClick={addSlice}
                className="flex items-center gap-2 px-4 py-2 bg-[var(--admin-secondary)] text-white rounded-xl text-sm font-bold hover:opacity-90 transition-all"
              >
                <Plus size={16} /> Add Slice
              </button>
            </div>

            <div className="p-6">
              <div className="space-y-4">
                {slices.map((slice, index) => (
                  <div key={index} className="flex flex-wrap md:flex-nowrap items-center gap-4 p-4 bg-[var(--admin-bg)] rounded-2xl border border-[var(--admin-border)] hover:border-[var(--admin-secondary-light)] transition-all">
                    <div className="flex flex-col flex-1 min-w-[200px] gap-1">
                      <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)]">Prize Label</label>
                      <input 
                        value={slice.label} 
                        onChange={(e) => updateSlice(index, { label: e.target.value })}
                        placeholder="Prize Label (e.g. 10% OFF)"
                        className="w-full bg-[var(--admin-bg-card)] border border-[var(--admin-border)] rounded-lg px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                      />
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="flex flex-col">
                        <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] mb-1">Result Type</label>
                        <select 
                          value={slice.result_type} 
                          onChange={(e) => updateSlice(index, { result_type: e.target.value })}
                          className="bg-[var(--admin-bg-card)] border-[var(--admin-border)] rounded-lg text-xs px-2 py-1"
                        >
                          <option value="coupon">Coupon</option>
                          <option value="no_win">Better Luck Next Time</option>
                        </select>
                      </div>

                      {slice.result_type === 'coupon' && (
                        <div className="flex flex-col">
                          <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] mb-1">Coupon</label>
                          <select 
                            value={slice.coupon_id} 
                            onChange={(e) => updateSlice(index, { coupon_id: e.target.value })}
                            className="bg-[var(--admin-bg-card)] border-[var(--admin-border)] rounded-lg text-xs px-2 py-1 max-w-[150px]"
                          >
                            <option value="">Select Coupon</option>
                            {availableCoupons.map(c => {
                              const isExhausted = c.total_max_uses > 0 && c.usage_count >= c.total_max_uses;
                              return (
                                <option key={c.id} value={c.id} className={isExhausted ? 'text-red-500' : ''}>
                                  {isExhausted ? '⚠️ EXHAUSTED: ' : ''}{c.code} ({c.discount_value}) - Min: ₹{c.min_order_amount} {isExhausted ? `(${c.usage_count}/${c.total_max_uses})` : ''}
                                </option>
                              );
                            })}
                          </select>
                        </div>
                      )}

                      <div className="flex flex-col w-20">
                        <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] mb-1">Probability</label>
                        <div className="flex items-center gap-1">
                          <input 
                            type="number" 
                            min={0}
                            max={100}
                            step={1}
                            placeholder="0"
                            value={slice.probability ?? ""}
                            onFocus={(e) => e.currentTarget.select()}
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (raw === "") {
                                updateSlice(index, { probability: "" });
                                return;
                              }
                              const parsed = Number(raw);
                              if (Number.isNaN(parsed)) return;
                              const clamped = Math.min(100, Math.max(0, parsed));
                              updateSlice(index, { probability: clamped });
                            }}
                            className="w-full bg-[var(--admin-bg-card)] border-[var(--admin-border)] rounded-lg text-xs px-2 py-1 text-center"
                          />
                          <span className="text-xs text-[var(--admin-text-muted)]">%</span>
                        </div>
                      </div>

                      <button 
                        onClick={() => removeSlice(index)}
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Probability Bar */}
              <div className="mt-8 pt-6 border-t border-[var(--admin-border)]">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold">Total Probability</span>
                  <span className={`text-sm font-bold ${Math.abs(totalProbability - 100) < 0.001 ? 'text-green-500' : 'text-red-500'}`}>
                    {totalProbability}% / 100%
                  </span>
                </div>
                <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden flex shadow-inner">
                  {slices.map((slice, i) => (
                    <div 
                      key={i} 
                      style={{ width: `${(Number(slice.probability) || 0)}%`, backgroundColor: i % 2 === 0 ? "#2563eb" : "#94a3b8" }}
                      className="h-full transition-all duration-500"
                    />
                  ))}
                </div>
                {(isMasterEnabled || isCampaignActive) && Math.abs(totalProbability - 100) > 0.001 && (
                  <p className="text-xs text-red-500 mt-2 flex items-center gap-1 animate-pulse">
                    <AlertTriangle size={12} /> Probabilities must sum to exactly 100% to save an active campaign.
                  </p>
                )}

                {validationMessages.length > 0 && (
                  <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3">
                    <p className="text-xs font-bold text-red-700 uppercase tracking-wider">Validation Errors</p>
                    <ul className="mt-2 text-sm text-red-700 space-y-1">
                      {validationMessages.map((message) => (
                        <li key={message} className="flex items-start gap-2">
                          <AlertTriangle size={14} className="mt-0.5" />
                          <span>{message}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {exhaustedWinningSlices > 0 && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                    <p className="text-xs font-bold text-amber-700 uppercase tracking-wider">Advisory</p>
                    <p className="mt-1 text-sm text-amber-700 flex items-start gap-2">
                      <AlertTriangle size={14} className="mt-0.5" />
                      {exhaustedWinningSlices} winning slice(s) are tied to exhausted or missing coupons. Customers will fall back to "No Win".
                    </p>
                  </div>
                )}

                <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-3">
                  <p className="text-xs font-bold text-sky-700 uppercase tracking-wider">Effective Odds</p>
                  <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-sky-900">
                    <p>
                      Configured Win Odds: <span className="font-bold">{configuredWinningProbability.toFixed(2)}%</span>
                    </p>
                    <p>
                      Effective Win Odds: <span className="font-bold">{effectiveWinningProbability.toFixed(2)}%</span>
                    </p>
                    <p>
                      Configured Total: <span className="font-bold">{totalProbability.toFixed(2)}%</span>
                    </p>
                    <p>
                      Effective Total: <span className="font-bold">{effectiveTotalProbability.toFixed(2)}%</span>
                    </p>
                  </div>

                  {degradedSlices.length > 0 && (
                    <div className="mt-3 border-t border-sky-200 pt-2">
                      <p className="text-xs font-semibold text-sky-800">Slices with degraded odds</p>
                      <ul className="mt-1 text-xs text-sky-800 space-y-1">
                        {degradedSlices.slice(0, 6).map((item) => (
                          <li key={`degraded-${item.id || item.label}`}>
                            {item.label}: {item.configuredProbability}% {"->"} {item.effectiveProbability}%{item.reason ? ` (${item.reason})` : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Preview & Settings */}
        <div className="space-y-6">
          {/* Wheel Preview */}
          <div className="bg-[var(--admin-bg-card)] rounded-3xl border border-[var(--admin-border)] p-8 text-center shadow-sm relative overflow-hidden">
            <h3 className="text-sm font-bold uppercase tracking-widest text-[var(--admin-text-muted)] mb-8">Live Preview</h3>
            <SpinWheelPreview slices={slices} />
            <p className="mt-8 text-xs text-[var(--admin-text-muted)] italic">
              * Hover the wheel to see it spin!
            </p>
          </div>

          {/* Campaign Details */}
          <div className="bg-[var(--admin-bg-card)] rounded-3xl border border-[var(--admin-border)] p-6 shadow-sm">
            <h3 className="font-bold flex items-center gap-2 mb-4">
              <Palette className="w-5 h-5 text-[var(--admin-secondary)]" />
              Campaign Details
            </h3>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-[var(--admin-text-muted)] uppercase block mb-1">Campaign Name</label>
                <input 
                  value={campaign?.name || ""} 
                  onChange={(e) => setCampaign({...campaign, name: e.target.value})}
                  placeholder="e.g. Summer Sale 2024"
                  className="w-full bg-[var(--admin-bg)] border-[var(--admin-border)] rounded-xl px-4 py-2 text-sm font-semibold focus:ring-2 focus:ring-[var(--admin-secondary)]"
                />
              </div>
              <div className="flex items-center gap-2 p-2 bg-[var(--admin-bg)] rounded-xl border border-[var(--admin-border)]">
                 <input 
                    type="checkbox" 
                    id="is_active"
                    checked={campaign?.is_active} 
                    onChange={(e) => setCampaign({...campaign, is_active: e.target.checked})}
                    className="w-4 h-4 rounded text-[var(--admin-secondary)] focus:ring-[var(--admin-secondary)]"
                 />
                 <label htmlFor="is_active" className="text-sm font-bold cursor-pointer">Set as Active Campaign</label>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="text-xs font-bold text-[var(--admin-text-muted)] uppercase block mb-1">Campaign Start</label>
                  <input
                    type="datetime-local"
                    value={campaign?.start_date ? new Date(campaign.start_date).toISOString().slice(0, 16) : ""}
                    onChange={(e) => setCampaign({ ...campaign, start_date: e.target.value ? new Date(e.target.value).toISOString() : null })}
                    onClick={openDateTimePicker}
                    className="w-full bg-[var(--admin-bg)] border-[var(--admin-border)] rounded-xl px-4 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[var(--admin-text-muted)] uppercase block mb-1">Campaign End</label>
                  <input
                    type="datetime-local"
                    value={campaign?.end_date ? new Date(campaign.end_date).toISOString().slice(0, 16) : ""}
                    onChange={(e) => setCampaign({ ...campaign, end_date: e.target.value ? new Date(e.target.value).toISOString() : null })}
                    onClick={openDateTimePicker}
                    className="w-full bg-[var(--admin-bg)] border-[var(--admin-border)] rounded-xl px-4 py-2 text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <button
            disabled={saving || validationMessages.length > 0}
            onClick={handleSave}
            className={`w-full py-4 rounded-3xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-xl ${
              validationMessages.length === 0 ? 'bg-[var(--admin-secondary)] text-white shadow-[var(--admin-secondary)]/20 hover:scale-[1.02]' : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            }`}
          >
            {saving ? <RefreshCcw className="animate-spin" /> : <Save />}
            {campaign?.id ? "UPDATE CAMPAIGN" : "CREATE CAMPAIGN"}
          </button>
        </div>
      </div>

      <SampleSetupGuideDialog open={showGuide} onClose={() => setShowGuide(false)} />
    </div>
  );
}
