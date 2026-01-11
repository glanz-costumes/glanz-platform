/**
 * Vendors List Page - Enhanced with Financial Summary
 * Modern, clean, UX-oriented design
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import { ConfirmDialog } from "@/components/confirm-dialog";

interface Vendor {
  id: string;
  store_name: string;
  business_name: string;
  email: string;
  phone: string;
  status: string;
  city: string;
  state: string;
  gst_number: string;
  created_at: string;
  subscription_plan?: string;
  subscription_end_date?: string | null;
  subscription_status?: string | null;
}

interface VendorFinancial {
  vendor_owes: number;
  admin_owes: number;
  net_amount: number;
  pending_orders_count: number;
}

// Status badge
function StatusBadge({ status }: { status: string }) {
  const isActive = status === "active";
  return (
    <span 
      className="px-2.5 py-1 rounded-full text-xs font-medium"
      style={{ 
        background: isActive ? "var(--admin-success-light)" : "var(--admin-error-light)",
        color: isActive ? "var(--admin-success-dark)" : "var(--admin-error-dark)"
      }}
    >
      {isActive ? "Active" : "Suspended"}
    </span>
  );
}

// Subscription plan badge
function SubscriptionPlanBadge({ plan, endDate, status }: { plan?: string; endDate?: string | null; status?: string | null }) {
  if (!plan) return null;
  
  const planName = plan === "free" ? "Free" : plan === "base" ? "Base" : plan === "growth" ? "Growth" : plan;
  const isExpired = endDate ? new Date(endDate) < new Date() : false;
  const isExpiringSoon = endDate && !isExpired ? (new Date(endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24) <= 30 : false;
  const isActive = status === "active" && !isExpired;
  
  let bgColor = "var(--admin-bg)";
  let textColor = "var(--admin-text)";
  let borderColor = "var(--admin-border)";
  
  if (isExpired || status === "expired") {
    bgColor = "var(--admin-error-light)";
    textColor = "var(--admin-error-dark)";
  } else if (isExpiringSoon) {
    bgColor = "var(--admin-warning-light)";
    textColor = "var(--admin-warning-dark)";
  } else if (plan === "growth") {
    bgColor = "var(--admin-success-light)";
    textColor = "var(--admin-success-dark)";
  } else if (plan === "base") {
    bgColor = "var(--admin-info-light)";
    textColor = "var(--admin-info-dark)";
  }
  
  return (
    <span 
      className="px-2 py-0.5 rounded text-xs font-medium"
      style={{ background: bgColor, color: textColor, border: `1px solid ${borderColor}` }}
    >
      {planName}
    </span>
  );
}

// Financial summary badge - Clean & Modern
function FinancialBadge({ financial }: { financial: VendorFinancial | null }) {
  if (!financial || financial.pending_orders_count === 0) {
    return (
      <div className="flex items-center gap-2 text-xs font-medium" style={{ color: "var(--admin-text-muted)" }}>
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
        <span>All settled</span>
      </div>
    );
  }

  const isVendorOwes = financial.net_amount > 0;
  const amount = Math.abs(financial.net_amount);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <div 
          className="w-2 h-2 rounded-full"
          style={{
            background: isVendorOwes ? "var(--admin-warning)" : "var(--admin-info)",
            boxShadow: isVendorOwes ? "0 0 8px rgba(245, 158, 11, 0.4)" : "0 0 8px rgba(59, 130, 246, 0.4)",
          }}
        />
        <span 
          className="px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wide"
          style={{
            background: isVendorOwes ? "var(--admin-warning-light)" : "var(--admin-info-light)",
            color: isVendorOwes ? "var(--admin-warning-dark)" : "var(--admin-info-dark)",
          }}
        >
          {isVendorOwes ? "Vendor Owes" : "Admin Owes"}
        </span>
      </div>
      <div>
        <p className="text-base font-bold mb-0.5" style={{ color: "var(--admin-text)" }}>
          ₹{amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </p>
        <p className="text-xs font-medium" style={{ color: "var(--admin-text-muted)" }}>
          {financial.pending_orders_count} pending order{financial.pending_orders_count !== 1 ? "s" : ""}
        </p>
      </div>
    </div>
  );
}

// Action button component
function ActionButton({ 
  onClick, 
  variant, 
  disabled,
  children,
  className = ""
}: { 
  onClick?: () => void; 
  variant: "primary" | "success" | "warning" | "danger" | "ghost";
  disabled?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const styles = {
    primary: { bg: "var(--admin-secondary)", color: "#fff", border: "none", hoverBg: "var(--admin-secondary-hover)" },
    success: { bg: "var(--admin-success)", color: "#fff", border: "none", hoverBg: "var(--admin-success-dark)" },
    warning: { bg: "var(--admin-warning)", color: "#fff", border: "none", hoverBg: "var(--admin-warning-dark)" },
    danger: { bg: "transparent", color: "var(--admin-error)", border: "1px solid var(--admin-error)", hoverBg: "var(--admin-error-light)" },
    ghost: { bg: "transparent", color: "var(--admin-text)", border: "1px solid var(--admin-border)", hoverBg: "var(--admin-bg-hover)" },
  };
  const style = styles[variant];

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-sm ${className}`}
      style={{ 
        background: style.bg, 
        color: style.color, 
        border: style.border,
        boxShadow: variant !== "ghost" && variant !== "danger" ? "var(--admin-shadow-sm)" : "none"
      }}
      onMouseEnter={(e) => {
        if (!disabled && style.hoverBg) {
          e.currentTarget.style.background = style.hoverBg;
        }
      }}
      onMouseLeave={(e) => {
        if (!disabled) {
          e.currentTarget.style.background = style.bg;
        }
      }}
    >
      {children}
    </button>
  );
}

const ITEMS_PER_PAGE = 10;

export default function VendorsPage() {
  const [vendors, setVendors] = React.useState<Vendor[]>([]);
  const [financials, setFinancials] = React.useState<Record<string, VendorFinancial>>({});
  const [loading, setLoading] = React.useState(true);
  const [actionLoading, setActionLoading] = React.useState<string | null>(null);
  
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [planFilter, setPlanFilter] = React.useState("");
  const [currentPage, setCurrentPage] = React.useState(1);
  const [totalCount, setTotalCount] = React.useState(0);

  const [confirmState, setConfirmState] = React.useState<{
    open: boolean;
    title: string;
    message: string;
    variant: "danger" | "warning" | "default";
    onConfirm: () => void;
  }>({ open: false, title: "", message: "", variant: "default", onConfirm: () => {} });

  const searchTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

  React.useEffect(() => {
    fetchVendors();
  }, [currentPage, statusFilter, planFilter]);

  React.useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    searchTimeoutRef.current = setTimeout(() => {
      setCurrentPage(1);
      fetchVendors();
    }, 300);
    return () => { if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current); };
  }, [search]);

  const getAuthToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token;
  };

  const fetchVendors = async () => {
    try {
      setLoading(true);
      const supabase = createBrowserClient();
      
      let query = supabase
        .from("vendors")
        .select("*", { count: "exact" })
        .order("created_at", { ascending: false });

      if (statusFilter) query = query.eq("status", statusFilter);
      if (planFilter) query = query.eq("subscription_plan", planFilter);
      if (search.trim()) {
        query = query.or(`store_name.ilike.%${search}%,business_name.ilike.%${search}%,email.ilike.%${search}%`);
      }

      const from = (currentPage - 1) * ITEMS_PER_PAGE;
      query = query.range(from, from + ITEMS_PER_PAGE - 1);

      const { data, count } = await query;
      setVendors(data || []);
      setTotalCount(count || 0);

      // Fetch financial summaries for all vendors
      if (data && data.length > 0) {
        const token = await getAuthToken();
        const financialPromises = data.map(async (vendor) => {
          try {
            const response = await fetch(`/api/vendors/${vendor.id}/financial`, {
              headers: { "Authorization": `Bearer ${token}` },
            });
            if (response.ok) {
              const financial = await response.json();
              return { vendorId: vendor.id, financial };
            }
          } catch (err) {
            console.error(`Failed to fetch financial for vendor ${vendor.id}:`, err);
          }
          return { vendorId: vendor.id, financial: null };
        });

        const financialResults = await Promise.all(financialPromises);
        const financialMap: Record<string, VendorFinancial> = {};
        financialResults.forEach(({ vendorId, financial }) => {
          if (financial) {
            financialMap[vendorId] = financial;
          }
        });
        setFinancials(financialMap);
      }
    } catch (err: any) {
      toast.error("Failed to load vendors", { description: err.message });
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = async (vendorId: string, currentStatus: string, storeName: string) => {
    const newStatus = currentStatus === "active" ? "suspended" : "active";
    const action = newStatus === "suspended" ? "suspend" : "activate";
    
    setConfirmState({
      open: true,
      title: `${action.charAt(0).toUpperCase() + action.slice(1)} Vendor?`,
      message: `Are you sure you want to ${action} "${storeName}"?`,
      variant: newStatus === "suspended" ? "warning" : "default",
      onConfirm: async () => {
        setConfirmState(s => ({ ...s, open: false }));
        try {
          setActionLoading(vendorId);
          const token = await getAuthToken();
          
          const response = await fetch(`/api/vendors/${vendorId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
            body: JSON.stringify({ status: newStatus }),
          });

          if (!response.ok) throw new Error((await response.json()).error);
          
          setVendors(vendors.map(v => v.id === vendorId ? { ...v, status: newStatus } : v));
          toast.success(`Vendor ${action}d`, { description: `${storeName} has been ${action}d.` });
        } catch (err: any) {
          toast.error(`Failed to ${action}`, { description: err.message });
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  const deleteVendor = async (vendorId: string, storeName: string) => {
    setConfirmState({
      open: true,
      title: "Delete Vendor?",
      message: `This will permanently delete "${storeName}" and all their data.`,
      variant: "danger",
      onConfirm: async () => {
        setConfirmState(s => ({ ...s, open: false }));
        try {
          setActionLoading(vendorId);
          const token = await getAuthToken();
          
          const response = await fetch(`/api/vendors/${vendorId}`, {
            method: "DELETE",
            headers: { "Authorization": `Bearer ${token}` },
          });

          if (!response.ok) throw new Error((await response.json()).error);
          
          setVendors(vendors.filter(v => v.id !== vendorId));
          setTotalCount(prev => prev - 1);
          toast.success("Vendor deleted", { description: `${storeName} has been deleted.` });
        } catch (err: any) {
          toast.error("Failed to delete", { description: err.message });
        } finally {
          setActionLoading(null);
        }
      },
    });
  };

  const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

  return (
    <div>
      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        variant={confirmState.variant}
        confirmText={confirmState.variant === "danger" ? "Delete" : "Confirm"}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState(s => ({ ...s, open: false }))}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold mb-1" style={{ color: "var(--admin-text)" }}>Vendors</h1>
          <p className="text-sm font-medium" style={{ color: "var(--admin-text-muted)" }}>
            {totalCount} total vendor{totalCount !== 1 ? "s" : ""}
          </p>
        </div>
        <Link
          href="/dashboard/vendors/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg font-medium text-white transition-all hover:opacity-90 shadow-md"
          style={{ background: "var(--admin-secondary)", boxShadow: "var(--admin-shadow-md)" }}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add Vendor
        </Link>
      </div>

      {/* Search & Filter */}
      <div 
        className="flex flex-col sm:flex-row gap-3 mb-6 p-5 rounded-xl border"
        style={{ 
          background: "var(--admin-bg-card)", 
          borderColor: "var(--admin-border)",
          boxShadow: "var(--admin-shadow-md)" 
        }}
      >
        <div className="flex-1 relative">
          <svg className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "var(--admin-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search by store name, email, or business name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-3 rounded-lg border text-sm transition-all focus:outline-none focus:ring-2 focus:ring-opacity-20"
            style={{ 
              borderColor: "var(--admin-border)",
              background: "var(--admin-bg)",
              boxShadow: "var(--admin-shadow-sm)"
            }}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
          className="px-4 py-3 rounded-lg border text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-opacity-20"
          style={{ 
            borderColor: "var(--admin-border)", 
            background: "var(--admin-bg-card)",
            boxShadow: "var(--admin-shadow-sm)"
          }}
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <select
          value={planFilter}
          onChange={(e) => { setPlanFilter(e.target.value); setCurrentPage(1); }}
          className="px-4 py-3 rounded-lg border text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-opacity-20"
          style={{ 
            borderColor: "var(--admin-border)", 
            background: "var(--admin-bg-card)",
            boxShadow: "var(--admin-shadow-sm)"
          }}
        >
          <option value="">All Plans</option>
          <option value="free">Free</option>
          <option value="base">Base</option>
          <option value="growth">Growth</option>
        </select>
      </div>

      {/* Content */}
      <div 
        className="rounded-xl border overflow-hidden"
        style={{ 
          background: "var(--admin-bg-card)", 
          borderColor: "var(--admin-border)",
          boxShadow: "var(--admin-shadow-md)" 
        }}
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-10 h-10 border-4 rounded-full animate-spin mb-4" style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }} />
            <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Loading vendors...</p>
          </div>
        ) : vendors.length > 0 ? (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr style={{ background: "var(--admin-bg)", borderBottom: "2px solid var(--admin-border)" }}>
                    <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Store</th>
                    <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Contact</th>
                    <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Subscription</th>
                    <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Financial</th>
                    <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Location</th>
                    <th className="text-left px-6 py-4 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Status</th>
                    <th className="text-right px-6 py-4 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vendors.map((vendor, index) => (
                    <tr 
                      key={vendor.id} 
                      className="transition-colors hover:bg-opacity-50"
                      style={{ 
                        borderTop: index > 0 ? "1px solid var(--admin-border)" : "none",
                        background: "transparent"
                      }}
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg flex items-center justify-center font-semibold text-sm" style={{ 
                            background: "var(--admin-secondary-light)",
                            color: "var(--admin-secondary)"
                          }}>
                            {vendor.store_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <Link 
                              href={`/dashboard/vendors/${vendor.id}`}
                              className="font-semibold hover:opacity-80 transition-opacity"
                              style={{ color: "var(--admin-text)" }}
                            >
                              {vendor.store_name}
                            </Link>
                            {vendor.business_name && (
                              <p className="text-sm mt-0.5" style={{ color: "var(--admin-text-muted)" }}>{vendor.business_name}</p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="space-y-1">
                          <p className="text-sm font-medium" style={{ color: "var(--admin-text)" }}>{vendor.email}</p>
                          <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>{vendor.phone}</p>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-col gap-2">
                          <SubscriptionPlanBadge plan={vendor.subscription_plan} endDate={vendor.subscription_end_date} status={vendor.subscription_status} />
                          {vendor.subscription_end_date && (
                            <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                              {new Date(vendor.subscription_end_date) < new Date() ? "Expired" : `Expires ${new Date(vendor.subscription_end_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}
                            </p>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <FinancialBadge financial={financials[vendor.id] || null} />
                      </td>
                      <td className="px-6 py-5">
                        {vendor.city && vendor.state ? (
                          <div className="flex items-center gap-1.5 text-sm" style={{ color: "var(--admin-text)" }}>
                            <svg className="w-4 h-4" style={{ color: "var(--admin-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                            {vendor.city}, {vendor.state}
                          </div>
                        ) : (
                          <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>-</span>
                        )}
                      </td>
                      <td className="px-6 py-5">
                        <StatusBadge status={vendor.status} />
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/dashboard/vendors/${vendor.id}`}>
                            <ActionButton variant="ghost" className="hover:opacity-80">View</ActionButton>
                          </Link>
                          <Link href={`/dashboard/vendors/${vendor.id}?tab=orders`}>
                            <ActionButton variant="primary" className="hover:opacity-90">Settle</ActionButton>
                          </Link>
                          <ActionButton 
                            variant={vendor.status === "active" ? "warning" : "success"}
                            onClick={() => toggleStatus(vendor.id, vendor.status, vendor.store_name)}
                            disabled={actionLoading === vendor.id}
                          >
                            {vendor.status === "active" ? "Suspend" : "Activate"}
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="lg:hidden space-y-3 p-4">
              {vendors.map((vendor) => (
                <div 
                  key={vendor.id} 
                  className="p-5 rounded-xl border transition-all hover:shadow-lg"
                  style={{ 
                    background: "var(--admin-bg-card)",
                    borderColor: "var(--admin-border)",
                    boxShadow: "var(--admin-shadow-sm)"
                  }}
                >
                  {/* Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-base flex-shrink-0" style={{ 
                        background: "var(--admin-secondary-light)",
                        color: "var(--admin-secondary)"
                      }}>
                        {vendor.store_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <Link 
                          href={`/dashboard/vendors/${vendor.id}`}
                          className="font-semibold text-base hover:opacity-80 transition-opacity block truncate"
                          style={{ color: "var(--admin-text)" }}
                        >
                          {vendor.store_name}
                        </Link>
                        {vendor.business_name && (
                          <p className="text-sm mt-0.5 truncate" style={{ color: "var(--admin-text-muted)" }}>
                            {vendor.business_name}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 items-end flex-shrink-0">
                      <StatusBadge status={vendor.status} />
                      <SubscriptionPlanBadge plan={vendor.subscription_plan} endDate={vendor.subscription_end_date} status={vendor.subscription_status} />
                    </div>
                  </div>

                  {/* Financial Summary - Mobile */}
                  {financials[vendor.id] && financials[vendor.id].pending_orders_count > 0 && (
                    <div className="mb-4 p-4 rounded-lg border-2" style={{ 
                      background: financials[vendor.id].net_amount > 0 ? "var(--admin-warning-light)" : "var(--admin-info-light)",
                      borderColor: financials[vendor.id].net_amount > 0 ? "var(--admin-warning)" : "var(--admin-info)",
                      boxShadow: "var(--admin-shadow-sm)"
                    }}>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold" style={{ 
                          color: financials[vendor.id].net_amount > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                        }}>
                          {financials[vendor.id].net_amount > 0 ? "Vendor Owes" : "Admin Owes"}
                        </span>
                        <span className="text-xs px-2 py-1 rounded-full" style={{ 
                          background: financials[vendor.id].net_amount > 0 ? "rgba(245, 158, 11, 0.2)" : "rgba(59, 130, 246, 0.2)",
                          color: financials[vendor.id].net_amount > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)"
                        }}>
                          {financials[vendor.id].pending_orders_count} order{financials[vendor.id].pending_orders_count !== 1 ? "s" : ""}
                        </span>
                      </div>
                      <p className="text-2xl font-bold" style={{ 
                        color: financials[vendor.id].net_amount > 0 ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" 
                      }}>
                        {financials[vendor.id].net_amount > 0 ? "+" : ""}₹{Math.abs(financials[vendor.id].net_amount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                    </div>
                  )}

                  {/* Contact Info */}
                  <div className="mb-4 space-y-2 text-sm">
                    <div className="flex items-center gap-2" style={{ color: "var(--admin-text-muted)" }}>
                      <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <span className="truncate">{vendor.email}</span>
                    </div>
                    <div className="flex items-center gap-2" style={{ color: "var(--admin-text-muted)" }}>
                      <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      <span>{vendor.phone}</span>
                    </div>
                    {vendor.city && vendor.state && (
                      <div className="flex items-center gap-2" style={{ color: "var(--admin-text-muted)" }}>
                        <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>{vendor.city}, {vendor.state}</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="grid grid-cols-2 gap-2 pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
                    <Link href={`/dashboard/vendors/${vendor.id}?tab=orders`} className="col-span-2">
                      <ActionButton variant="primary" className="w-full justify-center gap-2 hover:opacity-90">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                        View & Settle
                      </ActionButton>
                    </Link>
                    <ActionButton 
                      variant={vendor.status === "active" ? "warning" : "success"}
                      onClick={() => toggleStatus(vendor.id, vendor.status, vendor.store_name)}
                      disabled={actionLoading === vendor.id}
                      className="w-full"
                    >
                      {vendor.status === "active" ? "Suspend" : "Activate"}
                    </ActionButton>
                    <ActionButton 
                      variant="danger"
                      onClick={() => deleteVendor(vendor.id, vendor.store_name)}
                      disabled={actionLoading === vendor.id}
                      className="w-full"
                    >
                      Delete
                    </ActionButton>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t" style={{ 
                borderColor: "var(--admin-border)",
                background: "var(--admin-bg)"
              }}>
                <div className="text-sm font-medium" style={{ color: "var(--admin-text-muted)" }}>
                  Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} to {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount} vendors
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-4 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-80 flex items-center gap-1.5"
                    style={{ 
                      border: "1px solid var(--admin-border)",
                      background: currentPage === 1 ? "var(--admin-bg)" : "var(--admin-bg-card)",
                      color: "var(--admin-text)",
                      boxShadow: currentPage === 1 ? "none" : "var(--admin-shadow-sm)"
                    }}
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                    Previous
                  </button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum: number;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
                            currentPage === pageNum ? "" : "hover:opacity-80"
                          }`}
                          style={{
                            background: currentPage === pageNum ? "var(--admin-secondary)" : "transparent",
                            color: currentPage === pageNum ? "white" : "var(--admin-text)",
                            border: currentPage === pageNum ? "none" : "1px solid var(--admin-border)",
                            boxShadow: currentPage === pageNum ? "var(--admin-shadow-sm)" : "none",
                          }}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-4 py-2 rounded-lg text-sm font-medium transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-80 flex items-center gap-1.5"
                    style={{ 
                      border: "1px solid var(--admin-border)",
                      background: currentPage === totalPages ? "var(--admin-bg)" : "var(--admin-bg-card)",
                      color: "var(--admin-text)",
                      boxShadow: currentPage === totalPages ? "none" : "var(--admin-shadow-sm)"
                    }}
                  >
                    Next
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="py-20 text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full mb-4" style={{ background: "var(--admin-bg)" }}>
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: "var(--admin-text-muted)" }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <p className="text-lg font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
              {search || statusFilter || planFilter ? "No vendors found" : "No vendors yet"}
            </p>
            <p className="text-sm mb-6" style={{ color: "var(--admin-text-muted)" }}>
              {search || statusFilter || planFilter 
                ? "Try adjusting your search or filters" 
                : "Get started by adding your first vendor"}
            </p>
            {!search && !statusFilter && !planFilter && (
              <Link 
                href="/dashboard/vendors/new" 
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-white font-semibold transition-all hover:opacity-90 shadow-md"
                style={{ background: "var(--admin-secondary)", boxShadow: "var(--admin-shadow-md)" }}
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                Add Your First Vendor
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
