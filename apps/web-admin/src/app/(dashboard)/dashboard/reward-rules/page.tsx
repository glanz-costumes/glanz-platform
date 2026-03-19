/**
 * Reward Rules Management Page
 * Admin can create, view, edit, and delete reward earning rules
 */

"use client";

import * as React from "react";
import { toast } from "sonner";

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

type RuleFormState = {
  name: string;
  description: string;
  action_type: string;
  calculation_type: "percentage" | "flat";
  value: string;
  max_cap_per_order: string;
  max_cap_per_user: string;
  max_cap_per_day: string;
  expiry_days: string;
  min_order_value: string;
  applicable_to_all_vendors: boolean;
  vendor_ids_text: string;
  active: boolean;
  priority: string;
};

const DEFAULT_FORM: RuleFormState = {
  name: "",
  description: "",
  action_type: "ORDER_COMPLETED",
  calculation_type: "percentage",
  value: "",
  max_cap_per_order: "",
  max_cap_per_user: "",
  max_cap_per_day: "",
  expiry_days: "",
  min_order_value: "",
  applicable_to_all_vendors: true,
  vendor_ids_text: "",
  active: true,
  priority: "0",
};

function toFormState(rule: RewardRule): RuleFormState {
  return {
    name: rule.name || "",
    description: rule.description || "",
    action_type: rule.action_type,
    calculation_type: rule.calculation_type,
    value: String(rule.value ?? ""),
    max_cap_per_order: rule.max_cap_per_order === null ? "" : String(rule.max_cap_per_order),
    max_cap_per_user: rule.max_cap_per_user === null ? "" : String(rule.max_cap_per_user),
    max_cap_per_day: rule.max_cap_per_day === null ? "" : String(rule.max_cap_per_day),
    expiry_days: rule.expiry_days === null ? "" : String(rule.expiry_days),
    min_order_value: rule.min_order_value === null ? "" : String(rule.min_order_value),
    applicable_to_all_vendors: rule.applicable_to_all_vendors,
    vendor_ids_text: (rule.vendor_ids || []).join(","),
    active: rule.active,
    priority: String(rule.priority ?? 0),
  };
}

function parseOptionalNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export default function RewardRulesPage() {
  const [rules, setRules] = React.useState<RewardRule[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [showCreateModal, setShowCreateModal] = React.useState(false);
  const [editingRule, setEditingRule] = React.useState<RewardRule | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [form, setForm] = React.useState<RuleFormState>(DEFAULT_FORM);

  React.useEffect(() => {
    fetchRules();
  }, []);

  React.useEffect(() => {
    if (editingRule) {
      setForm(toFormState(editingRule));
      return;
    }

    if (showCreateModal) {
      setForm(DEFAULT_FORM);
    }
  }, [editingRule, showCreateModal]);

  const fetchRules = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/reward-rules");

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

  const getActionTypeDisplay = (type: string) => {
    const types: Record<string, string> = {
      ORDER_COMPLETED: "Order Completed",
      FIRST_ORDER: "First Order Bonus",
      PROMOTIONAL: "Promotional",
      REFERRAL: "Referral",
    };
    return types[type] || type;
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setEditingRule(null);
    setForm(DEFAULT_FORM);
  };

  const handleFormSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const name = form.name.trim();
    const actionType = form.action_type;
    const calculationType = form.calculation_type;
    const valueNumber = Number(form.value);

    if (!name) {
      toast.error("Rule name is required");
      return;
    }

    if (!Number.isFinite(valueNumber) || valueNumber <= 0) {
      toast.error("Rule value must be a number greater than 0");
      return;
    }

    if (calculationType === "percentage" && valueNumber > 100) {
      toast.error("Percentage value cannot exceed 100");
      return;
    }

    const vendorIds = form.vendor_ids_text
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const payload = {
      name,
      description: form.description.trim() || null,
      action_type: actionType,
      calculation_type: calculationType,
      value: valueNumber,
      max_cap_per_order: parseOptionalNumber(form.max_cap_per_order),
      max_cap_per_user: parseOptionalNumber(form.max_cap_per_user),
      max_cap_per_day: parseOptionalNumber(form.max_cap_per_day),
      expiry_days: parseOptionalNumber(form.expiry_days),
      min_order_value: parseOptionalNumber(form.min_order_value),
      applicable_to_all_vendors: form.applicable_to_all_vendors,
      vendor_ids: form.applicable_to_all_vendors ? null : vendorIds,
      active: form.active,
      priority: Number(form.priority) || 0,
    };

    if (!form.applicable_to_all_vendors && vendorIds.length === 0) {
      toast.error("Add at least one vendor ID or enable all vendors");
      return;
    }

    try {
      setSubmitting(true);
      const isEdit = Boolean(editingRule?.id);
      const response = await fetch(
        isEdit ? `/api/reward-rules/${editingRule!.id}` : "/api/reward-rules",
        {
          method: isEdit ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error || "Failed to save reward rule");
      }

      toast.success(isEdit ? "Reward rule updated" : "Reward rule created");
      closeModal();
      fetchRules();
    } catch (err: any) {
      toast.error("Failed to save reward rule", { description: err.message });
    } finally {
      setSubmitting(false);
    }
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
                          const response = await fetch(`/api/reward-rules/${rule.id}`, {
                            method: "DELETE",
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

      {/* Create/Edit Modal */}
      {(showCreateModal || editingRule) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={closeModal} />
          <div
            className="relative w-full max-w-2xl mx-4 p-6 rounded-xl max-h-[90vh] overflow-y-auto"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-lg)" }}
          >
            <h3 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
              {editingRule ? "Edit Reward Rule" : "Create Reward Rule"}
            </h3>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Rule Name</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", background: "var(--admin-bg-card)" }}
                    required
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Description</label>
                  <textarea
                    value={form.description}
                    onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                    rows={2}
                    className="w-full rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", background: "var(--admin-bg-card)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Action Type</label>
                  <select
                    value={form.action_type}
                    onChange={(e) => setForm((prev) => ({ ...prev, action_type: e.target.value }))}
                    className="w-full rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", background: "var(--admin-bg-card)" }}
                  >
                    <option value="ORDER_COMPLETED">Order Completed</option>
                    <option value="FIRST_ORDER">First Order</option>
                    <option value="PROMOTIONAL">Promotional</option>
                    <option value="REFERRAL">Referral</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Calculation Type</label>
                  <select
                    value={form.calculation_type}
                    onChange={(e) => setForm((prev) => ({ ...prev, calculation_type: e.target.value as "percentage" | "flat" }))}
                    className="w-full rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", background: "var(--admin-bg-card)" }}
                  >
                    <option value="percentage">Percentage</option>
                    <option value="flat">Flat</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Value</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.value}
                    onChange={(e) => setForm((prev) => ({ ...prev, value: e.target.value }))}
                    className="w-full rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", background: "var(--admin-bg-card)" }}
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Priority</label>
                  <input
                    type="number"
                    step="1"
                    value={form.priority}
                    onChange={(e) => setForm((prev) => ({ ...prev, priority: e.target.value }))}
                    className="w-full rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", background: "var(--admin-bg-card)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Max Cap / Order</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.max_cap_per_order}
                    onChange={(e) => setForm((prev) => ({ ...prev, max_cap_per_order: e.target.value }))}
                    className="w-full rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", background: "var(--admin-bg-card)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Max Cap / User</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.max_cap_per_user}
                    onChange={(e) => setForm((prev) => ({ ...prev, max_cap_per_user: e.target.value }))}
                    className="w-full rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", background: "var(--admin-bg-card)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Max Cap / Day</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.max_cap_per_day}
                    onChange={(e) => setForm((prev) => ({ ...prev, max_cap_per_day: e.target.value }))}
                    className="w-full rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", background: "var(--admin-bg-card)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Expiry Days</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.expiry_days}
                    onChange={(e) => setForm((prev) => ({ ...prev, expiry_days: e.target.value }))}
                    className="w-full rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", background: "var(--admin-bg-card)" }}
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Min Order Value</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.min_order_value}
                    onChange={(e) => setForm((prev) => ({ ...prev, min_order_value: e.target.value }))}
                    className="w-full rounded-lg border px-3 py-2"
                    style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", background: "var(--admin-bg-card)" }}
                  />
                </div>

                <div className="md:col-span-2 rounded-lg border p-3" style={{ borderColor: "var(--admin-border)" }}>
                  <label className="flex items-center gap-2 text-sm" style={{ color: "var(--admin-text)" }}>
                    <input
                      type="checkbox"
                      checked={form.applicable_to_all_vendors}
                      onChange={(e) => setForm((prev) => ({ ...prev, applicable_to_all_vendors: e.target.checked }))}
                    />
                    Applicable to all vendors
                  </label>

                  {!form.applicable_to_all_vendors && (
                    <div className="mt-3">
                      <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>Vendor IDs (comma-separated UUIDs)</label>
                      <textarea
                        value={form.vendor_ids_text}
                        onChange={(e) => setForm((prev) => ({ ...prev, vendor_ids_text: e.target.value }))}
                        rows={2}
                        className="w-full rounded-lg border px-3 py-2"
                        style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)", background: "var(--admin-bg-card)" }}
                      />
                    </div>
                  )}
                </div>

                <div className="md:col-span-2 flex items-center gap-6">
                  <label className="flex items-center gap-2 text-sm" style={{ color: "var(--admin-text)" }}>
                    <input
                      type="checkbox"
                      checked={form.active}
                      onChange={(e) => setForm((prev) => ({ ...prev, active: e.target.checked }))}
                    />
                    Active
                  </label>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-lg font-medium"
                  style={{ border: "1px solid var(--admin-border)", color: "var(--admin-text)" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg font-medium text-white disabled:opacity-60"
                  style={{ background: "var(--admin-secondary)" }}
                >
                  {submitting ? "Saving..." : editingRule ? "Update Rule" : "Create Rule"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
