"use client";

import React, { useState, useEffect } from "react";
import { RefreshCcw, Calendar, AlertTriangle, Trash2, Edit2, Plus, Save } from "lucide-react";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import SpinWheelNav from "@/components/spin-wheel/spin-wheel-nav";

interface SpinLimitPolicy {
  id: string;
  campaign_id: string;
  period_type: "daily" | "weekly" | "monthly" | "yearly";
  limit_count: number;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
  updated_at: string;
}

export default function SpinWheelLimitsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [policies, setPolicies] = useState<SpinLimitPolicy[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string>("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    period_type: "daily" as "daily" | "weekly" | "monthly" | "yearly",
    limit_count: 1,
    starts_at: "" as string,
    ends_at: "" as string,
  });

  const supabase = createBrowserClient();

  useEffect(() => {
    fetchCampaigns();
  }, []);

  useEffect(() => {
    if (selectedCampaign) {
      fetchPolicies(selectedCampaign);
    }
  }, [selectedCampaign]);

  const fetchCampaigns = async () => {
    try {
      const { data, error } = await supabase
        .from("spin_wheel_campaigns")
        .select("id, name, is_active")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setCampaigns(data || []);
      if (data && data.length > 0) {
        setSelectedCampaign(data[0].id);
      }
    } catch (error: any) {
      toast.error("Failed to load campaigns", { description: error.message });
    }
  };

  const fetchPolicies = async (campaignId: string) => {
    try {
      setLoading(true);
      const response = await fetch(`/api/spin-wheel/limits?campaign_id=${campaignId}`);
      const data = await response.json();

      if (data.error) throw new Error(data.error);
      setPolicies(data.policies || []);
    } catch (error: any) {
      toast.error("Failed to load policies", { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleAddPolicy = async () => {
    const limit = typeof formData.limit_count === "string" ? parseInt(formData.limit_count) : formData.limit_count;
    
    if (!selectedCampaign || !formData.period_type || !limit || limit < 1) {
      toast.error("Please enter a valid spin limit (minimum 1)");
      return;
    }

    try {
      setSaving(true);
      const response = await fetch("/api/spin-wheel/limits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaign_id: selectedCampaign,
          period_type: formData.period_type,
          limit_count: limit,
          is_active: true,
          starts_at: formData.starts_at || null,
          ends_at: formData.ends_at || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create policy");
      }

      toast.success("Policy created successfully");
      fetchPolicies(selectedCampaign);
      setFormData({ period_type: "daily", limit_count: 1, starts_at: "", ends_at: "" });
    } catch (error: any) {
      toast.error("Failed to create policy", { description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePolicy = async (id: string) => {
    const limit = typeof formData.limit_count === "string" ? parseInt(formData.limit_count) : formData.limit_count;

    if (!limit || limit < 1) {
      toast.error("Please enter a valid spin limit (minimum 1)");
      return;
    }

    try {
      setSaving(true);
      const response = await fetch(`/api/spin-wheel/limits/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          limit_count: limit,
          starts_at: formData.starts_at || null,
          ends_at: formData.ends_at || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update policy");
      }

      toast.success("Policy updated successfully");
      fetchPolicies(selectedCampaign);
      setEditingId(null);
      setFormData({ period_type: "daily", limit_count: 1, starts_at: "", ends_at: "" });
    } catch (error: any) {
      toast.error("Failed to update policy", { description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePolicy = async (id: string) => {
    if (!confirm("Are you sure you want to delete this policy?")) return;

    try {
      setSaving(true);
      const response = await fetch(`/api/spin-wheel/limits/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to delete policy");
      }

      toast.success("Policy deleted successfully");
      fetchPolicies(selectedCampaign);
    } catch (error: any) {
      toast.error("Failed to delete policy", { description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const periodLabels = {
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
    yearly: "Yearly",
  };

  const activePolicies = policies.filter(p => p.is_active);

  if (!selectedCampaign && campaigns.length === 0 && !loading) {
    return (
      <div className="p-6 space-y-8 max-w-5xl mx-auto">
        <SpinWheelNav />
        <div className="p-12 text-center bg-[var(--admin-bg-card)] rounded-3xl border border-[var(--admin-border)] shadow-sm">
          <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
             <AlertTriangle size={32} />
          </div>
          <h2 className="text-xl font-bold mb-2">No Campaigns Found</h2>
          <p className="text-[var(--admin-text-muted)] mb-6">Create a campaign first to configure limits.</p>
          <a href="/dashboard/spin-wheel" className="px-6 py-3 bg-[var(--admin-secondary)] text-white rounded-2xl font-bold hover:opacity-90 transition-all inline-block">
            Go to Configurations
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 max-w-5xl mx-auto">
      <SpinWheelNav />
      
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Calendar className="text-[var(--admin-secondary)]" />
            Spin Limit Management
          </h1>
          <p className="text-[var(--admin-text-muted)] mt-1">
            Configure how often customers can spin the wheel.
          </p>
        </div>

        <div className="bg-[var(--admin-bg-card)] p-4 rounded-3xl border border-[var(--admin-border)] shadow-sm flex items-center gap-4 min-w-[300px]">
          <div className="flex flex-col flex-1">
            <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] mb-1">Active Campaign</label>
            <select
              value={selectedCampaign}
              onChange={(e) => setSelectedCampaign(e.target.value)}
              className="w-full bg-transparent border-none text-sm font-bold focus:ring-0 cursor-pointer p-0"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.is_active ? "🟢" : "⚪"}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4">
        
        {/* Left Col: Policy List */}
        <div className="space-y-6">
          <div className="bg-[var(--admin-bg-card)] rounded-3xl border border-[var(--admin-border)] shadow-sm overflow-hidden min-h-[400px]">
            <div className="p-6 border-b border-[var(--admin-border)] flex items-center justify-between bg-[var(--admin-bg-subtle)]">
              <h2 className="font-bold flex items-center gap-2">
                <RefreshCcw className="w-5 h-5 text-[var(--admin-secondary)]" />
                Active Policies
              </h2>
              <span className="bg-[var(--admin-secondary-light)] text-[var(--admin-secondary)] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                {activePolicies.length} Set
              </span>
            </div>

            <div className="p-6">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-3 text-[var(--admin-text-muted)]">
                  <RefreshCcw className="animate-spin h-8 w-8 text-[var(--admin-secondary)]" />
                  <p className="text-sm font-medium">Fetching policies...</p>
                </div>
              ) : activePolicies.length === 0 ? (
                <div className="text-center py-16 px-4">
                  <div className="w-16 h-16 bg-gray-50 text-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
                     <AlertTriangle size={24} />
                  </div>
                  <p className="text-[var(--admin-text-muted)] font-bold text-sm">No policies configured for this campaign</p>
                  <p className="text-xs text-[var(--admin-text-muted)] mt-1 uppercase tracking-wider">Add a new limit to get started</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {activePolicies.map((policy) => (
                    <div
                      key={policy.id}
                      className="group flex items-center justify-between p-5 bg-[var(--admin-bg)] rounded-2xl border border-[var(--admin-border)] hover:border-[var(--admin-secondary-light)] hover:shadow-md transition-all duration-300"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-white rounded-xl shadow-sm border border-[var(--admin-border)] flex items-center justify-center text-xl">
                           {policy.period_type === 'daily' ? '☀️' : 
                            policy.period_type === 'weekly' ? '📅' : 
                            policy.period_type === 'monthly' ? '🌙' : '⭐'}
                        </div>
                        <div>
                          <p className="font-bold text-[var(--admin-text)]">
                            {periodLabels[policy.period_type]} Limit
                          </p>
                          <p className="text-xs text-[var(--admin-text-muted)] font-medium">
                            Allows <span className="text-[var(--admin-secondary)] font-bold">{policy.limit_count}</span> spins per user
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => {
                            setEditingId(policy.id);
                            setFormData({
                              period_type: policy.period_type,
                              limit_count: policy.limit_count,
                              starts_at: policy.starts_at || "",
                              ends_at: policy.ends_at || "",
                            });
                          }}
                          className="p-2.5 text-blue-600 bg-white border border-blue-100 hover:bg-blue-50 rounded-xl transition-all shadow-sm"
                          title="Edit Policy"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeletePolicy(policy.id)}
                          className="p-2.5 text-red-600 bg-white border border-red-100 hover:bg-red-50 rounded-xl transition-all shadow-sm"
                          title="Delete Policy"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Col: Add/Edit Form */}
        <div className="space-y-6">
          <div className="bg-[var(--admin-bg-card)] rounded-3xl border border-[var(--admin-border)] p-8 shadow-sm">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-3">
              {editingId ? (
                <><Edit2 className="text-blue-500" /> Edit Policy</>
              ) : (
                <><Plus className="text-[var(--admin-secondary)]" /> Add New Limit</>
              )}
            </h2>

            <div className="space-y-6">
              <div>
                <label className="text-xs font-bold text-[var(--admin-text-muted)] uppercase block mb-2">Period Type</label>
                <select
                  value={formData.period_type}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      period_type: e.target.value as "daily" | "weekly" | "monthly" | "yearly",
                    })
                  }
                  disabled={!!editingId}
                  className="w-full bg-[var(--admin-bg)] border-[var(--admin-border)] rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-[var(--admin-secondary)] disabled:opacity-50"
                >
                  <option value="daily">Daily resets at UTC 00:00</option>
                  <option value="weekly">Weekly resets every Monday</option>
                  <option value="monthly">Monthly resets on the 1st</option>
                  <option value="yearly">Yearly resets on Jan 1st</option>
                </select>
                {editingId && <p className="text-[10px] text-orange-500 font-bold mt-2 uppercase">Period type cannot be changed when editing.</p>}
              </div>

              <div>
                <label className="text-xs font-bold text-[var(--admin-text-muted)] uppercase block mb-2">Spin Limit Count</label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    value={formData.limit_count}
                    onChange={(e) =>
                      setFormData({ ...formData, limit_count: e.target.value === "" ? "" as any : parseInt(e.target.value) })
                    }
                    className="w-full bg-[var(--admin-bg)] border-[var(--admin-border)] rounded-2xl px-4 py-3 text-lg font-bold focus:ring-2 focus:ring-[var(--admin-secondary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-[var(--admin-text-muted)] uppercase block mb-2">Starts At</label>
                  <input
                    type="datetime-local"
                    value={formData.starts_at}
                    onChange={(e) => setFormData({ ...formData, starts_at: e.target.value })}
                    className="w-full bg-[var(--admin-bg)] border-[var(--admin-border)] rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-[var(--admin-secondary)]"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[var(--admin-text-muted)] uppercase block mb-2">Ends At</label>
                  <input
                    type="datetime-local"
                    value={formData.ends_at}
                    onChange={(e) => setFormData({ ...formData, ends_at: e.target.value })}
                    className="w-full bg-[var(--admin-bg)] border-[var(--admin-border)] rounded-2xl px-4 py-3 text-sm font-bold focus:ring-2 focus:ring-[var(--admin-secondary)]"
                  />
                </div>
              </div>

              <div className="pt-4 flex flex-col gap-3">
                <button
                  onClick={() => (editingId ? handleUpdatePolicy(editingId) : handleAddPolicy())}
                  disabled={saving}
                  className={`w-full py-4 rounded-3xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-xl hover:scale-[1.02] ${
                    editingId 
                      ? 'bg-blue-600 shadow-blue-600/20 text-white hover:bg-blue-700' 
                      : 'bg-[var(--admin-secondary)] shadow-[var(--admin-secondary)]/20 text-white hover:opacity-90'
                  }`}
                >
                  {saving ? (
                    <RefreshCcw className="h-5 w-5 animate-spin" />
                  ) : editingId ? (
                    <><Save size={20} /> Update Policy</>
                  ) : (
                    <><Plus size={20} /> Create Policy</>
                  )}
                </button>

                {editingId && (
                  <button
                    onClick={() => {
                      setEditingId(null);
                      setFormData({ period_type: "daily", limit_count: 1, starts_at: "", ends_at: "" });
                    }}
                    className="w-full bg-white border border-[var(--admin-border)] text-gray-600 py-3 rounded-2xl font-bold hover:bg-gray-50 transition-all text-sm"
                  >
                    Cancel Editing
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-100 rounded-3xl p-6 shadow-sm">
            <div className="flex gap-4">
              <div className="w-10 h-10 bg-white rounded-2xl shadow-sm border border-blue-200 flex items-center justify-center text-blue-600 flex-shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <p className="font-bold text-blue-900 mb-2">How Limits Work</p>
                <ul className="text-xs text-blue-800 space-y-2 leading-relaxed">
                  <li className="flex gap-2"><span>•</span> <span>Daily limits reset automatically at midnight UTC.</span></li>
                  <li className="flex gap-2"><span>•</span> <span>Multiple overlapping limits (e.g. daily and weekly) are both enforced—whichever is more restrictive will apply.</span></li>
                  <li className="flex gap-2"><span>•</span> <span><strong>Note</strong>: Changing a limit takes effect immediately for all future spins.</span></li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
