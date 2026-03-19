"use client";

import React, { useState, useEffect } from "react";
import { RefreshCcw, Gift, AlertTriangle, Trash2, Search, Calendar } from "lucide-react";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import SpinWheelNav from "@/components/spin-wheel/spin-wheel-nav";

interface UserSpinAllocation {
  id: string;
  campaign_id: string;
  user_id: string;
  period_type: string;
  allocated_spins: number;
  used_spins: number;
  expires_at: string | null;
  bonus_reason: string | null;
  created_by: string;
  created_at: string;
  user_email?: string;
}

export default function SpinWheelAllocationsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [allocations, setAllocations] = useState<UserSpinAllocation[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [selectedCampaign, setSelectedCampaign] = useState<string>("");
  const [userEmail, setUserEmail] = useState<string>("");
  const [userSearching, setUserSearching] = useState(false);
  const [userFound, setUserFound] = useState<any>(null);

  const [formData, setFormData] = useState({
    allocated_spins: 5,
    period_type: "daily" as const,
    expires_at: "",
    bonus_reason: "",
  });

  const supabase = createBrowserClient();

  useEffect(() => {
    fetchCampaigns();
  }, []);

  useEffect(() => {
    if (selectedCampaign) {
      fetchAllocations(selectedCampaign);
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

  const fetchAllocations = async (campaignId: string) => {
    try {
      setLoading(true);
      const response = await fetch(
        `/api/spin-wheel/allocations?campaign_id=${campaignId}&limit=50`
      );
      const data = await response.json();

      if (data.error) throw new Error(data.error);
      setAllocations(data.allocations || []);
    } catch (error: any) {
      toast.error("Failed to load allocations", { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const searchUser = async () => {
    if (!userEmail.trim()) {
      toast.error("Please enter an email");
      return;
    }

    try {
      setUserSearching(true);
      const response = await fetch(
        `/api/admin/users?email=${encodeURIComponent(userEmail)}`
      );
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "User not found");
      }

      setUserFound(data.user);
      toast.success("User found!");
    } catch (error: any) {
      toast.error("User not found", { description: error.message });
      setUserFound(null);
    } finally {
      setUserSearching(false);
    }
  };

  const handleGrantBonus = async () => {
    if (!selectedCampaign || !userFound || !formData.allocated_spins) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      setSaving(true);
      const response = await fetch("/api/spin-wheel/allocations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaign_id: selectedCampaign,
          user_id: userFound.id,
          period_type: formData.period_type,
          allocated_spins: formData.allocated_spins,
          expires_at: formData.expires_at || null,
          bonus_reason: formData.bonus_reason || null,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to grant bonus");
      }

      toast.success("Bonus spins granted successfully!");
      fetchAllocations(selectedCampaign);
      resetForm();
    } catch (error: any) {
      toast.error("Failed to grant bonus", { description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to revoke this bonus?")) return;

    try {
      setSaving(true);
      const response = await fetch(`/api/spin-wheel/allocations/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to delete allocation");
      }

      toast.success("Bonus revoked successfully");
      fetchAllocations(selectedCampaign);
    } catch (error: any) {
      toast.error("Failed to revoke bonus", { description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setUserEmail("");
    setUserFound(null);
    setFormData({
      allocated_spins: 5,
      period_type: "daily",
      expires_at: "",
      bonus_reason: "",
    });
  };

  const periodLabels = {
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly",
    yearly: "Yearly",
  };

  if (!selectedCampaign) {
    return (
      <div className="p-6 bg-red-50 rounded-lg border border-red-200">
        <p className="text-red-700">No campaigns available. Create a campaign first.</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 max-w-5xl mx-auto">
      <SpinWheelNav />

      <div>
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <Gift className="text-blue-600" />
          Bonus Spins Management
        </h1>
        <p className="text-gray-600 mt-1">
          Grant bonus spins to users by period and campaign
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
        <h2 className="text-xl font-semibold mb-6">Grant Bonus Spins</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              User Email
            </label>
            <div className="flex gap-2">
              <input
                type="email"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                placeholder="user@example.com"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={searchUser}
                disabled={userSearching}
                className="px-6 bg-gray-200 hover:bg-gray-300 rounded-lg transition flex items-center gap-2"
              >
                {userSearching ? (
                  <RefreshCcw className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Search
              </button>
            </div>
            {userFound && (
              <p className="text-sm text-green-600 mt-2">✓ User found: {userFound.email}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Period
              </label>
              <select
                value={formData.period_type}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    period_type: e.target.value as any,
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bonus Spins
              </label>
              <input
                type="number"
                min="1"
                value={formData.allocated_spins}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    allocated_spins: parseInt(e.target.value) || 1,
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Bonus Reason (Optional)
            </label>
            <input
              type="text"
              value={formData.bonus_reason}
              onChange={(e) =>
                setFormData({ ...formData, bonus_reason: e.target.value })
              }
              placeholder="e.g., VIP reward, customer appreciation"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Expiry Date (Optional)
            </label>
            <input
              type="date"
              value={formData.expires_at}
              onChange={(e) =>
                setFormData({ ...formData, expires_at: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            onClick={handleGrantBonus}
            disabled={saving || !userFound}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400"
          >
            {saving ? (
              <span className="flex items-center justify-center gap-2">
                <RefreshCcw className="h-4 w-4 animate-spin" />
                Granting...
              </span>
            ) : (
              "Grant Bonus Spins"
            )}
          </button>

          <button
            onClick={resetForm}
            className="w-full bg-gray-200 text-gray-900 py-2 rounded-lg hover:bg-gray-300 transition"
          >
            Clear
          </button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Active Allocations</h2>
          <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm">
            {allocations.length} allocations
          </span>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <RefreshCcw className="animate-spin h-6 w-6 text-gray-400" />
          </div>
        ) : allocations.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No allocations yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-700">User</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-700">Period</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-700">Spins</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-700">Reason</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-700">Expires</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-700">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {allocations.map((alloc) => (
                  <tr key={alloc.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-900">{alloc.user_email || "Unknown"}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {periodLabels[alloc.period_type as keyof typeof periodLabels] || alloc.period_type}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-gray-900">
                      {alloc.allocated_spins}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {alloc.bonus_reason || "-"}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {alloc.expires_at
                        ? new Date(alloc.expires_at).toLocaleDateString()
                        : "-"}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleDelete(alloc.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition inline-flex"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex gap-3">
          <AlertTriangle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-blue-900">How Allocations Work</p>
            <ul className="text-sm text-blue-800 mt-2 space-y-1">
              <li>• Allocations are added on top of the base campaign limit</li>
              <li>• Each user can have multiple allocations per period</li>
              <li>• Allocations reset at the end of their period</li>
              <li>• Expired allocations are automatically ignored</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
