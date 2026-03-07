/**
 * Settings Page - Platform Configuration
 * 
 * Features:
 * - Commission & Tax Configuration
 * - Subscription Plan Management
 * - Email Configuration
 * - General Settings
 */

"use client";

import * as React from "react";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";

interface Setting {
  key: string;
  value: any;
  description?: string;
  updated_at?: string;
}

type TabType = "commission" | "subscription" | "email" | "general";

export default function SettingsPage() {
  const [activeTab, setActiveTab] = React.useState<TabType>("commission");
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [settings, setSettings] = React.useState<Record<string, Setting[]>>({});

  // Commission state
  const [commissionMatrix, setCommissionMatrix] = React.useState<any>(null);
  const [originalCommissionMatrix, setOriginalCommissionMatrix] = React.useState<any>(null);
  
  // Tax state
  const [taxConfig, setTaxConfig] = React.useState<any>(null);
  const [originalTaxConfig, setOriginalTaxConfig] = React.useState<any>(null);
  
  // Subscription plans state
  const [subscriptionPlans, setSubscriptionPlans] = React.useState<Record<string, any>>({});
  const [originalSubscriptionPlans, setOriginalSubscriptionPlans] = React.useState<Record<string, any>>({});
  
  // Email state
  const [emailConfig, setEmailConfig] = React.useState<any>(null);
  
  // General state
  const [generalSettings, setGeneralSettings] = React.useState<any>(null);

  React.useEffect(() => {
    fetchSettings();
  }, []);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    const { data: { session } } = await supabase.auth.getSession();
    if (userError || !user) return null;
    return session?.access_token;
  };

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch("/api/settings", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch settings");
      }

      const data = await response.json();
      setSettings(data.settings || {});

      // Extract specific settings
      const commission = data.settings?.commission?.[0];
      if (commission?.key === "commission_matrix") {
        setCommissionMatrix(commission.value);
        setOriginalCommissionMatrix(JSON.parse(JSON.stringify(commission.value))); // Deep copy
      }

      const tax = data.settings?.tax?.[0];
      if (tax?.key === "tax_configuration") {
        setTaxConfig(tax.value);
        setOriginalTaxConfig(JSON.parse(JSON.stringify(tax.value))); // Deep copy
      }

      // Extract subscription plans
      const plans: Record<string, any> = {};
      data.settings?.subscription?.forEach((plan: Setting) => {
        if (plan.key.startsWith("subscription_")) {
          const planName = plan.key.replace("subscription_", "");
          plans[planName] = plan.value;
        }
      });
      setSubscriptionPlans(plans);
      setOriginalSubscriptionPlans(JSON.parse(JSON.stringify(plans))); // Deep copy

      const email = data.settings?.email?.[0];
      if (email?.key === "email_configuration") {
        setEmailConfig(email.value);
      }

      const general = data.settings?.general?.[0];
      if (general?.key === "general_settings") {
        setGeneralSettings(general.value);
      }
    } catch (err: any) {
      toast.error("Failed to load settings", { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const saveSetting = async (key: string, value: any) => {
    try {
      setSaving(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch(`/api/settings/${key}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ setting_value: value }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to save setting");
      }

      toast.success("Settings saved successfully");
      await fetchSettings(); // Refresh to get updated values
    } catch (err: any) {
      toast.error("Failed to save settings", { description: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleCommissionUpdate = async () => {
    if (!commissionMatrix) {
      toast.error("Commission matrix is not loaded");
      return;
    }

    // Validate commission matrix structure
    const plans = ["free", "base", "growth"];
    const requiredMethods = ["upi", "bank", "cod"];
    
    for (const plan of plans) {
      if (!commissionMatrix[plan]) {
        toast.error(`Missing commission rates for ${plan} plan`);
        return;
      }
      for (const method of requiredMethods) {
        if (commissionMatrix[plan][method] === undefined || commissionMatrix[plan][method] === null) {
          toast.error(`Missing commission rate for ${plan} plan, ${method} payment method`);
          return;
        }
        if (commissionMatrix[plan][method] < 0 || commissionMatrix[plan][method] > 100) {
          toast.error(`Invalid commission rate for ${plan} plan, ${method} payment method (must be 0-100%)`);
          return;
        }
      }
    }

    await saveSetting("commission_matrix", commissionMatrix);
  };

  const handleTaxUpdate = async () => {
    if (!taxConfig) {
      toast.error("Tax configuration is not loaded");
      return;
    }

    // Validate tax configuration
    if (taxConfig.gst_enabled) {
      if (!taxConfig.default_gst_rate || taxConfig.default_gst_rate < 0 || taxConfig.default_gst_rate > 100) {
        toast.error("Invalid default GST rate (must be 0-100%)");
        return;
      }
    }

    await saveSetting("tax_configuration", taxConfig);
  };

  const handleSubscriptionPlanUpdate = async (planKey: string) => {
    const plan = subscriptionPlans[planKey];
    if (!plan) {
      toast.error(`Plan ${planKey} not found`);
      return;
    }

    // Validate plan configuration
    if (plan.price_monthly < 0 || plan.price_yearly < 0) {
      toast.error("Prices cannot be negative");
      return;
    }

    if (plan.features?.max_products !== undefined && plan.features.max_products < -1) {
      toast.error("Max products must be -1 (unlimited) or a positive number");
      return;
    }

    if (plan.features?.max_staff_members !== undefined && plan.features.max_staff_members < -1) {
      toast.error("Max staff members must be -1 (unlimited) or a positive number");
      return;
    }

    await saveSetting(`subscription_${planKey}`, plan);
  };

  const handleBulkSavePlans = async () => {
    const changedPlans = Object.keys(subscriptionPlans).filter((key) => {
      return JSON.stringify(subscriptionPlans[key]) !== JSON.stringify(originalSubscriptionPlans[key]);
    });

    if (changedPlans.length === 0) {
      toast.info("No changes to save");
      return;
    }

    try {
      setSaving(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      // Save all changed plans in parallel
      const savePromises = changedPlans.map((planKey) => {
        const plan = subscriptionPlans[planKey];
        return fetch(`/api/settings/subscription_${planKey}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ setting_value: plan }),
        });
      });

      const results = await Promise.all(savePromises);
      const failed = results.filter((r) => !r.ok);

      if (failed.length > 0) {
        throw new Error(`${failed.length} plan(s) failed to save`);
      }

      toast.success(`Successfully saved ${changedPlans.length} plan(s)`);
      await fetchSettings(); // Refresh
    } catch (err: any) {
      toast.error("Failed to save plans", { description: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleEmailUpdate = async () => {
    if (!emailConfig) return;
    await saveSetting("email_configuration", emailConfig);
  };

  const handleGeneralUpdate = async () => {
    if (!generalSettings) return;
    await saveSetting("general_settings", generalSettings);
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
            Loading settings...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
          Platform Settings
        </h1>
        <p style={{ color: "var(--admin-text-muted)" }}>
          Manage platform configuration, commission rates, taxes, subscription plans, and email settings
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6 border-b" style={{ borderColor: "var(--admin-border)" }}>
        <div className="flex space-x-1">
          {[
            { id: "commission" as TabType, label: "Commission & Tax", enabled: true },
            { id: "subscription" as TabType, label: "Subscription Plans", enabled: true },
            { id: "email" as TabType, label: "Email Configuration", enabled: false },
            { id: "general" as TabType, label: "General Settings", enabled: true },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => tab.enabled && setActiveTab(tab.id)}
              disabled={!tab.enabled}
              className="px-4 py-2 text-sm font-medium border-b-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        style={{ 
                borderColor: activeTab === tab.id ? "var(--admin-secondary)" : "transparent",
                color: activeTab === tab.id ? "var(--admin-secondary)" : "var(--admin-text-muted)",
              }}
            >
              {tab.label}
              {!tab.enabled && <span className="ml-2 text-xs opacity-75">(Coming Soon)</span>}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="rounded-xl border p-6" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", boxShadow: "var(--admin-shadow)" }}>
        {activeTab === "commission" && (
          <CommissionTaxTab
            commissionMatrix={commissionMatrix}
            taxConfig={taxConfig}
            originalCommissionMatrix={originalCommissionMatrix}
            originalTaxConfig={originalTaxConfig}
            onCommissionChange={setCommissionMatrix}
            onTaxChange={setTaxConfig}
            onSaveCommission={handleCommissionUpdate}
            onSaveTax={handleTaxUpdate}
            onResetCommission={() => {
              if (originalCommissionMatrix) {
                setCommissionMatrix(JSON.parse(JSON.stringify(originalCommissionMatrix)));
                toast.info("Commission rates reset to saved values");
              }
            }}
            onResetTax={() => {
              if (originalTaxConfig) {
                setTaxConfig(JSON.parse(JSON.stringify(originalTaxConfig)));
                toast.info("Tax configuration reset to saved values");
              }
            }}
            saving={saving}
          />
        )}

        {activeTab === "subscription" && (
          <SubscriptionPlansTab
            plans={subscriptionPlans}
            originalPlans={originalSubscriptionPlans}
            onPlanChange={(key, value) => setSubscriptionPlans({ ...subscriptionPlans, [key]: value })}
            onSave={handleSubscriptionPlanUpdate}
            onBulkSave={handleBulkSavePlans}
            onReset={(key) => {
              if (originalSubscriptionPlans[key]) {
                setSubscriptionPlans({
                  ...subscriptionPlans,
                  [key]: JSON.parse(JSON.stringify(originalSubscriptionPlans[key])),
                });
                toast.info(`${key} plan reset to saved values`);
              }
            }}
            saving={saving}
          />
        )}

        {activeTab === "email" && (
          <div className="text-center py-12">
            <p className="text-lg font-medium mb-2" style={{ color: "var(--admin-text)" }}>
              Email Configuration
            </p>
            <p style={{ color: "var(--admin-text-muted)" }}>
              This feature is coming soon. Email configuration will be available in a future update.
            </p>
          </div>
        )}

        {activeTab === "general" && (
          <GeneralSettingsTab
            settings={generalSettings}
            onChange={setGeneralSettings}
            onSave={handleGeneralUpdate}
            saving={saving}
          />
        )}
      </div>
    </div>
  );
}

// Commission & Tax Tab Component
function CommissionTaxTab({
  commissionMatrix,
  taxConfig,
  originalCommissionMatrix,
  originalTaxConfig,
  onCommissionChange,
  onTaxChange,
  onSaveCommission,
  onSaveTax,
  onResetCommission,
  onResetTax,
  saving,
}: {
  commissionMatrix: any;
  taxConfig: any;
  originalCommissionMatrix: any;
  originalTaxConfig: any;
  onCommissionChange: (value: any) => void;
  onTaxChange: (value: any) => void;
  onSaveCommission: () => void;
  onSaveTax: () => void;
  onResetCommission: () => void;
  onResetTax: () => void;
  saving: boolean;
}) {
  const plans = [
    { key: "free", label: "Free Plan", color: "var(--admin-info)" },
    { key: "base", label: "Base Plan", color: "var(--admin-success)" },
    { key: "growth", label: "Growth Plan", color: "var(--admin-secondary)" },
  ];
  // Admin: Razorpay/Online only for new orders; COD not shown in matrix
  const paymentMethods = [
    { key: "upi", label: "Razorpay / Online", aliases: ["upi", "razorpay", "stripe", "paytm", "phonepe", "googlepay"] },
    { key: "bank", label: "Bank Transfer", aliases: ["bank", "bank_transfer", "neft", "rtgs", "imps"] },
  ];

  // Preview calculation state
  const [previewAmount, setPreviewAmount] = React.useState(1000);
  const [previewPlan, setPreviewPlan] = React.useState("free");
  const [previewMethod, setPreviewMethod] = React.useState("upi");

  const updateCommissionRate = (plan: string, method: string, value: number) => {
    if (!commissionMatrix) return;
    const updated = { ...commissionMatrix };
    if (!updated[plan]) updated[plan] = {};
    
    // Validate value
    const validatedValue = Math.max(0, Math.min(100, value));
    updated[plan][method] = validatedValue;
    
    // Also update aliases for consistency
    if (method === "upi") {
      updated[plan]["razorpay"] = validatedValue;
      updated[plan]["stripe"] = validatedValue;
    } else if (method === "cod") {
      updated[plan]["cash_on_delivery"] = validatedValue;
    }
    
    onCommissionChange(updated);
  };

  // Calculate preview commission
  const calculatePreview = () => {
    if (!commissionMatrix || !commissionMatrix[previewPlan]) return null;
    const rate = commissionMatrix[previewPlan][previewMethod] || 0;
    const commission = (previewAmount * rate) / 100;
    const vendorPayable = previewAmount - commission;
    return { rate, commission, vendorPayable };
  };

  const preview = calculatePreview();

  // Check if commission matrix has unsaved changes
  const hasCommissionChanges = originalCommissionMatrix && 
    JSON.stringify(commissionMatrix) !== JSON.stringify(originalCommissionMatrix);
  
  // Check if tax config has unsaved changes
  const hasTaxChanges = originalTaxConfig && 
    JSON.stringify(taxConfig) !== JSON.stringify(originalTaxConfig);

  if (!commissionMatrix || !taxConfig) {
    return (
      <div className="text-center py-8">
        <p style={{ color: "var(--admin-text-muted)" }}>Loading settings...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Commission Matrix */}
      <div>
        <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
          Commission Rates Matrix
        </h2>
        <p className="text-sm mb-4" style={{ color: "var(--admin-text-muted)" }}>
          Configure commission rates (in percentage) by subscription plan and payment method
        </p>

        {/* Commission Preview Calculator */}
        <div className="mb-6 p-4 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
          <h3 className="text-sm font-semibold mb-3" style={{ color: "var(--admin-text)" }}>
            Commission Preview Calculator
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
                Order Amount (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={previewAmount}
                onChange={(e) => setPreviewAmount(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
                Subscription Plan
              </label>
              <select
                value={previewPlan}
                onChange={(e) => setPreviewPlan(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
              >
                {plans.map((plan) => (
                  <option key={plan.key} value={plan.key}>
                    {plan.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
                Payment Method
              </label>
              <select
                value={previewMethod}
                onChange={(e) => setPreviewMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
              >
                {paymentMethods.map((method) => (
                  <option key={method.key} value={method.key}>
                    {method.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {preview && (
            <div className="p-3 rounded-lg" style={{ background: "var(--admin-bg-card)" }}>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>Commission Rate:</span>
                  <p className="font-semibold" style={{ color: "var(--admin-text)" }}>{preview.rate.toFixed(2)}%</p>
                </div>
                <div>
                  <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>Commission Amount:</span>
                  <p className="font-semibold" style={{ color: "var(--admin-error)" }}>
                    ₹{preview.commission.toFixed(2)}
                  </p>
                </div>
                <div>
                  <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>Vendor Receivable:</span>
                  <p className="font-semibold" style={{ color: "var(--admin-success)" }}>
                    ₹{preview.vendorPayable.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr style={{ background: "var(--admin-bg)" }}>
                <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)", borderBottom: "1px solid var(--admin-border)" }}>
                  Plan / Payment Method
                </th>
                {paymentMethods.map((method) => (
                  <th key={method.key} className="px-4 py-3 text-center text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)", borderBottom: "1px solid var(--admin-border)" }}>
                    {method.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {plans.map((plan) => (
                <tr key={plan.key}>
                  <td className="px-4 py-3 font-medium" style={{ color: plan.color, borderBottom: "1px solid var(--admin-border)" }}>
                    {plan.label}
                  </td>
                  {paymentMethods.map((method) => {
                    const rate = commissionMatrix[plan.key]?.[method.key] || 0;
                    return (
                      <td key={method.key} className="px-4 py-3 text-center" style={{ borderBottom: "1px solid var(--admin-border)" }}>
                        <div className="flex items-center justify-center gap-1">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            value={rate}
                            onChange={(e) => updateCommissionRate(plan.key, method.key, parseFloat(e.target.value) || 0)}
                            className="w-20 px-2 py-1 rounded border text-sm text-center focus:outline-none focus:ring-2"
                            style={{ 
                              borderColor: "var(--admin-border)", 
                              background: "var(--admin-bg-card)",
                            }}
                          />
                          <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>%</span>
                        </div>
                        {method.aliases && method.aliases.length > 1 && (
                          <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                            ({method.aliases.slice(1, 3).join(", ")})
                          </p>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 p-3 rounded-lg text-xs" style={{ background: "var(--admin-info-light)", color: "var(--admin-info-dark)" }}>
          <p className="font-medium mb-1">💡 Note:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Razorpay/Online rates apply to all admin-created orders</li>
            <li>Changes take effect for new orders only (existing orders use rates at order time)</li>
            <li>Rates are stored as percentages (e.g., 10.00 = 10%)</li>
          </ul>
        </div>

        <div className="flex items-center justify-between mt-6 pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
          <div className="flex items-center gap-3">
            <button
              onClick={onSaveCommission}
              disabled={saving || !hasCommissionChanges}
              className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:opacity-90"
              style={{ background: hasCommissionChanges ? "var(--admin-secondary)" : "var(--admin-bg-secondary)" }}
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </span>
              ) : (
                "💾 Save Commission Rates"
              )}
            </button>
            {hasCommissionChanges && (
              <button
                onClick={onResetCommission}
                disabled={saving}
                className="px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 transition-all hover:opacity-80"
                style={{ 
                  background: "var(--admin-bg)", 
                  border: "1px solid var(--admin-border)",
                  color: "var(--admin-text)"
                }}
              >
                Reset
              </button>
            )}
          </div>
          {hasCommissionChanges && (
            <p className="text-xs flex items-center gap-1" style={{ color: "var(--admin-warning)" }}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Unsaved changes
            </p>
          )}
        </div>
      </div>

      {/* Tax Configuration */}
      <div className="pt-8 border-t" style={{ borderColor: "var(--admin-border)" }}>
        <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
          Tax Configuration (GST)
        </h2>
        <p className="text-sm mb-6" style={{ color: "var(--admin-text-muted)" }}>
          Configure GST rates and tax calculation rules for the platform
        </p>

        <div className="space-y-6">
          <div className="p-4 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={taxConfig.gst_enabled || false}
                onChange={(e) => onTaxChange({ ...taxConfig, gst_enabled: e.target.checked })}
                className="w-5 h-5 rounded"
                style={{ accentColor: "var(--admin-secondary)" }}
              />
              <div>
                <span className="text-sm font-medium block" style={{ color: "var(--admin-text)" }}>
                  Enable GST Calculation
                </span>
                <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                  Enable or disable GST calculation for all orders
                </span>
              </div>
            </label>
          </div>

          {taxConfig.gst_enabled && (
            <>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Default GST Rate (%)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    value={taxConfig.default_gst_rate || 18}
                    onChange={(e) => onTaxChange({ ...taxConfig, default_gst_rate: parseFloat(e.target.value) || 0 })}
                    className="w-32 px-3 py-2 rounded-lg border text-sm"
                    style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                  />
                  <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                    Standard GST rate applied to products (typically 18% in India)
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Tax Calculation Method
                </label>
                <select
                  value={taxConfig.tax_calculation_method || "inclusive"}
                  onChange={(e) => onTaxChange({ ...taxConfig, tax_calculation_method: e.target.value })}
                  className="w-full md:w-96 px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                >
                  <option value="inclusive">Inclusive (GST included in product price)</option>
                  <option value="exclusive">Exclusive (GST added on top of product price)</option>
                </select>
                <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                  {taxConfig.tax_calculation_method === "inclusive" 
                    ? "Example: Product shows ₹1000 (includes ₹152.54 GST)"
                    : "Example: Product shows ₹1000 + ₹180 GST = ₹1180 total"}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-3" style={{ color: "var(--admin-text)" }}>
                  Available GST Rates
                </label>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {Object.entries(taxConfig.gst_rates || {}).map(([rate, label]) => (
                    <div key={rate} className="p-3 rounded-lg border text-center" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
                      <p className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>{rate}%</p>
                      <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>{label as string}</p>
                    </div>
                  ))}
                </div>
                <p className="text-xs mt-2" style={{ color: "var(--admin-text-muted)" }}>
                  These rates are available for product categorization
                </p>
              </div>

              <div className="p-4 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
                <label className="block text-sm font-medium mb-3" style={{ color: "var(--admin-text)" }}>
                  Vendor Tax Rules
                </label>
                <div className="space-y-3">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={taxConfig.vendor_tax_rules?.apply_gst || false}
                      onChange={(e) => onTaxChange({
                        ...taxConfig,
                        vendor_tax_rules: { ...taxConfig.vendor_tax_rules, apply_gst: e.target.checked }
                      })}
                      className="w-5 h-5 rounded mt-0.5"
                      style={{ accentColor: "var(--admin-secondary)" }}
                    />
                    <div>
                      <span className="text-sm font-medium block" style={{ color: "var(--admin-text)" }}>
                        Apply GST to Vendor Transactions
                      </span>
                      <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        Vendors must collect and remit GST on their sales
                      </span>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={taxConfig.vendor_tax_rules?.gst_on_commission || false}
                      onChange={(e) => onTaxChange({
                        ...taxConfig,
                        vendor_tax_rules: { ...taxConfig.vendor_tax_rules, gst_on_commission: e.target.checked }
                      })}
                      className="w-5 h-5 rounded mt-0.5"
                      style={{ accentColor: "var(--admin-secondary)" }}
                    />
                    <div>
                      <span className="text-sm font-medium block" style={{ color: "var(--admin-text)" }}>
                        Apply GST on Commission
                      </span>
                      <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        Platform commission is subject to GST
                      </span>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={taxConfig.vendor_tax_rules?.gst_on_shipping || false}
                      onChange={(e) => onTaxChange({
                        ...taxConfig,
                        vendor_tax_rules: { ...taxConfig.vendor_tax_rules, gst_on_shipping: e.target.checked }
                      })}
                      className="w-5 h-5 rounded mt-0.5"
                      style={{ accentColor: "var(--admin-secondary)" }}
                    />
                    <div>
                      <span className="text-sm font-medium block" style={{ color: "var(--admin-text)" }}>
                        Apply GST on Shipping Charges
                      </span>
                      <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                        Shipping charges are subject to GST
                      </span>
                    </div>
                  </label>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between mt-6 pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
          <div className="flex items-center gap-3">
            <button
              onClick={onSaveTax}
              disabled={saving || !hasTaxChanges}
              className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:opacity-90"
              style={{ background: hasTaxChanges ? "var(--admin-secondary)" : "var(--admin-bg-secondary)" }}
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </span>
              ) : (
                "💾 Save Tax Configuration"
              )}
            </button>
            {hasTaxChanges && (
              <button
                onClick={onResetTax}
                disabled={saving}
                className="px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 transition-all hover:opacity-80"
                style={{ 
                  background: "var(--admin-bg)", 
                  border: "1px solid var(--admin-border)",
                  color: "var(--admin-text)"
                }}
              >
                Reset
              </button>
            )}
          </div>
          {hasTaxChanges && (
            <p className="text-xs flex items-center gap-1" style={{ color: "var(--admin-warning)" }}>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Unsaved changes
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

// Subscription Plans Tab Component - Optimized with memoization
const SubscriptionPlansTab = React.memo(function SubscriptionPlansTab({
  plans,
  originalPlans,
  onPlanChange,
  onSave,
  onBulkSave,
  onReset,
  saving,
}: {
  plans: Record<string, any>;
  originalPlans: Record<string, any>;
  onPlanChange: (key: string, value: any) => void;
  onSave: (key: string) => void;
  onBulkSave: () => void;
  onReset: (key: string) => void;
  saving: boolean;
}) {
  const planKeys = React.useMemo(() => Object.keys(plans), [plans]);
  
  // Calculate which plans have changes
  const plansWithChanges = React.useMemo(() => {
    return planKeys.filter((key) => {
      return JSON.stringify(plans[key]) !== JSON.stringify(originalPlans[key]);
    });
  }, [planKeys, plans, originalPlans]);

  // Plan configuration with colors and icons
  const planConfig = React.useMemo(() => ({
    free: {
      color: "var(--admin-info)",
      bgColor: "var(--admin-info-light)",
      icon: "🆓",
      description: "Perfect for small vendors getting started",
    },
    base: {
      color: "var(--admin-success)",
      bgColor: "var(--admin-success-light)",
      icon: "📈",
      description: "Ideal for growing businesses",
    },
    growth: {
      color: "var(--admin-secondary)",
      bgColor: "var(--admin-secondary-light)",
      icon: "🚀",
      description: "For established businesses scaling up",
    },
  }), []);

  if (planKeys.length === 0) {
    return (
      <div className="text-center py-12">
        <p style={{ color: "var(--admin-text-muted)" }}>No subscription plans found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Bulk Save */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--admin-text)" }}>
            Subscription Plan Configurations
          </h2>
          <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
            Configure pricing, features, and limits for each subscription plan
          </p>
        </div>
        {plansWithChanges.length > 0 && (
          <button
            onClick={onBulkSave}
            disabled={saving}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-50 transition-all hover:opacity-90"
            style={{ background: "var(--admin-secondary)" }}
          >
            {saving ? "Saving..." : `💾 Save All (${plansWithChanges.length})`}
          </button>
        )}
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {planKeys.map((planKey) => {
          const plan = plans[planKey];
          const config = planConfig[planKey as keyof typeof planConfig] || {
            color: "var(--admin-text)",
            bgColor: "var(--admin-bg)",
            icon: "📦",
            description: "",
          };
          const hasChanges = plansWithChanges.includes(planKey);
          
          return (
            <PlanCard
              key={planKey}
              planKey={planKey}
              plan={plan}
              config={config}
              hasChanges={hasChanges}
              onPlanChange={onPlanChange}
              onSave={onSave}
              onReset={onReset}
              saving={saving}
            />
          );
        })}
      </div>
    </div>
  );
});

// Individual Plan Card Component - Memoized for performance
const PlanCard = React.memo(function PlanCard({
  planKey,
  plan,
  config,
  hasChanges,
  onPlanChange,
  onSave,
  onReset,
  saving,
}: {
  planKey: string;
  plan: any;
  config: { color: string; bgColor: string; icon: string; description: string };
  hasChanges: boolean;
  onPlanChange: (key: string, value: any) => void;
  onSave: (key: string) => void;
  onReset: (key: string) => void;
  saving: boolean;
}) {
  const [isExpanded, setIsExpanded] = React.useState(planKey === "free"); // Expand first plan by default

  // Calculate yearly discount
  const yearlyDiscount = React.useMemo(() => {
    if (!plan.price_monthly || !plan.price_yearly || plan.price_monthly === 0) return 0;
    const monthlyTotal = plan.price_monthly * 12;
    if (monthlyTotal === 0) return 0;
    return Math.round(((monthlyTotal - plan.price_yearly) / monthlyTotal) * 100);
  }, [plan.price_monthly, plan.price_yearly]);

  return (
    <div
      className="rounded-xl border overflow-hidden transition-all"
      style={{
        borderColor: hasChanges ? config.color : "var(--admin-border)",
        borderWidth: hasChanges ? "2px" : "1px",
        background: "var(--admin-bg-card)",
        boxShadow: hasChanges ? `0 0 0 3px ${config.bgColor}` : "var(--admin-shadow)",
      }}
    >
      {/* Plan Header */}
      <div
        className="p-5 cursor-pointer"
        style={{ background: config.bgColor }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{config.icon}</span>
            <div>
              <h3 className="font-bold text-lg capitalize" style={{ color: config.color }}>
                {plan.display_name || planKey}
              </h3>
              <p className="text-xs mt-0.5" style={{ color: "var(--admin-text-muted)" }}>
                {config.description}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasChanges && (
              <span
                className="px-2 py-1 rounded-full text-xs font-medium"
                style={{ background: config.color, color: "white" }}
              >
                Modified
              </span>
            )}
            <svg
              className={`w-5 h-5 transition-transform ${isExpanded ? "rotate-180" : ""}`}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              style={{ color: config.color }}
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>
      </div>

      {/* Plan Content - Collapsible */}
      {isExpanded && (
        <div className="p-5 space-y-5">
          {/* Pricing Section */}
          <div>
            <h4 className="text-sm font-semibold mb-3" style={{ color: "var(--admin-text)" }}>
              💰 Pricing
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--admin-text-muted)" }}>
                  Monthly (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={plan.price_monthly || 0}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    onPlanChange(planKey, { ...plan, price_monthly: value });
                  }}
                  className="w-full px-3 py-2 rounded-lg border text-sm font-medium focus:outline-none focus:ring-2 transition-all"
                  style={{
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--admin-text-muted)" }}>
                  Yearly (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={plan.price_yearly || 0}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0;
                    onPlanChange(planKey, { ...plan, price_yearly: value });
                  }}
                  className="w-full px-3 py-2 rounded-lg border text-sm font-medium focus:outline-none focus:ring-2 transition-all"
                  style={{
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                  }}
                />
                {yearlyDiscount > 0 && (
                  <p className="text-xs mt-1 font-medium" style={{ color: "var(--admin-success)" }}>
                    Save {yearlyDiscount}% with yearly
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Features Section */}
          <div>
            <h4 className="text-sm font-semibold mb-3" style={{ color: "var(--admin-text)" }}>
              ⚙️ Features & Limits
            </h4>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--admin-text-muted)" }}>
                  Max Products
                  <span className="ml-1 text-xs" style={{ color: "var(--admin-text-muted)" }}>
                    (-1 = unlimited)
                  </span>
                </label>
                <input
                  type="number"
                  min="-1"
                  value={plan.features?.max_products ?? 0}
                  onChange={(e) => {
                    const value = parseInt(e.target.value) || -1;
                    onPlanChange(planKey, {
                      ...plan,
                      features: { ...plan.features, max_products: value },
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 transition-all"
                  style={{
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                  }}
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1.5" style={{ color: "var(--admin-text-muted)" }}>
                  Max Staff Members
                  <span className="ml-1 text-xs" style={{ color: "var(--admin-text-muted)" }}>
                    (-1 = unlimited)
                  </span>
                </label>
                <input
                  type="number"
                  min="-1"
                  value={plan.features?.max_staff_members ?? 0}
                  onChange={(e) => {
                    const value = parseInt(e.target.value) || -1;
                    onPlanChange(planKey, {
                      ...plan,
                      features: { ...plan.features, max_staff_members: value },
                    });
                  }}
                  className="w-full px-3 py-2 rounded-lg border text-sm focus:outline-none focus:ring-2 transition-all"
                  style={{
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg)",
                  }}
                />
              </div>
            </div>
          </div>

          {/* Feature Toggles */}
          <div>
            <h4 className="text-sm font-semibold mb-3" style={{ color: "var(--admin-text)" }}>
              ✨ Premium Features
            </h4>
            <div className="space-y-2.5">
              {[
                { key: "analytics", label: "Analytics Dashboard", icon: "📊" },
                { key: "priority_support", label: "Priority Support", icon: "🎯" },
                { key: "api_access", label: "API Access", icon: "🔌" },
                { key: "custom_domain", label: "Custom Domain", icon: "🌐" },
              ].map((feature) => (
                <label
                  key={feature.key}
                  className="flex items-center gap-3 cursor-pointer p-2.5 rounded-lg hover:bg-opacity-50 transition-colors"
                  style={{ background: plan.features?.[feature.key] ? config.bgColor : "transparent" }}
                >
                  <input
                    type="checkbox"
                    checked={plan.features?.[feature.key] || false}
                    onChange={(e) => {
                      onPlanChange(planKey, {
                        ...plan,
                        features: { ...plan.features, [feature.key]: e.target.checked },
                      });
                    }}
                    className="w-5 h-5 rounded"
                    style={{ accentColor: config.color }}
                  />
                  <span className="text-sm font-medium flex items-center gap-2" style={{ color: "var(--admin-text)" }}>
                    <span>{feature.icon}</span>
                    {feature.label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-3 border-t" style={{ borderColor: "var(--admin-border)" }}>
            <button
              onClick={() => onSave(planKey)}
              disabled={saving || !hasChanges}
              className="flex-1 px-4 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all hover:opacity-90"
              style={{ background: hasChanges ? config.color : "var(--admin-bg-secondary)" }}
            >
              {saving ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Saving...
                </span>
              ) : (
                "💾 Save Plan"
              )}
            </button>
            {hasChanges && (
              <button
                onClick={() => onReset(planKey)}
                disabled={saving}
                className="px-4 py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 transition-all hover:opacity-80"
                style={{
                  background: "var(--admin-bg)",
                  border: "1px solid var(--admin-border)",
                  color: "var(--admin-text)",
                }}
                title="Reset to saved values"
              >
                ↺
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

// Email Configuration Tab Component
function EmailConfigTab({
  config,
  onChange,
  onSave,
  saving,
}: {
  config: any;
  onChange: (value: any) => void;
  onSave: () => void;
  saving: boolean;
}) {
  if (!config) {
    return <p style={{ color: "var(--admin-text-muted)" }}>Loading...</p>;
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
        Email Configuration
      </h2>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
            Email Provider
          </label>
          <select
            value={config.provider || "resend"}
            onChange={(e) => onChange({ ...config, provider: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border text-sm"
            style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
          >
            <option value="resend">Resend</option>
            <option value="smtp">SMTP</option>
          </select>
        </div>

        {config.provider === "smtp" && (
          <>
            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                SMTP Host
              </label>
              <input
                type="text"
                value={config.smtp?.host || ""}
                onChange={(e) => onChange({
                  ...config,
                  smtp: { ...config.smtp, host: e.target.value }
                })}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                placeholder="smtp.example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                SMTP Port
              </label>
              <input
                type="number"
                value={config.smtp?.port || 587}
                onChange={(e) => onChange({
                  ...config,
                  smtp: { ...config.smtp, port: parseInt(e.target.value) || 587 }
                })}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                SMTP Username
              </label>
              <input
                type="text"
                value={config.smtp?.auth?.user || ""}
                onChange={(e) => onChange({
                  ...config,
                  smtp: {
                    ...config.smtp,
                    auth: { ...config.smtp?.auth, user: e.target.value }
                  }
                })}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                SMTP Password
              </label>
              <input
                type="password"
                value={config.smtp?.auth?.pass || ""}
                onChange={(e) => onChange({
                  ...config,
                  smtp: {
                    ...config.smtp,
                    auth: { ...config.smtp?.auth, pass: e.target.value }
                  }
                })}
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
              />
            </div>
          </>
        )}

        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
            From Email
          </label>
          <input
            type="email"
            value={config.from_email || ""}
            onChange={(e) => onChange({ ...config, from_email: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border text-sm"
            style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            placeholder="noreply@glanzcostumes.com"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
            From Name
          </label>
          <input
            type="text"
            value={config.from_name || ""}
            onChange={(e) => onChange({ ...config, from_name: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border text-sm"
            style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            placeholder="Glanz Costumes"
          />
        </div>

        <div>
          <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
            Reply To Email
          </label>
          <input
            type="email"
            value={config.reply_to || ""}
            onChange={(e) => onChange({ ...config, reply_to: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border text-sm"
            style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            placeholder="support@glanzcostumes.com"
          />
        </div>
      </div>

      <button
        onClick={onSave}
        disabled={saving}
        className="mt-4 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50"
        style={{ background: "var(--admin-secondary)" }}
      >
        {saving ? "Saving..." : "Save Email Configuration"}
      </button>
    </div>
  );
}

// General Settings Tab Component
function GeneralSettingsTab({
  settings,
  onChange,
  onSave,
  saving,
}: {
  settings: any;
  onChange: (value: any) => void;
  onSave: () => void;
  saving: boolean;
}) {
  // Initialize settings with defaults if null
  const s = settings || {};

  const updateField = (path: string, value: any) => {
    const parts = path.split(".");
    const updated = JSON.parse(JSON.stringify(s));
    let current = updated;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!current[parts[i]]) current[parts[i]] = {};
      current = current[parts[i]];
    }
    current[parts[parts.length - 1]] = value;
    onChange(updated);
  };

  return (
    <div className="space-y-8">
      {/* Announcement Bar Section */}
      <div>
        <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--admin-text)" }}>
          📢 Announcement Bar
        </h2>
        <p className="text-sm mb-4" style={{ color: "var(--admin-text-muted)" }}>
          Show a banner message at the top of the customer website
        </p>

        <div className="space-y-4 p-4 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={s.announcement?.enabled || false}
              onChange={(e) => updateField("announcement.enabled", e.target.checked)}
              className="w-5 h-5 rounded"
              style={{ accentColor: "var(--admin-secondary)" }}
            />
            <div>
              <span className="text-sm font-medium block" style={{ color: "var(--admin-text)" }}>
                Enable Announcement Bar
              </span>
              <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                When enabled, a banner will appear at the top of the customer website
              </span>
            </div>
          </label>

          {s.announcement?.enabled && (
            <>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Announcement Text
                </label>
                <input
                  type="text"
                  value={s.announcement?.text || ""}
                  onChange={(e) => updateField("announcement.text", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                  placeholder="🎉 New Year Sale! Up to 50% off on all costumes"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Link URL (optional)
                </label>
                <input
                  type="text"
                  value={s.announcement?.link || ""}
                  onChange={(e) => updateField("announcement.link", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                  placeholder="/products?sale=true"
                />
                <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                  When set, clicking the announcement will navigate to this URL
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Free Shipping Section */}
      <div>
        <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--admin-text)" }}>
          🚚 Free Shipping Banner
        </h2>
        <p className="text-sm mb-4" style={{ color: "var(--admin-text-muted)" }}>
          Show a free shipping message in the utility bar
        </p>

        <div className="space-y-4 p-4 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={s.free_shipping?.enabled || false}
              onChange={(e) => updateField("free_shipping.enabled", e.target.checked)}
              className="w-5 h-5 rounded"
              style={{ accentColor: "var(--admin-secondary)" }}
            />
            <div>
              <span className="text-sm font-medium block" style={{ color: "var(--admin-text)" }}>
                Enable Free Shipping Banner
              </span>
              <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                Show free shipping info in the customer site utility bar
              </span>
            </div>
          </label>

          {s.free_shipping?.enabled && (
            <>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Minimum Order Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={s.free_shipping?.min_amount ?? 0}
                  onChange={(e) => updateField("free_shipping.min_amount", parseInt(e.target.value) || 0)}
                  className="w-40 px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                />
                <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                  Orders above this amount get free shipping
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                  Display Text
                </label>
                <input
                  type="text"
                  value={s.free_shipping?.text || ""}
                  onChange={(e) => updateField("free_shipping.text", e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border text-sm"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                  placeholder="Free Shipping on orders above ₹{amount}"
                />
                <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                  Use {'{amount}'} as a placeholder for the minimum amount
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* General Platform Settings */}
      <div className="pt-6 border-t" style={{ borderColor: "var(--admin-border)" }}>
        <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--admin-text)" }}>
          ⚙️ Platform Details
        </h2>
        <p className="text-sm mb-4" style={{ color: "var(--admin-text-muted)" }}>
          Basic platform configuration
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
              Platform Name
            </label>
            <input
              type="text"
              value={s.platform_name || ""}
              onChange={(e) => updateField("platform_name", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
              Support Email
            </label>
            <input
              type="email"
              value={s.support_email || ""}
              onChange={(e) => updateField("support_email", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
              Support Phone
            </label>
            <input
              type="tel"
              value={s.support_phone || ""}
              onChange={(e) => updateField("support_phone", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
              Currency
            </label>
            <input
              type="text"
              value={s.currency || "INR"}
              onChange={(e) => updateField("currency", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
              Timezone
            </label>
            <input
              type="text"
              value={s.timezone || "Asia/Kolkata"}
              onChange={(e) => updateField("timezone", e.target.value)}
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
              placeholder="Asia/Kolkata"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="flex items-center gap-3 cursor-pointer p-3 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}>
            <input
              type="checkbox"
              checked={s.maintenance_mode || false}
              onChange={(e) => updateField("maintenance_mode", e.target.checked)}
              className="w-5 h-5 rounded"
              style={{ accentColor: "var(--admin-error)" }}
            />
            <div>
              <span className="text-sm font-medium block" style={{ color: "var(--admin-text)" }}>
                Maintenance Mode
              </span>
              <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                Enable to put the customer website in maintenance mode
              </span>
            </div>
          </label>
        </div>
      </div>

      <button
        onClick={onSave}
        disabled={saving}
        className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-50 transition-all hover:opacity-90"
        style={{ background: "var(--admin-secondary)" }}
      >
        {saving ? (
          <span className="flex items-center gap-2">
            <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Saving...
          </span>
        ) : (
          "💾 Save General Settings"
        )}
      </button>
    </div>
  );
}
