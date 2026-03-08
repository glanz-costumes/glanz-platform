/**
 * Vendor Detail Page
 * Tabs: Overview (stats + profile) | Orders
 */

"use client";

import * as React from "react";
import { useParams, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";
import { ShippingSettingsDialog } from "@/components/vendors/shipping-settings-dialog";
import { Settings } from "lucide-react";

type TabId = "overview" | "orders";

interface Vendor {
  id: string;
  user_id?: string;
  store_name: string;
  store_slug?: string;
  description?: string | null;
  logo_url?: string | null;
  banner_url?: string | null;
  status: string;
  subscription_plan?: string | null;
  subscription_expires_at?: string | null;
  subscription_start_date?: string | null;
  subscription_end_date?: string | null;
  subscription_amount_paid?: number | null;
  subscription_payment_reference?: string | null;
  subscription_status?: string | null;
  business_name?: string | null;
  owner_name?: string | null;
  gst_number?: string | null;
  pan_number?: string | null;
  email?: string | null;
  phone?: string | null;
  alternate_phone?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  country?: string | null;
  bank_account_number?: string | null;
  bank_ifsc_code?: string | null;
  bank_account_holder_name?: string | null;
  bank_name?: string | null;
  bank_upi?: string | null;
  total_products?: number | null;
  total_orders?: number | null;
  total_revenue?: number | null;
  rating_average?: number | null;
  rating_count?: number | null;
  approved_at?: string | null;
  approved_by?: string | null;
  shipping_charge: number;
  free_shipping_threshold: number;
  created_at?: string | null;
  updated_at?: string | null;
}

interface VendorStats {
  total_orders: number;
  total_revenue: number;
  total_commission: number;
  pending_to_pay: number;
}

function DetailSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className="rounded-xl border p-5"
      style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", boxShadow: "var(--admin-shadow-sm)" }}
    >
      <h3 className="flex items-center gap-2 text-base font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
        {icon}
        {title}
      </h3>
      <div className="space-y-3 text-sm">{children}</div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string | number | null | undefined }) {
  if (value == null || value === "") return null;
  return (
    <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3">
      <span className="font-medium min-w-[140px]" style={{ color: "var(--admin-text-muted)" }}>
        {label}
      </span>
      <span style={{ color: "var(--admin-text)" }}>{String(value)}</span>
    </div>
  );
}

const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "orders", label: "Orders" },
];

