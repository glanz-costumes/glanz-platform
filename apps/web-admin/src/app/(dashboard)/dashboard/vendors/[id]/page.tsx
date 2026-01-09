/**
 * Edit Vendor Page
 */

"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { createBrowserClient } from "@glanz/supabase-client";

// Indian states
const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
  "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
  "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
  "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Delhi", "Jammu and Kashmir", "Ladakh"
];

interface Vendor {
  id: string;
  store_name: string;
  business_name: string;
  email: string;
  phone: string;
  gst_number: string;
  address_line1: string;
  city: string;
  state: string;
  pincode: string;
  status: string;
}

export default function EditVendorPage() {
  const router = useRouter();
  const params = useParams();
  const vendorId = params.id as string;
  
  const [vendor, setVendor] = React.useState<Vendor | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    fetchVendor();
  }, [vendorId]);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const fetchVendor = async () => {
    try {
      const supabase = createBrowserClient();
      const { data, error } = await supabase
        .from("vendors")
        .select("*")
        .eq("id", vendorId)
        .single();

      if (error) throw error;
      setVendor(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const formData = new FormData(e.currentTarget);
    
    const data = {
      storeName: formData.get("storeName") as string,
      ownerName: formData.get("ownerName") as string,
      phone: formData.get("phone") as string,
      gstNumber: formData.get("gstNumber") as string,
      addressLine1: formData.get("addressLine1") as string,
      city: formData.get("city") as string,
      state: formData.get("state") as string,
      pincode: formData.get("pincode") as string,
    };

    try {
      const token = await getAuthToken();
      
      const response = await fetch(`/api/vendors/${vendorId}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to update vendor");
      }

      router.push("/dashboard/vendors");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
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
          <p className="mt-2 text-sm" style={{ color: "var(--admin-text-muted)" }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="text-center py-12">
        <p style={{ color: "var(--admin-error)" }}>Vendor not found</p>
        <Link href="/dashboard/vendors" className="text-sm mt-2 inline-block" style={{ color: "var(--admin-secondary)" }}>
          Back to Vendors
        </Link>
      </div>
    );
  }

  return (
    <div>
      {/* Breadcrumb */}
      <div className="mb-6">
        <Link
          href="/dashboard/vendors"
          className="text-sm flex items-center gap-1"
          style={{ color: "var(--admin-secondary)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Vendors
        </Link>
      </div>

      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
          Edit Vendor
        </h1>
        <p style={{ color: "var(--admin-text-muted)" }}>
          {vendor.store_name} • {vendor.email}
        </p>
      </div>

      {/* Form */}
      <div 
        className="rounded-xl p-6 max-w-2xl"
        style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Business Section */}
          <div>
            <h3 
              className="text-sm font-semibold uppercase tracking-wider mb-4"
              style={{ color: "var(--admin-text-muted)" }}
            >
              Business Details
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                  Store Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="storeName"
                  required
                  defaultValue={vendor.store_name}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)" }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                  Owner Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="ownerName"
                  required
                  defaultValue={vendor.business_name}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)" }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                  Phone <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  required
                  defaultValue={vendor.phone}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)" }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                  GST Number
                </label>
                <input
                  type="text"
                  name="gstNumber"
                  defaultValue={vendor.gst_number || ""}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)" }}
                />
              </div>
            </div>
          </div>

          {/* Location Section */}
          <div>
            <h3 
              className="text-sm font-semibold uppercase tracking-wider mb-4"
              style={{ color: "var(--admin-text-muted)" }}
            >
              Location
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                  Address
                </label>
                <input
                  type="text"
                  name="addressLine1"
                  defaultValue={vendor.address_line1 || ""}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)" }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                  City
                </label>
                <input
                  type="text"
                  name="city"
                  defaultValue={vendor.city || ""}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)" }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                  State
                </label>
                <select
                  name="state"
                  defaultValue={vendor.state || ""}
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
                >
                  <option value="">Select State</option>
                  {INDIAN_STATES.map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                  Pincode
                </label>
                <input
                  type="text"
                  name="pincode"
                  defaultValue={vendor.pincode || ""}
                  pattern="[0-9]{6}"
                  className="w-full px-3 py-2 rounded-lg border outline-none"
                  style={{ borderColor: "var(--admin-border)" }}
                />
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div 
              className="p-3 rounded-lg text-sm"
              style={{ background: "var(--admin-error-light)", color: "var(--admin-error-dark)" }}
            >
              {error}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-lg font-medium text-white disabled:opacity-60"
              style={{ background: "var(--admin-secondary)" }}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
            <Link
              href="/dashboard/vendors"
              className="px-6 py-2.5 rounded-lg font-medium"
              style={{ 
                background: "var(--admin-bg)",
                color: "var(--admin-text)",
                border: "1px solid var(--admin-border)"
              }}
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}
