/**
 * Vendors List Page
 * Clean, professional layout with search, filters, and financial summary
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

function parseFinancialResponse(data: any): VendorFinancial {
  return {
    vendor_owes: data?.pending?.vendor_owes ?? 0,
    admin_owes: data?.pending?.admin_owes ?? 0,
    net_amount: data?.pending?.net_amount ?? 0,
    pending_orders_count: data?.pending?.orders_count ?? 0,
  };
}

function StatusBadge({ status }: { status: string }) {
  const isActive = status === "active";
  return (
    <span
      className="px-2.5 py-1 rounded-full text-xs font-medium"
      style={{
        background: isActive ? "var(--admin-success-light)" : "var(--admin-error-light)",
        color: isActive ? "var(--admin-success-dark)" : "var(--admin-error-dark)",
      }}
    >
      {isActive ? "Active" : "Suspended"}
    </span>
  );
}

function PlanBadge({ plan }: { plan?: string }) {
  if (!plan) return null;
  const label = plan === "free" ? "Free" : plan === "base" ? "Base" : plan === "growth" ? "Growth" : plan;
  return (
    <span className="px-2 py-0.5 rounded text-xs font-medium" style={{ color: "var(--admin-text-muted)", background: "var(--admin-bg)" }}>
      {label}
    </span>
  );
}

function FinancialBadge({ financial }: { financial: VendorFinancial | null }) {
  if (!financial || financial.pending_orders_count === 0) {
    return <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>—</span>;
  }
  const isVendorOwes = financial.net_amount > 0;
  const amount = Math.abs(financial.net_amount);
  return (
    <div className="flex flex-col">
      <span className="font-semibold" style={{ color: "var(--admin-text)" }}>
        Rs {amount.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
      </span>
      <span className="text-xs" style={{ color: isVendorOwes ? "var(--admin-warning-dark)" : "var(--admin-info-dark)" }}>
        {isVendorOwes ? "Vendor owes" : "Admin owes"} · {financial.pending_orders_count} pending
      </span>
    </div>
  );
}

function Btn({ variant, onClick, disabled, children, href, className = "" }: {
  variant: "primary" | "ghost" | "warning" | "danger" | "success";
  onClick?: () => void;
  disabled?: boolean;
  children: React.ReactNode;
  href?: string;
  className?: string;
}) {
  const base = "inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed";
  const styles: Record<string, string> = {
    primary: "bg-[var(--admin-secondary)] text-white hover:opacity-90",
    ghost: "border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-bg-hover)]",
    warning: "bg-[var(--admin-warning)] text-white hover:opacity-90",
    danger: "border border-[var(--admin-error)] text-[var(--admin-error)] hover:bg-[var(--admin-error-light)]",
    success: "bg-[var(--admin-success)] text-white hover:opacity-90",
  };
  const el = href ? (
    <Link href={href} className={`${base} ${styles[variant]} ${className}`}>
      {children}
    </Link>
  ) : (
    <button onClick={onClick} disabled={disabled} className={`${base} ${styles[variant]} ${className}`}>
      {children}
    </button>
  );
  return el;
}

const ITEMS_PER_PAGE = 12;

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
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    const { data: { session } } = await supabase.auth.getSession();
    if (userError || !user) return null;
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
              const raw = await response.json();
              return { vendorId: vendor.id, financial: parseFinancialResponse(raw) };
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>Vendors</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--admin-text-muted)" }}>
            {totalCount} vendor{totalCount !== 1 ? "s" : ""}
          </p>
        </div>
        <Link
          href="/dashboard/vendors/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-white transition-all hover:opacity-90 w-fit"
          style={{ background: "var(--admin-secondary)" }}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          Add Vendor
        </Link>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="flex-1 relative">
          <svg className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: "var(--admin-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search store, email, business..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)] focus:ring-opacity-30"
            style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)] focus:ring-opacity-30"
            style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
          >
            <option value="">All status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <select
            value={planFilter}
            onChange={(e) => { setPlanFilter(e.target.value); setCurrentPage(1); }}
            className="px-3 py-2.5 rounded-lg border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)] focus:ring-opacity-30"
            style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
          >
            <option value="">All plans</option>
            <option value="free">Free</option>
            <option value="base">Base</option>
            <option value="growth">Growth</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border overflow-hidden" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="w-8 h-8 border-2 rounded-full animate-spin mb-3" style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }} />
            <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>Loading...</p>
          </div>
        ) : vendors.length > 0 ? (
          <>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
                    <th className="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Store</th>
                    <th className="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Contact</th>
                    <th className="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Plan</th>
                    <th className="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Pending</th>
                    <th className="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Location</th>
                    <th className="text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Status</th>
                    <th className="text-right px-5 py-3.5 text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vendors.map((vendor, i) => (
                    <tr
                      key={vendor.id}
                      className="hover:bg-[var(--admin-bg-hover)] transition-colors"
                      style={{ borderTop: i > 0 ? "1px solid var(--admin-border)" : "none" }}
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg flex items-center justify-center font-semibold text-sm shrink-0" style={{ background: "var(--admin-secondary-light)", color: "var(--admin-secondary)" }}>
                            {vendor.store_name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <Link href={`/dashboard/vendors/${vendor.id}`} className="font-semibold hover:underline" style={{ color: "var(--admin-text)" }}>
                              {vendor.store_name}
                            </Link>
                            {vendor.business_name && <p className="text-xs mt-0.5" style={{ color: "var(--admin-text-muted)" }}>{vendor.business_name}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm" style={{ color: "var(--admin-text)" }}>{vendor.email}</p>
                        {vendor.phone && <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>{vendor.phone}</p>}
                      </td>
                      <td className="px-5 py-4"><PlanBadge plan={vendor.subscription_plan} /></td>
                      <td className="px-5 py-4"><FinancialBadge financial={financials[vendor.id] || null} /></td>
                      <td className="px-5 py-4">
                        <span className="text-sm" style={{ color: vendor.city && vendor.state ? "var(--admin-text)" : "var(--admin-text-muted)" }}>
                          {vendor.city && vendor.state ? `${vendor.city}, ${vendor.state}` : "—"}
                        </span>
                      </td>
                      <td className="px-5 py-4"><StatusBadge status={vendor.status} /></td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Btn variant="ghost" href={`/dashboard/vendors/${vendor.id}`}>View</Btn>
                          <Btn variant="primary" href={`/dashboard/vendors/${vendor.id}?tab=orders`}>Orders</Btn>
                          <Btn
                            variant={vendor.status === "active" ? "warning" : "success"}
                            onClick={() => toggleStatus(vendor.id, vendor.status, vendor.store_name)}
                            disabled={actionLoading === vendor.id}
                          >
                            {vendor.status === "active" ? "Suspend" : "Activate"}
                          </Btn>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="lg:hidden divide-y" style={{ borderColor: "var(--admin-border)" }}>
              {vendors.map((vendor) => (
                <div key={vendor.id} className="p-4">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center font-semibold text-sm shrink-0" style={{ background: "var(--admin-secondary-light)", color: "var(--admin-secondary)" }}>
                        {vendor.store_name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <Link href={`/dashboard/vendors/${vendor.id}`} className="font-semibold hover:underline block truncate" style={{ color: "var(--admin-text)" }}>
                          {vendor.store_name}
                        </Link>
                        <p className="text-xs truncate mt-0.5" style={{ color: "var(--admin-text-muted)" }}>{vendor.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <PlanBadge plan={vendor.subscription_plan} />
                      <StatusBadge status={vendor.status} />
                    </div>
                  </div>
                  {financials[vendor.id]?.pending_orders_count > 0 && (
                    <p className="text-xs mb-3" style={{ color: "var(--admin-text-muted)" }}>
                      Pending: Rs {Math.abs(financials[vendor.id].net_amount).toLocaleString("en-IN", { minimumFractionDigits: 0 })} ({financials[vendor.id].pending_orders_count} order{financials[vendor.id].pending_orders_count !== 1 ? "s" : ""})
                    </p>
                  )}
                  <div className="flex gap-2 flex-wrap">
                    <Btn variant="ghost" href={`/dashboard/vendors/${vendor.id}`}>View</Btn>
                    <Btn variant="primary" href={`/dashboard/vendors/${vendor.id}?tab=orders`}>Orders</Btn>
                    <Btn variant={vendor.status === "active" ? "warning" : "success"} onClick={() => toggleStatus(vendor.id, vendor.status, vendor.store_name)} disabled={actionLoading === vendor.id}>
                      {vendor.status === "active" ? "Suspend" : "Activate"}
                    </Btn>
                    <Btn variant="danger" onClick={() => deleteVendor(vendor.id, vendor.store_name)} disabled={actionLoading === vendor.id}>Delete</Btn>
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
                <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                  {((currentPage - 1) * ITEMS_PER_PAGE) + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} of {totalCount}
                </p>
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
          <div className="py-16 text-center">
            <p className="text-base font-medium" style={{ color: "var(--admin-text)" }}>
              {search || statusFilter || planFilter ? "No vendors match your filters" : "No vendors yet"}
            </p>
            <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
              {search || statusFilter || planFilter ? "Try different search or filters" : "Add your first vendor to get started"}
            </p>
            {!search && !statusFilter && !planFilter && (
              <Link href="/dashboard/vendors/new" className="inline-flex items-center gap-2 mt-4 px-5 py-2.5 rounded-lg font-medium text-white" style={{ background: "var(--admin-secondary)" }}>
                Add Vendor
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
