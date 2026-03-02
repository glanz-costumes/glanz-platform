/**
 * Admin Products List Page
 * View all products across vendors with filters and pagination
 */

"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";

interface Product {
  id: string;
  name: string;
  base_price: number;
  total_stock: number | null;
  is_active: boolean;
  primary_image_url: string | null;
  image_urls?: string[] | null;
  colors?: Array<{
    images: Array<{ image_url: string }>;
  }>;
  vendor: { id: string; store_name: string; email: string } | null;
  category: { id: string; name: string } | null;
  variants: Array<{ stock_quantity: number; color_id: string | null }>;
  low_stock_threshold?: number | null;
}

interface Vendor {
  id: string;
  store_name: string;
}

interface Category {
  id: string;
  name: string;
}

const ITEMS_PER_PAGE = 20;

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function StockIndicator({ product }: { product: Product }) {
  const stock = product.total_stock ?? 0;
  const isOutOfStock = stock === 0;
  const isLowStock = !isOutOfStock && stock !== null && stock <= (product.low_stock_threshold || 5);

  if (isOutOfStock) {
    return (
      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 border border-red-200 uppercase">
        Out of stock
      </span>
    );
  }

  if (isLowStock) {
    return (
      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
        Low stock ({stock})
      </span>
    );
  }

  return <span className="text-sm font-medium">{stock}</span>;
}

export default function AdminProductsPage() {
  const [products, setProducts] = React.useState<Product[]>([]);
  const [vendors, setVendors] = React.useState<Vendor[]>([]);
  const [categories, setCategories] = React.useState<Category[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [total, setTotal] = React.useState(0);
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(0);
  const [vendorFilter, setVendorFilter] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");

  React.useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const getToken = async () => {
    const supabase = createBrowserClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    const { data: { session } } = await supabase.auth.getSession();
    if (userError || !user) return null;
    return session?.access_token ?? null;
  };

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = await getToken();
      if (!token) return;
      try {
        const res = await fetch(
          `/api/vendors?limit=1000`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.ok && !cancelled) {
          const data = await res.json();
          setVendors(data.vendors || []);
        }
      } catch (e) {
        console.error("Vendors fetch:", e);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = await getToken();
      if (!token) return;
      try {
        const res = await fetch(
          `/api/categories`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.ok && !cancelled) {
          const data = await res.json();
          setCategories(Array.isArray(data) ? data : data.categories || []);
        }
      } catch (e) {
        console.error("Categories fetch:", e);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    (async () => {
      const token = await getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(ITEMS_PER_PAGE),
        });
        if (vendorFilter) params.set("vendorId", vendorFilter);
        if (categoryFilter) params.set("categoryId", categoryFilter);
        if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
        const res = await fetch(`/api/products?${params}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || "Failed to fetch products");
        }
        const data = await res.json();
        if (!cancelled) {
          setProducts(data.products || []);
          setTotal(data.total ?? 0);
          setTotalPages(data.totalPages ?? 0);
        }
      } catch (e: any) {
        if (!cancelled) toast.error(e.message || "Failed to load products");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [page, vendorFilter, categoryFilter, debouncedSearch]);

  return (
    <div className="p-6" style={{ color: "var(--admin-text)" }}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold mb-2">Products</h1>
        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
          View all products across vendors. Filter by vendor, category, or search.
        </p>
      </div>

      <div className="mb-6 p-4 rounded-lg border flex flex-wrap gap-4 items-end" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
        <div>
          <label className="block text-sm font-medium mb-1">Vendor</label>
          <select
            value={vendorFilter}
            onChange={(e) => { setVendorFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-lg border text-sm min-w-[180px]"
            style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
          >
            <option value="">All vendors</option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>{v.store_name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
            className="px-3 py-2 rounded-lg border text-sm min-w-[180px]"
            style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Search</label>
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Product name..."
            className="px-3 py-2 rounded-lg border text-sm min-w-[200px]"
            style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12" style={{ color: "var(--admin-text-muted)" }}>
          Loading products...
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-12 rounded-lg border" style={{ borderColor: "var(--admin-border)", color: "var(--admin-text-muted)" }}>
          No products found.
        </div>
      ) : (
        <>
          <div className="rounded-lg border overflow-hidden" style={{ borderColor: "var(--admin-border)" }}>
            <table className="w-full">
              <thead style={{ background: "var(--admin-bg-secondary)" }}>
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>Image</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>Product</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>Vendor</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>Category</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>Base price</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>Stock</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase" style={{ color: "var(--admin-text-muted)" }}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
                {products.map((p) => {
                  // Robust image fallback logic
                  const firstColorImage = p.colors?.[0]?.images?.[0]?.image_url;
                  const displayImage = p.primary_image_url || 
                                     (p.image_urls && p.image_urls.length > 0 ? p.image_urls[0] : null) || 
                                     firstColorImage;

                  return (
                    <tr key={p.id}>
                      <td className="px-4 py-3">
                        <div className="relative w-12 h-12 rounded overflow-hidden bg-gray-50 border" style={{ borderColor: "var(--admin-border)" }}>
                          {displayImage ? (
                            <Image src={displayImage} alt="" fill className="object-cover" sizes="48px" unoptimized />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center" style={{ color: "var(--admin-text-muted)" }}>
                              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium">{p.name}</td>
                    <td className="px-4 py-3 text-sm">{p.vendor?.store_name ?? "—"}</td>
                    <td className="px-4 py-3 text-sm">{p.category?.name ?? "—"}</td>
                    <td className="px-4 py-3">{formatCurrency(p.base_price)}</td>
                    <td className="px-4 py-3"><StockIndicator product={p} /></td>
                    <td className="px-4 py-3">
                      <span
                        className="px-2 py-1 rounded text-xs font-medium"
                        style={{
                          background: p.is_active ? "var(--admin-success-light)" : "var(--admin-bg-secondary)",
                          color: p.is_active ? "var(--admin-success-dark)" : "var(--admin-text-muted)",
                        }}
                      >
                        {p.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/dashboard/products/${p.id}`}
                        className="text-sm font-medium"
                        style={{ color: "var(--admin-secondary)" }}
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                Showing {(page - 1) * ITEMS_PER_PAGE + 1} to {Math.min(page * ITEMS_PER_PAGE, total)} of {total}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                  style={{
                    background: page === 1 ? "var(--admin-bg-secondary)" : "var(--admin-secondary)",
                    color: page === 1 ? "var(--admin-text-muted)" : "white",
                  }}
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
                  disabled={page >= totalPages}
                  className="px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
                  style={{
                    background: page >= totalPages ? "var(--admin-bg-secondary)" : "var(--admin-secondary)",
                    color: page >= totalPages ? "var(--admin-text-muted)" : "white",
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