export default function VendorDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const vendorId = (params?.id as string) ?? "";
  const tabParam = searchParams.get("tab") as TabId | null;
  const validTab = tabParam && TABS.some(t => t.id === tabParam) ? tabParam : "overview";

  const [activeTab, setActiveTab] = React.useState<TabId>(validTab);
  const [vendor, setVendor] = React.useState<Vendor | null>(null);
  const [stats, setStats] = React.useState<VendorStats | null>(null);
  const [orders, setOrders] = React.useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [isShippingDialogOpen, setIsShippingDialogOpen] = React.useState(false);

  React.useEffect(() => {
    setActiveTab(validTab);
  }, [validTab]);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const fetchData = React.useCallback(async () => {
    if (!vendorId) return;
    try {
      setLoading(true);
      const token = await getAuthToken();
      if (!token) {
        toast.error("Session expired");
        return;
      }

      const [vendorRes, financialRes] = await Promise.all([
        fetch(`/api/vendors/${vendorId}`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/vendors/${vendorId}/financial`, { headers: { Authorization: `Bearer ${token}` } }),
      ]);

      if (vendorRes.ok) {
        const { vendor: v } = await vendorRes.json();
        setVendor(v);
      } else {
        setVendor(null);
      }

      if (financialRes.ok) {
        const financial = await financialRes.json();
        setStats(financial.stats || {
          total_orders: 0,
          total_revenue: 0,
          total_commission: 0,
          pending_to_pay: financial.summary?.admin_pending_amount ?? financial.totals?.admin_owes_total ?? 0,
        });
      } else {
        setStats({ total_orders: 0, total_revenue: 0, total_commission: 0, pending_to_pay: 0 });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to load vendor";
      toast.error("Failed to load vendor", { description: message });
      setVendor(null);
    } finally {
      setLoading(false);
    }
  }, [vendorId]);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  const fetchOrders = React.useCallback(async () => {
    if (!vendorId) return;
    try {
      setOrdersLoading(true);
      const token = await getAuthToken();
      if (!token) return;
      const res = await fetch(`/api/vendors/${vendorId}/orders?limit=20`, { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, [vendorId]);

  React.useEffect(() => {
    if (activeTab === "orders" && vendorId) fetchOrders();
  }, [activeTab, vendorId, fetchOrders]);

  const setTab = (tab: TabId) => {
    setActiveTab(tab);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    window.history.replaceState({}, "", url.toString());
  };

  if (!vendorId) {
    return (
      <div className="space-y-6 p-6">
        <Link href="/dashboard/vendors" className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: "var(--admin-secondary)" }}>
          ← Back to Vendors
        </Link>
        <p style={{ color: "var(--admin-text-muted)" }}>Loading...</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[200px]">
        <div className="w-8 h-8 border-4 rounded-full animate-spin" style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }} />
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="space-y-6 p-6">
        <Link href="/dashboard/vendors" className="inline-flex items-center gap-2 text-sm font-medium" style={{ color: "var(--admin-secondary)" }}>
          ← Back to Vendors
        </Link>
        <p style={{ color: "var(--admin-error)" }}>Vendor not found</p>
      </div>
    );
  }

  const statCards: Array<{ label: string; value: number; format: "currency" | "number"; highlight?: boolean }> = [
    { label: "Total Revenue", value: stats?.total_revenue ?? 0, format: "currency" },
    { label: "Total Orders", value: stats?.total_orders ?? 0, format: "number" },
    { label: "Total Commission", value: stats?.total_commission ?? 0, format: "currency" },
    { label: "Pending to Pay Vendor", value: stats?.pending_to_pay ?? 0, format: "currency", highlight: true },
  ];

  const formatDate = (d: string | null | undefined) => (d ? new Date(d).toLocaleDateString("en-IN") : null);
  const maskAccount = (s: string | null | undefined) =>
    s && s.length >= 4 ? `****${s.slice(-4)}` : null;

  const hasAddress = vendor.address_line1 || vendor.address_line2 || vendor.city || vendor.state || vendor.pincode;
  const hasBank = vendor.bank_account_holder_name || vendor.bank_name || vendor.bank_account_number || vendor.bank_ifsc_code || vendor.bank_upi;
  const hasBusiness = vendor.business_name || vendor.gst_number || vendor.pan_number;
  const hasSubscription = vendor.subscription_plan || vendor.subscription_start_date || vendor.subscription_end_date || vendor.subscription_status;

  return (
    <div className="space-y-6 p-6">
      <Link
        href="/dashboard/vendors"
        className="inline-flex items-center gap-2 text-sm font-medium transition-colors hover:opacity-80"
        style={{ color: "var(--admin-secondary)" }}
      >
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
        </svg>
        Back to Vendors
      </Link>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div className="flex gap-4">
          {vendor.logo_url && (
            <img
              src={vendor.logo_url}
              alt={vendor.store_name}
              className="w-16 h-16 rounded-xl object-cover border"
              style={{ borderColor: "var(--admin-border)" }}
            />
          )}
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
              {vendor.store_name}
            </h1>
            {vendor.business_name && (
              <p className="text-sm mt-0.5" style={{ color: "var(--admin-text-muted)" }}>{vendor.business_name}</p>
            )}
            {vendor.store_slug && (
              <p className="text-xs mt-0.5" style={{ color: "var(--admin-text-muted)" }}>/{vendor.store_slug}</p>
            )}
            <span
              className="inline-block mt-2 px-2.5 py-1 rounded-full text-xs font-medium"
              style={{
                background: vendor.status === "active" ? "var(--admin-success-light)" : vendor.status === "suspended" ? "var(--admin-error-light)" : "var(--admin-warning-light)",
                color: vendor.status === "active" ? "var(--admin-success-dark)" : vendor.status === "suspended" ? "var(--admin-error-dark)" : "var(--admin-warning-dark)",
              }}
            >
              {String(vendor.status).charAt(0).toUpperCase() + String(vendor.status).slice(1)}
            </span>
          </div>
        </div>
        <div className="flex gap-2 shrink-0">
          <button
            onClick={() => setIsShippingDialogOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border transition-all hover:bg-black/5"
            style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
          >
            <Settings className="w-4 h-4" />
            Edit Shipping
          </button>
          <Link
            href={`/dashboard/vendors/${vendor.id}/edit`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-white transition-all hover:opacity-90"
            style={{ background: "var(--admin-secondary)" }}
          >
            Edit Vendor
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 rounded-lg border" style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)", width: "fit-content" }}>
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setTab(tab.id)}
            className="px-4 py-2.5 rounded-md text-sm font-medium transition-all"
            style={{
              background: activeTab === tab.id ? "var(--admin-secondary)" : "transparent",
              color: activeTab === tab.id ? "white" : "var(--admin-text-muted)",
            }}
          >
            {tab.label}
            {tab.id === "orders" && stats && stats.total_orders > 0 && (
              <span className="ml-1.5 text-xs opacity-90">({stats.total_orders})</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === "overview" && (
        <>
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="p-5 rounded-xl border"
            style={{
              background: card.highlight ? "var(--admin-info-light)" : "var(--admin-bg-card)",
              borderColor: card.highlight ? "var(--admin-info)" : "var(--admin-border)",
              boxShadow: "var(--admin-shadow-sm)",
            }}
          >
            <p className="text-sm font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
              {card.label}
            </p>
            <p
              className="text-2xl font-bold"
              style={{ color: card.highlight ? "var(--admin-info-dark)" : "var(--admin-text)" }}
            >
              {card.format === "currency"
                ? `Rs ${(card.value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                : (card.value ?? 0).toLocaleString("en-IN")}
            </p>
          </div>
        ))}
      </div>

      {/* Full vendor details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Contact */}
        <DetailSection
          title="Contact"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          }
        >
          <DetailRow label="Owner" value={vendor.owner_name} />
          <DetailRow label="Email" value={vendor.email} />
          <DetailRow label="Phone" value={vendor.phone} />
          <DetailRow label="Alternate Phone" value={vendor.alternate_phone} />
        </DetailSection>

        {/* Address */}
        {hasAddress && (
          <DetailSection
            title="Address"
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            }
          >
            <DetailRow label="Line 1" value={vendor.address_line1} />
            <DetailRow label="Line 2" value={vendor.address_line2} />
            <DetailRow label="City" value={vendor.city} />
            <DetailRow label="State" value={vendor.state} />
            <DetailRow label="Pincode" value={vendor.pincode} />
            <DetailRow label="Country" value={vendor.country} />
          </DetailSection>
        )}

        {/* Bank & Payment */}
        {hasBank && (
          <DetailSection
            title="Bank & Payment"
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            }
          >
            <DetailRow label="Account Holder" value={vendor.bank_account_holder_name} />
            <DetailRow label="Bank Name" value={vendor.bank_name} />
            <DetailRow label="Account Number" value={maskAccount(vendor.bank_account_number) ?? vendor.bank_account_number} />
            <DetailRow label="IFSC" value={vendor.bank_ifsc_code} />
            <DetailRow label="UPI ID" value={vendor.bank_upi} />
          </DetailSection>
        )}

        {/* Business */}
        {hasBusiness && (
          <DetailSection
            title="Business"
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            }
          >
            <DetailRow label="Business Name" value={vendor.business_name} />
            <DetailRow label="GST Number" value={vendor.gst_number} />
            <DetailRow label="PAN Number" value={vendor.pan_number} />
          </DetailSection>
        )}

        {/* Subscription */}
        {hasSubscription && (
          <DetailSection
            title="Subscription"
            icon={
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            }
          >
            <DetailRow label="Plan" value={vendor.subscription_plan} />
            <DetailRow label="Status" value={vendor.subscription_status} />
            <DetailRow label="Start Date" value={formatDate(vendor.subscription_start_date)} />
            <DetailRow label="End Date" value={formatDate(vendor.subscription_end_date)} />
            <DetailRow label="Amount Paid" value={vendor.subscription_amount_paid != null ? `Rs ${Number(vendor.subscription_amount_paid).toLocaleString("en-IN", { minimumFractionDigits: 2 })}` : null} />
            <DetailRow label="Payment Reference" value={vendor.subscription_payment_reference} />
            <DetailRow label="Expires (legacy)" value={formatDate(vendor.subscription_expires_at)} />
          </DetailSection>
        )}

        {/* Store info */}
        <DetailSection
          title="Store & Metrics"
          icon={
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          }
        >
          {vendor.description && (
            <div className="mb-3">
              <span className="font-medium block mb-1" style={{ color: "var(--admin-text-muted)" }}>Description</span>
              <p className="text-sm" style={{ color: "var(--admin-text)" }}>{vendor.description}</p>
            </div>
          )}
          <DetailRow label="Products" value={vendor.total_products != null ? String(vendor.total_products) : null} />
          <DetailRow label="Rating" value={vendor.rating_average != null ? `${vendor.rating_average} (${vendor.rating_count ?? 0} reviews)` : null} />
          <DetailRow label="Shipping Charge" value={`₹${vendor.shipping_charge}`} />
          <DetailRow label="Free Threshold" value={`₹${vendor.free_shipping_threshold}`} />
          <DetailRow label="Created" value={formatDate(vendor.created_at)} />
          <DetailRow label="Last Updated" value={formatDate(vendor.updated_at)} />
        </DetailSection>
      </div>

      <div className="pt-4">
        <Link
          href={`/dashboard/vendors/${vendor.id}?tab=orders`}
          className="text-sm font-medium hover:underline"
          style={{ color: "var(--admin-secondary)" }}
        >
          View all orders →
        </Link>
      </div>
        </>
      )}

      {activeTab === "orders" && (
        <div className="rounded-xl border" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
          <div className="flex items-center justify-between p-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
            <h3 className="font-semibold" style={{ color: "var(--admin-text)" }}>Orders</h3>
            <Link
              href={`/dashboard/orders?vendorId=${vendor.id}`}
              className="text-sm font-medium hover:underline"
              style={{ color: "var(--admin-secondary)" }}
            >
              View all in Orders →
            </Link>
          </div>
          {ordersLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-6 h-6 border-2 rounded-full animate-spin" style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }} />
            </div>
          ) : orders.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--admin-text-muted)" }}>Order</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--admin-text-muted)" }}>Status</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--admin-text-muted)" }}>Amount</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--admin-text-muted)" }}>Date</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--admin-text-muted)" }}></th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} className="border-b hover:bg-[var(--admin-bg-hover)]" style={{ borderColor: "var(--admin-border)" }}>
                      <td className="px-4 py-3 font-medium" style={{ color: "var(--admin-text)" }}>{order.order_number}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ background: "var(--admin-bg)", color: "var(--admin-text)" }}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-4 py-3" style={{ color: "var(--admin-text)" }}>Rs {Number(order.total_amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                      <td className="px-4 py-3 text-sm" style={{ color: "var(--admin-text-muted)" }}>{order.created_at ? new Date(order.created_at).toLocaleDateString("en-IN") : "—"}</td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/dashboard/orders/${order.id}`} className="text-sm font-medium hover:underline" style={{ color: "var(--admin-secondary)" }}>
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>No orders yet</p>
              <Link href={`/dashboard/orders?vendorId=${vendor.id}`} className="text-sm font-medium mt-2 inline-block hover:underline" style={{ color: "var(--admin-secondary)" }}>
                Go to Orders
              </Link>
            </div>
          )}
        </div>
      )}

      <ShippingSettingsDialog
        open={isShippingDialogOpen}
        onClose={() => setIsShippingDialogOpen(false)}
        onSuccess={fetchData}
        vendorId={vendor.id}
        initialShippingCharge={vendor.shipping_charge}
        initialFreeShippingThreshold={vendor.free_shipping_threshold}
      />
    </div>
  );
}
