/**
 * Create New Settlement Page
 * Create a new settlement for a vendor
 */

"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";

interface Vendor {
  id: string;
  store_name: string;
  business_name: string | null;
  email: string;
}

export default function NewSettlementPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = React.useState(false);
  const [fetchingVendors, setFetchingVendors] = React.useState(true);
  const [vendors, setVendors] = React.useState<Vendor[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  // Form state
  const [vendorId, setVendorId] = React.useState("");
  const [settlementPeriodStart, setSettlementPeriodStart] = React.useState("");
  const [settlementPeriodEnd, setSettlementPeriodEnd] = React.useState("");
  const [notes, setNotes] = React.useState("");

  // Read vendor_id from URL query params
  React.useEffect(() => {
    const vendorIdParam = searchParams.get("vendor_id");
    if (vendorIdParam) {
      setVendorId(vendorIdParam);
    }
  }, [searchParams]);

  React.useEffect(() => {
    fetchVendors();
  }, []);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const fetchVendors = async () => {
    try {
      setFetchingVendors(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch("/api/vendors?limit=1000&status=active", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch vendors");
      }

      const data = await response.json();
      setVendors(data.vendors || []);
    } catch (error: any) {
      console.error("Error fetching vendors:", error);
      toast.error("Failed to load vendors");
    } finally {
      setFetchingVendors(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!vendorId) {
      setError("Please select a vendor");
      return;
    }

    if (!settlementPeriodStart || !settlementPeriodEnd) {
      setError("Please select settlement period dates");
      return;
    }

    const startDate = new Date(settlementPeriodStart);
    const endDate = new Date(settlementPeriodEnd);

    if (endDate < startDate) {
      setError("End date must be after start date");
      return;
    }

    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired. Please login again.");
        return;
      }

      const response = await fetch("/api/settlements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          vendor_id: vendorId,
          settlement_period_start: settlementPeriodStart,
          settlement_period_end: settlementPeriodEnd,
          notes: notes || null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create settlement");
      }

      const data = await response.json();
      toast.success(`Settlement created successfully with ${data.orders_count || 0} orders`);
      router.push(`/dashboard/settlements/${data.settlement.id}`);
    } catch (error: any) {
      console.error("Error creating settlement:", error);
      setError(error.message || "Failed to create settlement");
      toast.error(error.message || "Failed to create settlement");
    } finally {
      setLoading(false);
    }
  };

  // Set default dates (last month)
  React.useEffect(() => {
    const today = new Date();
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    const lastDayOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);

    setSettlementPeriodStart(lastMonth.toISOString().split("T")[0]);
    setSettlementPeriodEnd(lastDayOfLastMonth.toISOString().split("T")[0]);
  }, []);

  return (
    <div className="p-6" style={{ color: "var(--admin-text)" }}>
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link
          href="/dashboard/settlements"
          className="text-sm flex items-center gap-1"
          style={{ color: "var(--admin-secondary)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Settlements
        </Link>
      </div>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Create New Settlement</h1>
        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
          Create a settlement for a vendor's orders within a specific period
        </p>
      </div>

      {/* Form */}
      <div className="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Vendor Selection */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Vendor <span className="text-red-500">*</span>
            </label>
            {fetchingVendors ? (
              <div className="px-3 py-2 rounded-lg border text-sm" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
                Loading vendors...
              </div>
            ) : (
              <select
                value={vendorId}
                onChange={(e) => setVendorId(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
              >
                <option value="">Select a vendor</option>
                {vendors.map((vendor) => (
                  <option key={vendor.id} value={vendor.id}>
                    {vendor.store_name} {vendor.business_name && `(${vendor.business_name})`}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Settlement Period */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Period Start Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={settlementPeriodStart}
                onChange={(e) => setSettlementPeriodStart(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Period End Date <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={settlementPeriodEnd}
                onChange={(e) => setSettlementPeriodEnd(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border text-sm"
                style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-sm font-medium mb-2">Notes (Optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={4}
              placeholder="Additional notes about this settlement..."
              className="w-full px-3 py-2 rounded-lg border text-sm"
              style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-lg text-sm" style={{ background: "var(--admin-error-light)", color: "var(--admin-error-dark)" }}>
              {error}
            </div>
          )}

          {/* Info Box */}
          <div className="p-4 rounded-lg border" style={{ borderColor: "var(--admin-info-light)", background: "var(--admin-info-light)" }}>
            <div className="text-sm" style={{ color: "var(--admin-info-dark)" }}>
              <p className="font-medium mb-2">How settlements work:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>Only delivered or shipped orders within the period will be included</li>
                <li>Orders not already in a settlement will be automatically added</li>
                <li>COD orders: Vendor owes commission to admin</li>
                <li>Online payments: Admin pays vendor (total - commission)</li>
                <li>Net settlement amount is calculated automatically</li>
              </ul>
            </div>
          </div>

          {/* Submit Buttons */}
          <div className="flex gap-3">
            <Link
              href="/dashboard/settlements"
              className="px-4 py-2 rounded-lg text-sm font-medium"
              style={{ background: "var(--admin-bg-secondary)", color: "var(--admin-text)" }}
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={loading || fetchingVendors}
              className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
              style={{ background: "var(--admin-secondary)", color: "white" }}
            >
              {loading ? "Creating..." : "Create Settlement"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
