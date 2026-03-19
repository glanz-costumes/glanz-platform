"use client";

import React, { useState, useEffect } from "react";
import { RefreshCcw, Calendar, AlertTriangle, Trash2, Edit2 } from "lucide-react";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import SpinWheelNav from "@/components/spin-wheel/spin-wheel-nav";

interface SpinLimitPolicy {
  id: string;
  campaign_id: string;
  period_type: "daily" | "weekly" | "monthly" | "yearly";
  limit_count: number;
  is_active: boolean;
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
    period_type: "daily" as const,
    limit_count: 1,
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
    if (!selectedCampaign || !formData.period_type || formData.limit_count < 1) {
      toast.error("Please fill in all fields");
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
          limit_count: formData.limit_count,
          is_active: true,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create policy");
      }

      toast.success("Policy created successfully");
      fetchPolicies(selectedCampaign);
      setFormData({ period_type: "daily", limit_count: 1 });
    } catch (error: any) {
      toast.error("Failed to create policy", { description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleUpdatePolicy = async (id: string) => {
    try {
      setSaving(true);
      const response = await fetch(`/api/spin-wheel/limits/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          limit_count: formData.limit_count,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to update policy");
      }

      toast.success("Policy updated successfully");
      fetchPolicies(selectedCampaign);
      setEditingId(null);
      setFormData({ period_type: "daily", limit_count: 1 });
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

  if (!selectedCampaign) {
    return (
      <div className="p-6 bg-red-50 rounded-lg border border-red-200">
        <p className="text-red-700">No campaigns available. Create a campaign first.</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 max-w-4xl mx-auto">
      <SpinWheelNav />
      
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <Calendar className="text-blue-600" />
          Spin Limit Management
        </h1>
        <p className="text-gray-600 mt-1">
          Configure daily, weekly, and monthly limits for spin wheel campaigns
        </p>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Select Campaign
        </label>
        <select
          value={selectedCampaign}
          onChange={(e) => setSelectedCampaign(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} {c.is_active ? "(Active)" : "(Inactive)"}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Active Policies</h2>
          <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
            {activePolicies.length} policies
          </span>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <RefreshCcw className="animate-spin h-6 w-6 text-gray-400" />
          </div>
        ) : activePolicies.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No policies configured yet</p>
        ) : (
          <div className="space-y-3">
            {activePolicies.map((policy) => (
              <div
                key={policy.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
              >
                <div>
                  <p className="font-medium text-gray-900">
                    {periodLabels[policy.period_type]}
                  </p>
                  <p className="text-sm text-gray-600">
                    Users can spin {policy.limit_count} time(s) per {policy.period_type}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingId(policy.id);
                      setFormData({
                        period_type: policy.period_type,
                        limit_count: policy.limit_count,
                      });
                    }}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => handleDeletePolicy(policy.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <h2 className="text-xl font-semibold mb-6">
          {editingId ? "Edit Policy" : "Add New Policy"}
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Period Type
            </label>
            <select
              value={formData.period_type}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  period_type: e.target.value as any,
                })
              }
              disabled={!!editingId}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
              <option value="yearly">Yearly</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Spin Limit Count
            </label>
            <input
              type="number"
              min="1"
              value={formData.limit_count}
              onChange={(e) =>
                setFormData({ ...formData, limit_count: parseInt(e.target.value) || 1 })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            onClick={() => (editingId ? handleUpdatePolicy(editingId) : handleAddPolicy())}
            disabled={saving}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400"
          >
            {saving ? (
              <span className="flex items-center justify-center gap-2">
                <RefreshCcw className="h-4 w-4 animate-spin" />
                Saving...
              </span>
            ) : editingId ? (
              "Update Policy"
            ) : (
              "Add Policy"
            )}
          </button>

          {editingId && (
            <button
              onClick={() => {
                setEditingId(null);
                setFormData({ period_type: "daily", limit_count: 1 });
              }}
              className="w-full bg-gray-200 text-gray-900 py-2 rounded-lg hover:bg-gray-300 transition"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex gap-3">
          <AlertTriangle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-blue-900">How Limits Work</p>
            <ul className="text-sm text-blue-800 mt-2 space-y-1">
              <li>� Daily limits reset at midnight UTC</li>
              <li>� Users also benefit from any bonus allocations granted</li>
              <li>� Effective limit = Base Limit + Bonus Allocations</li>
              <li>� Limits are enforced server-side</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
