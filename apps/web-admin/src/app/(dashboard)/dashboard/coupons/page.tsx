"use client";

import React, { useState, useEffect } from "react";
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit, 
  RefreshCcw, 
  Ticket, 
  Tag, 
  AlertCircle,
  CheckCircle2,
  X,
  Sparkles
} from "lucide-react";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import SampleSetupGuideDialog from "@/components/promotions/sample-setup-guide-dialog";

interface Coupon {
  id: string;
  name?: string;
  code: string;
  discount_type: "percentage" | "fixed_amount" | "free_shipping";
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  max_uses_per_user: number;
  total_max_uses: number | null;
  usage_count: number;
  is_active: boolean;
  starts_at: string;
  expires_at: string | null;
  applicable_product_ids?: string[];
  applicable_category_ids?: string[];
  applicable_vendor_ids?: string[];
  created_at: string;
}

type TargetTab = "vendor" | "category" | "product";

export default function CouponsPage() {
  const [loading, setLoading] = useState(true);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [saving, setSaving] = useState(false);
  const [activeWheelCouponIds, setActiveWheelCouponIds] = useState<Set<string>>(new Set());

  // Dropdown state
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [vendorSearch, setVendorSearch] = useState("");
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedVendors, setSelectedVendors] = useState<string[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(false);
  const [vendorsLoading, setVendorsLoading] = useState(false);
  const [targetTab, setTargetTab] = useState<TargetTab>("vendor");

  const supabase = createBrowserClient();

  useEffect(() => {
    fetchCoupons();
    fetchProducts();
    fetchCategories();
    fetchVendors();
  }, []);

  // Initialize dropdown selections when modal opens or editing coupon changes
  useEffect(() => {
    if (showModal && editingCoupon) {
      setSelectedProducts(editingCoupon.applicable_product_ids || []);
      setSelectedCategories(editingCoupon.applicable_category_ids || []);
      setSelectedVendors(editingCoupon.applicable_vendor_ids || []);
      if ((editingCoupon.applicable_vendor_ids || []).length > 0) {
        setTargetTab("vendor");
      } else if ((editingCoupon.applicable_category_ids || []).length > 0) {
        setTargetTab("category");
      } else if ((editingCoupon.applicable_product_ids || []).length > 0) {
        setTargetTab("product");
      } else {
        setTargetTab("vendor");
      }
    } else if (showModal && !editingCoupon) {
      setSelectedProducts([]);
      setSelectedCategories([]);
      setSelectedVendors([]);
      setTargetTab("vendor");
    }
  }, [showModal, editingCoupon]);

  const clearSelectionsExcept = (tab: TargetTab) => {
    if (tab !== "vendor") setSelectedVendors([]);
    if (tab !== "category") setSelectedCategories([]);
    if (tab !== "product") setSelectedProducts([]);
  };

  const handleTabChange = (nextTab: TargetTab) => {
    if (nextTab === targetTab) return;

    const hasCurrentSelections =
      (targetTab === "vendor" && selectedVendors.length > 0) ||
      (targetTab === "category" && selectedCategories.length > 0) ||
      (targetTab === "product" && selectedProducts.length > 0);

    if (hasCurrentSelections) {
      const confirmed = window.confirm(
        "Switching target type will clear current selections for this coupon. Continue?"
      );
      if (!confirmed) return;
      clearSelectionsExcept(nextTab);
      toast.warning("Previous selections were cleared after changing target type.");
    }

    setTargetTab(nextTab);
  };

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch("/api/coupons");
      const data = await response.json();

      if (data.error) throw new Error(data.error);
      setCoupons(data.coupons || []);
      if (data.warning) {
        toast.warning(data.warning);
      }

      const spinResponse = await fetch("/api/spin-wheel");
      if (spinResponse.ok) {
        const spinData = await spinResponse.json();
        const usedIds = new Set<string>(
          (spinData?.slices || [])
            .filter((slice: any) => slice?.result_type === "coupon" && !!slice?.coupon_id)
            .map((slice: any) => slice.coupon_id as string)
        );
        setActiveWheelCouponIds(usedIds);
      }
    } catch (error: any) {
      toast.error("Failed to load coupons", { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const fetchProducts = async () => {
    try {
      setProductsLoading(true);
      const response = await fetch("/api/products?limit=100");
      const data = await response.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error("Failed to fetch products", error);
    } finally {
      setProductsLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      setCategoriesLoading(true);
      const response = await fetch("/api/categories?limit=100");
      const data = await response.json();
      setCategories(data.categories || []);
    } catch (error) {
      console.error("Failed to fetch categories", error);
    } finally {
      setCategoriesLoading(false);
    }
  };

  const fetchVendors = async () => {
    try {
      setVendorsLoading(true);
      const response = await fetch("/api/vendors?limit=100");
      const data = await response.json();
      setVendors(data.vendors || []);
    } catch (error) {
      console.error("Failed to fetch vendors", error);
    } finally {
      setVendorsLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const payload = Object.fromEntries(formData.entries());

    // Clean up numeric values
    const cleanPayload = {
      ...payload,
      name: String(payload.name || "").trim(),
      discount_type: (payload.discount_type as string) as "percentage" | "fixed_amount" | "free_shipping",
      discount_value: Number(payload.discount_value),
      min_order_amount: Number(payload.min_order_amount) || 0,
      max_discount_amount: payload.max_discount_amount ? Number(payload.max_discount_amount) : null,
      max_uses_per_user: Number(payload.max_uses_per_user) || 1,
      total_max_uses: payload.total_max_uses ? Number(payload.total_max_uses) : null,
      is_active: payload.is_active === 'on',
      code: (payload.code as string).toUpperCase().trim(),
      applicable_product_ids: selectedProducts,
      applicable_category_ids: selectedCategories,
      applicable_vendor_ids: selectedVendors,
    };

    const warnings: string[] = [];
    if (!cleanPayload.name) warnings.push("Coupon name is required");
    if (cleanPayload.discount_value <= 0) warnings.push("Discount value must be greater than 0");
    if (cleanPayload.discount_type === "percentage" && cleanPayload.discount_value > 100) {
      warnings.push("Percentage discount cannot be more than 100");
    }
    if (cleanPayload.min_order_amount < 0) warnings.push("Minimum order amount cannot be negative");
    if (cleanPayload.total_max_uses !== null && cleanPayload.total_max_uses < 1) {
      warnings.push("Max total uses must be at least 1");
    }
    if (!cleanPayload.code.trim()) warnings.push("Coupon code is required");

    const activeTargetTypes = [
      cleanPayload.applicable_vendor_ids.length > 0,
      cleanPayload.applicable_category_ids.length > 0,
      cleanPayload.applicable_product_ids.length > 0,
    ].filter(Boolean).length;

    if (activeTargetTypes > 1) {
      warnings.push("Use only one targeting type: Vendor OR Category OR Product");
    }

    if (payload.expires_at) {
      const startAt = payload.starts_at ? new Date(String(payload.starts_at)) : new Date();
      const expiresAt = new Date(String(payload.expires_at));
      if (!Number.isNaN(expiresAt.getTime()) && expiresAt < startAt) {
        warnings.push("Expiry date must be after start date");
      }
    }

    if (
      editingCoupon &&
      activeWheelCouponIds.has(editingCoupon.id) &&
      cleanPayload.is_active === false
    ) {
      warnings.push("This coupon is linked to active wheel slices. Remove it from active campaign before disabling");
    }

    if (warnings.length > 0) {
      toast.error("Fix coupon validation errors", { description: warnings.join(" | ") });
      return;
    }

    setSaving(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const url = editingCoupon ? `/api/coupons/${editingCoupon.id}` : "/api/coupons";
      const method = editingCoupon ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(cleanPayload),
      });

      if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || "Failed to save");
      }
      
      toast.success(editingCoupon ? "Coupon updated" : "Coupon created");
      setShowModal(false);
      setEditingCoupon(null);
      fetchCoupons();
    } catch (error: any) {
      toast.error("Failed to save coupon", { description: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (activeWheelCouponIds.has(id)) {
      toast.warning("This coupon is linked to active wheel slices. Remove it from active campaign before deleting.");
      return;
    }
    if (!confirm("Are you sure you want to delete this coupon?")) return;

    try {
      const response = await fetch(`/api/coupons/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to delete");
      }
      toast.success("Coupon deleted");
      fetchCoupons();
    } catch (error: any) {
      toast.error("Delete failed", { description: error.message });
    }
  };

  const filteredCoupons = coupons.filter(c => 
    c.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading && coupons.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <RefreshCcw className="animate-spin h-8 w-8 text-[var(--admin-secondary)]" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Ticket className="text-[var(--admin-secondary)]" />
            Coupon Management
          </h1>
          <p className="text-[var(--admin-text-muted)] mt-1">
            Create and track promotional codes and rewards.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowGuide(true)}
            className="flex items-center gap-2 px-5 py-3 border border-[var(--admin-border)] bg-[var(--admin-bg-card)] rounded-2xl text-sm font-bold hover:bg-[var(--admin-bg-subtle)] transition-all"
          >
            <Sparkles size={18} /> Sample Setup Guide
          </button>

          <button 
            onClick={() => {
              setEditingCoupon(null);
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-6 py-3 bg-[var(--admin-secondary)] text-white rounded-2xl text-sm font-bold hover:opacity-90 transition-all shadow-lg shadow-[var(--admin-secondary)]/20"
          >
            <Plus size={20} /> Create New Coupon
          </button>
        </div>
      </div>

      {/* Stats/Summary Row could go here */}

      {/* Main Content */}
      <div className="bg-[var(--admin-bg-card)] rounded-3xl border border-[var(--admin-border)] overflow-hidden shadow-sm">
        <div className="p-6 border-b border-[var(--admin-border)] flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[var(--admin-bg-subtle)]">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--admin-text-muted)]" />
            <input 
              placeholder="Search by code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-2.5 bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)] transition-all text-sm"
            />
          </div>
          <div className="flex items-center gap-2 text-sm text-[var(--admin-text-muted)]">
            <span className="font-bold text-[var(--admin-text)]">{filteredCoupons.length}</span> coupons found
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-[var(--admin-bg)] text-[var(--admin-text-muted)] text-[10px] uppercase font-bold tracking-widest border-b border-[var(--admin-border)]">
                <th className="px-6 py-4">Coupon Detail</th>
                <th className="px-6 py-4">Discount</th>
                <th className="px-6 py-4">Usage</th>
                <th className="px-6 py-4">Validity</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-3 text-[var(--admin-text-muted)]">
                      <Tag size={48} className="opacity-10" />
                      <p>No coupons found. Create your first one!</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((coupon) => (
                  <tr key={coupon.id} className="hover:bg-[var(--admin-bg)] transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-lg text-[var(--admin-secondary)]">{coupon.code}</span>
                        {coupon.name ? (
                          <span className="text-xs text-[var(--admin-text-muted)] mt-0.5">{coupon.name}</span>
                        ) : null}
                        {activeWheelCouponIds.has(coupon.id) ? (
                          <span className="mt-2 inline-flex w-fit items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 uppercase tracking-wider">
                            Active Wheel Linked
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-bold">
                          {coupon.discount_type === 'percentage' ? `${coupon.discount_value}%` : `₹${coupon.discount_value}`}
                        </span>
                        <span className="text-[10px] text-[var(--admin-text-muted)] bg-[var(--admin-bg-subtle)] px-2 py-0.5 rounded-full w-fit mt-1">
                          {coupon.discount_type === 'percentage' ? 'PERCENTAGE OFF' : 'FIXED AMOUNT'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="text-sm">
                          <span className="font-bold">{coupon.usage_count}</span>
                          <span className="text-[var(--admin-text-muted)]"> / {coupon.total_max_uses || '∞'} uses</span>
                        </div>
                        {coupon.total_max_uses && (
                          <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-[var(--admin-secondary)]" 
                              style={{ width: `${(coupon.usage_count / coupon.total_max_uses) * 100}%` }}
                            />
                          </div>
                        )}
                        <span className="text-[10px] text-[var(--admin-text-muted)] mt-1">
                           Min Order: ₹{coupon.min_order_amount}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                         <span className="text-xs">{new Date(coupon.starts_at).toLocaleDateString()}</span>
                         <span className="text-[10px] text-[var(--admin-text-muted)]">to</span>
                         <span className={`text-xs ${coupon.expires_at && new Date(coupon.expires_at) < new Date() ? 'text-red-500 font-bold' : ''}`}>
                            {coupon.expires_at ? new Date(coupon.expires_at).toLocaleDateString() : 'No expiry'}
                         </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {coupon.is_active ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-50 text-green-600 border border-green-100 uppercase tracking-wider">
                          <CheckCircle2 size={10} /> Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-gray-50 text-gray-400 border border-gray-100 uppercase tracking-wider">
                          <AlertCircle size={10} /> Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => {
                            setEditingCoupon(coupon);
                            setShowModal(true);
                          }}
                          className="p-2 text-[var(--admin-secondary)] hover:bg-[var(--admin-secondary-light)] rounded-lg transition-all"
                        >
                          <Edit size={16} />
                        </button>
                        <button 
                          onClick={() => handleDelete(coupon.id)}
                          className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative w-full max-w-2xl max-h-[92vh] sm:max-h-[90vh] bg-[var(--admin-bg-card)] rounded-3xl border border-[var(--admin-border)] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 flex flex-col">
            <div className="p-4 sm:p-6 border-b border-[var(--admin-border)] flex items-center justify-between bg-[var(--admin-bg-subtle)] shrink-0">
              <h2 className="text-lg sm:text-xl font-bold flex items-center gap-2">
                {editingCoupon ? <Edit size={20} /> : <Plus size={20} />}
                {editingCoupon ? 'Edit Coupon' : 'Create New Coupon'}
              </h2>
              <button 
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-[var(--admin-border)] rounded-xl transition-all"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 sm:p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                <div>
                  <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Coupon Name</label>
                  <input 
                    name="name"
                    required
                    defaultValue={editingCoupon?.name || ""}
                    placeholder="Festival Offer"
                    className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[var(--admin-secondary)]"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Coupon Code</label>
                  <input 
                    name="code"
                    required
                    defaultValue={editingCoupon?.code}
                    placeholder="WINTER20"
                    className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[var(--admin-secondary)]"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Discount Type</label>
                  <select 
                    name="discount_type"
                    required
                    defaultValue={editingCoupon?.discount_type || 'percentage'}
                    className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed_amount">Fixed Amount (₹)</option>
                    <option value="free_shipping">Free Shipping</option>
                  </select>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Discount Value</label>
                  <input 
                    name="discount_value"
                    type="number"
                    required
                    defaultValue={editingCoupon?.discount_value}
                    className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Min Order Amount (₹)</label>
                  <input 
                    name="min_order_amount"
                    type="number"
                    placeholder="0 (Default: No minimum)"
                    defaultValue={editingCoupon?.min_order_amount ?? ""}
                    className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Max Total Uses</label>
                  <input 
                    name="total_max_uses"
                    type="number"
                    placeholder="Unlimited if empty"
                    defaultValue={editingCoupon?.total_max_uses || ""}
                    className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Max Uses Per User</label>
                  <input 
                    name="max_uses_per_user"
                    type="number"
                    min={1}
                    placeholder="1 (Default: Single use)"
                    defaultValue={editingCoupon?.max_uses_per_user ?? ""}
                    className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Max Discount Amount (₹)</label>
                  <input 
                    name="max_discount_amount"
                    type="number"
                    placeholder="No cap if empty"
                    defaultValue={editingCoupon?.max_discount_amount || ""}
                    className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Start Date</label>
                  <input 
                    name="starts_at"
                    type="date"
                    defaultValue={editingCoupon?.starts_at ? new Date(editingCoupon.starts_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]}
                    className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Expiry Date</label>
                  <input 
                    name="expires_at"
                    type="date"
                    defaultValue={editingCoupon?.expires_at ? new Date(editingCoupon.expires_at).toISOString().split('T')[0] : ""}
                    className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>

                <div className="md:col-span-2 rounded-2xl border border-[var(--admin-border)] p-3 sm:p-4 bg-[var(--admin-bg-subtle)]">
                  <div className="flex flex-wrap gap-2 mb-3">
                    <button
                      type="button"
                      onClick={() => handleTabChange("vendor")}
                      className={`px-3 py-2 rounded-lg text-xs font-bold ${targetTab === "vendor" ? "bg-[var(--admin-secondary)] text-white" : "bg-[var(--admin-bg)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]"}`}
                    >
                      Vendor Specific {selectedVendors.length > 0 ? `(${selectedVendors.length})` : ""}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTabChange("category")}
                      className={`px-3 py-2 rounded-lg text-xs font-bold ${targetTab === "category" ? "bg-[var(--admin-secondary)] text-white" : "bg-[var(--admin-bg)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]"}`}
                    >
                      Category Specific {selectedCategories.length > 0 ? `(${selectedCategories.length})` : ""}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTabChange("product")}
                      className={`px-3 py-2 rounded-lg text-xs font-bold ${targetTab === "product" ? "bg-[var(--admin-secondary)] text-white" : "bg-[var(--admin-bg)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]"}`}
                    >
                      Product Specific {selectedProducts.length > 0 ? `(${selectedProducts.length})` : ""}
                    </button>
                  </div>

                  <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-3">
                    Warning: Selecting one target type clears selections from other target types.
                  </div>

                  {targetTab === "vendor" && (
                    <div>
                      <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Applicable Vendors</label>
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Search vendors..."
                          value={vendorSearch}
                          onChange={(e) => setVendorSearch(e.target.value)}
                          className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[var(--admin-secondary)]"
                        />
                        <div className="h-40 overflow-y-auto bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl p-2 space-y-1">
                          {vendorsLoading ? (
                            <p className="text-xs text-[var(--admin-text-muted)] p-2">Loading vendors...</p>
                          ) : (
                            vendors
                              .filter((v) => (v.store_name || v.business_name || "").toLowerCase().includes(vendorSearch.toLowerCase()))
                              .map((vendor) => (
                                <label
                                  key={vendor.id}
                                  className="flex items-center gap-2 p-2 hover:bg-[var(--admin-border)] rounded-lg cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={selectedVendors.includes(vendor.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedVendors([...selectedVendors, vendor.id]);
                                      } else {
                                        setSelectedVendors(selectedVendors.filter((id) => id !== vendor.id));
                                      }
                                    }}
                                    className="w-4 h-4"
                                  />
                                  <span className="text-sm">{vendor.store_name || vendor.business_name}</span>
                                </label>
                              ))
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {targetTab === "category" && (
                    <div>
                      <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Applicable Categories</label>
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Search categories..."
                          value={categorySearch}
                          onChange={(e) => setCategorySearch(e.target.value)}
                          className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[var(--admin-secondary)]"
                        />
                        <div className="h-40 overflow-y-auto bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl p-2 space-y-1">
                          {categoriesLoading ? (
                            <p className="text-xs text-[var(--admin-text-muted)] p-2">Loading categories...</p>
                          ) : (
                            categories
                              .filter((c) => c.name.toLowerCase().includes(categorySearch.toLowerCase()))
                              .map((category) => (
                                <label
                                  key={category.id}
                                  className="flex items-center gap-2 p-2 hover:bg-[var(--admin-border)] rounded-lg cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={selectedCategories.includes(category.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedCategories([...selectedCategories, category.id]);
                                      } else {
                                        setSelectedCategories(selectedCategories.filter((id) => id !== category.id));
                                      }
                                    }}
                                    className="w-4 h-4"
                                  />
                                  <span className="text-sm">{category.name}</span>
                                </label>
                              ))
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {targetTab === "product" && (
                    <div>
                      <label className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)] block mb-1.5 ml-1">Applicable Products</label>
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="Search products..."
                          value={productSearch}
                          onChange={(e) => setProductSearch(e.target.value)}
                          className="w-full bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl px-4 py-2.5 text-sm focus:ring-2 focus:ring-[var(--admin-secondary)]"
                        />
                        <div className="h-40 overflow-y-auto bg-[var(--admin-bg)] border border-[var(--admin-border)] rounded-xl p-2 space-y-1">
                          {productsLoading ? (
                            <p className="text-xs text-[var(--admin-text-muted)] p-2">Loading products...</p>
                          ) : (
                            products
                              .filter((p) => p.name.toLowerCase().includes(productSearch.toLowerCase()))
                              .map((product) => (
                                <label
                                  key={product.id}
                                  className="flex items-center gap-2 p-2 hover:bg-[var(--admin-border)] rounded-lg cursor-pointer"
                                >
                                  <input
                                    type="checkbox"
                                    checked={selectedProducts.includes(product.id)}
                                    onChange={(e) => {
                                      if (e.target.checked) {
                                        setSelectedProducts([...selectedProducts, product.id]);
                                      } else {
                                        setSelectedProducts(selectedProducts.filter((id) => id !== product.id));
                                      }
                                    }}
                                    className="w-4 h-4"
                                  />
                                  <span className="text-sm">{product.name}</span>
                                </label>
                              ))
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 flex items-center justify-between pt-6 border-t border-[var(--admin-border)]">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input 
                    name="is_active"
                    type="checkbox"
                    defaultChecked={editingCoupon ? editingCoupon.is_active : true}
                    className="w-5 h-5 rounded border-[var(--admin-border)] text-[var(--admin-secondary)] focus:ring-[var(--admin-secondary)]"
                  />
                  <span className="font-bold text-sm">Active & Viewable</span>
                </label>

                <div className="flex items-center gap-3">
                  <button 
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="px-6 py-2.5 text-sm font-bold text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-8 py-2.5 bg-[var(--admin-secondary)] text-white rounded-xl text-sm font-bold hover:opacity-90 disabled:opacity-50 transition-all shadow-lg"
                  >
                    {saving ? <RefreshCcw className="animate-spin" size={16} /> : null}
                    {editingCoupon ? 'Update Coupon' : 'Create Coupon'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <SampleSetupGuideDialog open={showGuide} onClose={() => setShowGuide(false)} />
    </div>
  );
}
