/**
 * Reward Rules Management Page
 * Admin can create, view, edit, and delete reward earning rules
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";

interface RewardRule {
  id: string;
  name: string;
  description: string | null;
  action_type: string;
  calculation_type: "percentage" | "flat";
  value: number;
  max_cap_per_order: number | null;
  max_cap_per_user: number | null;
  max_cap_per_day: number | null;
  expiry_days: number | null;
  min_order_value: number | null;
  applicable_to_all_vendors: boolean;
  vendor_ids: string[] | null;
  active: boolean;
  priority: number;
  created_at: string;
  created_by_user?: {
    id: string;
    full_name: string;
    email: string;
  } | null;
}

export default function RewardRulesPage() {
  const [rules, setRules] = React.useState<RewardRule[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [showCreateModal, setShowCreateModal] = React.useState(false);
  const [editingRule, setEditingRule] = React.useState<RewardRule | null>(null);

  React.useEffect(() => {
    fetchRules();
  }, []);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    const { data: { session } } = await supabase.auth.getSession();
    if (userError || !user) return null;
    return session?.access_token;
  };

  const fetchRules = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch("/api/reward-rules", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch reward rules");
      }

      const data = await response.json();
      setRules(data.reward_rules || []);
    } catch (err: any) {
      toast.error("Failed to load reward rules", { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const getActionTypeDisplay = (type: string) => {
    const types: Record<string, string> = {
      ORDER_COMPLETED: "Order Completed",
      FIRST_ORDER: "First Order Bonus",
      PROMOTIONAL: "Promotional",
      REFERRAL: "Referral",
    };
    return types[type] || type;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div
            className="w-8 h-8 border-4 rounded-full animate-spin mx-auto"
            style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }}
          />
          <p className="mt-2 text-sm" style={{ color: "var(--admin-text-muted)" }}>
            Loading reward rules...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
            Reward Rules
          </h1>
          <p style={{ color: "var(--admin-text-muted)" }}>
            Manage how customers earn reward points
          </p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2 rounded-lg font-medium text-sm text-white"
          style={{ background: "var(--admin-secondary)" }}
        >
          + Create Rule
        </button>
      </div>

      {/* Rules List */}
      <div className="rounded-xl overflow-hidden" style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}>
        <table className="w-full">
          <thead style={{ background: "var(--admin-bg)" }}>
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                Rule Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                Action Type
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                Calculation
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                Value
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                Status
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                Priority
              </th>
              <th className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
            {rules.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-8 text-center text-sm" style={{ color: "var(--admin-text-muted)" }}>
                  No reward rules found. Create your first rule to start earning points.
                </td>
              </tr>
            ) : (
              rules.map((rule) => (
                <tr key={rule.id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium" style={{ color: "var(--admin-text)" }}>
                      {rule.name}
                    </div>
                    {rule.description && (
                      <div className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                        {rule.description}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: "var(--admin-text)" }}>
                    {getActionTypeDisplay(rule.action_type)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: "var(--admin-text)" }}>
                    {rule.calculation_type === "percentage" ? "Percentage" : "Flat"}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: "var(--admin-text)" }}>
                    {rule.calculation_type === "percentage" 
                      ? `${rule.value}%` 
                      : `${rule.value} points`}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        rule.active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {rule.active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm" style={{ color: "var(--admin-text)" }}>
                    {rule.priority}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <button
                      onClick={() => setEditingRule(rule)}
                      className="mr-3"
                      style={{ color: "var(--admin-secondary)" }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm("Are you sure you want to delete this rule?")) return;
                        try {
                          const token = await getAuthToken();
                          const response = await fetch(`/api/reward-rules/${rule.id}`, {
                            method: "DELETE",
                            headers: { Authorization: `Bearer ${token}` },
                          });
                          if (!response.ok) throw new Error("Failed to delete");
                          toast.success("Rule deleted");
                          fetchRules();
                        } catch (err: any) {
                          toast.error("Failed to delete rule", { description: err.message });
                        }
                      }}
                      style={{ color: "var(--admin-error)" }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create/Edit Modal - Simplified for now, can be expanded */}
      {(showCreateModal || editingRule) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => {
            setShowCreateModal(false);
            setEditingRule(null);
          }} />
          <div
            className="relative w-full max-w-2xl mx-4 p-6 rounded-xl max-h-[90vh] overflow-y-auto"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-lg)" }}
          >
            <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              {editingRule ? "Edit Reward Rule" : "Create Reward Rule"}
            </h3>
            <p className="text-sm mb-4" style={{ color: "var(--admin-text-muted)" }}>
              This is a placeholder. Full form implementation coming next.
            </p>
            <button
              onClick={() => {
                setShowCreateModal(false);
                setEditingRule(null);
              }}
              className="px-4 py-2 rounded-lg font-medium"
              style={{ background: "var(--admin-secondary)", color: "white" }}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
