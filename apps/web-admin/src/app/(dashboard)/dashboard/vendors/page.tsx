/**
 * Vendors List Page
 * Responsive with mobile card view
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
    primary: { bg: "var(--admin-secondary)", color: "#fff", border: "none" },
    success: { bg: "var(--admin-success)", color: "#fff", border: "none" },
    warning: { bg: "var(--admin-warning)", color: "#fff", border: "none" },
    danger: { bg: "transparent", color: "var(--admin-error)", border: "1px solid var(--admin-error)" },
    ghost: { bg: "transparent", color: "var(--admin-text)", border: "1px solid var(--admin-border)" },
  };
  const style = styles[variant];

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-3 py-1.5 rounded-md text-xs font-medium transition-opacity disabled:opacity-50 ${className}`}
      style={{ background: style.bg, color: style.color, border: style.border }}
    >
      {children}
    </button>
  );
}

const ITEMS_PER_PAGE = 10;

export default function VendorsPage() {
  const [vendors, setVendors] = React.useState<Vendor[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [actionLoading, setActionLoading] = React.useState<string | null>(null);
  
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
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
  }, [currentPage, statusFilter]);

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
      if (search.trim()) {
        query = query.or(`store_name.ilike.%${search}%,business_name.ilike.%${search}%,email.ilike.%${search}%`);
      }

      const from = (currentPage - 1) * ITEMS_PER_PAGE;
      query = query.range(from, from + ITEMS_PER_PAGE - 1);

      const { data, count } = await query;
      setVendors(data || []);
      setTotalCount(count || 0);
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
          <h1 className="text-xl md:text-2xl font-bold" style={{ color: "var(--admin-text)" }}>Vendors</h1>
          <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
            {totalCount} total vendors
          </p>
        </div>
        <Link
          href="/dashboard/vendors/new"
          className="px-4 py-2.5 rounded-lg font-medium text-white inline-flex items-center justify-center gap-2"
          style={{ background: "var(--admin-secondary)" }}
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Vendor
        </Link>
      </div>

      {/* Search & Filter */}
      <div 
        className="flex flex-col sm:flex-row gap-3 mb-6 p-4 rounded-xl"
        style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
      >
        <div className="flex-1 relative">
          <svg className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2" fill="none" viewBox="0 0 24 24" stroke="var(--admin-text-muted)">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            placeholder="Search vendors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border outline-none text-sm"
            style={{ borderColor: "var(--admin-border)" }}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
          className="px-4 py-2.5 rounded-lg border outline-none text-sm"
          style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}
        >
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {/* Content */}
      <div 
        className="rounded-xl overflow-hidden"
        style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
      >
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-4 rounded-full animate-spin" style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }} />
          </div>
        ) : vendors.length > 0 ? (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead style={{ background: "var(--admin-bg)" }}>
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--admin-text-muted)" }}>Store</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--admin-text-muted)" }}>Contact</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--admin-text-muted)" }}>Location</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--admin-text-muted)" }}>Status</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold uppercase" style={{ color: "var(--admin-text-muted)" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {vendors.map((vendor) => (
                    <tr key={vendor.id} style={{ borderTop: "1px solid var(--admin-border)" }}>
                      <td className="px-4 py-4">
                        <p className="font-medium" style={{ color: "var(--admin-text)" }}>{vendor.store_name}</p>
                        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>{vendor.business_name}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm" style={{ color: "var(--admin-text)" }}>{vendor.email}</p>
                        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>{vendor.phone}</p>
                      </td>
                      <td className="px-4 py-4 text-sm" style={{ color: "var(--admin-text)" }}>
                        {vendor.city && vendor.state ? `${vendor.city}, ${vendor.state}` : "-"}
                      </td>
                      <td className="px-4 py-4"><StatusBadge status={vendor.status} /></td>
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link href={`/dashboard/vendors/${vendor.id}`}><ActionButton variant="ghost">Edit</ActionButton></Link>
                          <ActionButton 
                            variant={vendor.status === "active" ? "warning" : "success"}
                            onClick={() => toggleStatus(vendor.id, vendor.status, vendor.store_name)}
                            disabled={actionLoading === vendor.id}
                          >
                            {vendor.status === "active" ? "Suspend" : "Activate"}
                          </ActionButton>
                          <ActionButton 
                            variant="danger"
                            onClick={() => deleteVendor(vendor.id, vendor.store_name)}
                            disabled={actionLoading === vendor.id}
                          >
                            Delete
                          </ActionButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card View */}
            <div className="md:hidden divide-y" style={{ borderColor: "var(--admin-border)" }}>
              {vendors.map((vendor) => (
                <div key={vendor.id} className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-medium" style={{ color: "var(--admin-text)" }}>{vendor.store_name}</p>
                      <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>{vendor.business_name}</p>
                    </div>
                    <StatusBadge status={vendor.status} />
                  </div>
                  <div className="text-sm mb-3 space-y-1" style={{ color: "var(--admin-text-muted)" }}>
                    <p>{vendor.email}</p>
                    <p>{vendor.phone}</p>
                    {vendor.city && vendor.state && <p>{vendor.city}, {vendor.state}</p>}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link href={`/dashboard/vendors/${vendor.id}`} className="flex-1">
                      <ActionButton variant="ghost" className="w-full">Edit</ActionButton>
                    </Link>
                    <ActionButton 
                      variant={vendor.status === "active" ? "warning" : "success"}
                      onClick={() => toggleStatus(vendor.id, vendor.status, vendor.store_name)}
                      disabled={actionLoading === vendor.id}
                      className="flex-1"
                    >
                      {vendor.status === "active" ? "Suspend" : "Activate"}
                    </ActionButton>
                    <ActionButton 
                      variant="danger"
                      onClick={() => deleteVendor(vendor.id, vendor.store_name)}
                      disabled={actionLoading === vendor.id}
                      className="flex-1"
                    >
                      Delete
                    </ActionButton>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3" style={{ borderTop: "1px solid var(--admin-border)" }}>
                <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                  {currentPage}/{totalPages}
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 py-1.5 rounded text-sm disabled:opacity-40"
                    style={{ border: "1px solid var(--admin-border)" }}
                  >
                    ←
                  </button>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="px-3 py-1.5 rounded text-sm disabled:opacity-40"
                    style={{ border: "1px solid var(--admin-border)" }}
                  >
                    →
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="py-16 text-center">
            <svg className="w-12 h-12 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="var(--admin-text-muted)">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <p className="font-medium mb-1" style={{ color: "var(--admin-text)" }}>
              {search || statusFilter ? "No vendors found" : "No vendors yet"}
            </p>
            <p className="text-sm mb-4" style={{ color: "var(--admin-text-muted)" }}>
              {search || statusFilter ? "Try different filters" : "Create your first vendor"}
            </p>
            {!search && !statusFilter && (
              <Link href="/dashboard/vendors/new" className="px-4 py-2 rounded-lg text-white font-medium" style={{ background: "var(--admin-secondary)" }}>
                + Add Vendor
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
