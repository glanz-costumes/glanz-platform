/**
 * Admin Product Detail Page
 * Read-only view of a single product with variants and vendor
 */

"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";

interface Variant {
  id: string;
  sku: string | null;
  name: string | null;
  size: string | null;
  color: string | null;
  price: number;
  compare_at_price: number | null;
  stock_quantity: number;
  is_available: boolean;
  image_url: string | null;
}

interface ProductDetail {
  id: string;
  name: string;
  description: string | null;
  base_price: number;
  total_stock: number | null;
  is_active: boolean;
  primary_image_url: string | null;
  vendor: { id: string; store_name: string; business_name: string | null; email: string; phone: string | null; status: string } | null;
  category: { id: string; name: string } | null;
  variants: Variant[];
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function AdminProductDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [product, setProduct] = React.useState<ProductDetail | null>(null);
  const [loading, setLoading] = React.useState(true);

  const getToken = async () => {
    const supabase = createBrowserClient();
    const { data: { session } } = await supabase.auth.getSession();
    return session?.access_token ?? null;
  };

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = await getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`/api/products/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          if (res.status === 404) return;
          throw new Error("Failed to fetch product");
        }
        const data = await res.json();
        if (!cancelled) setProduct(data.product);
      } catch (e: any) {
        if (!cancelled) toast.error(e.message || "Failed to load product");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return (
      <div className="p-6 text-center py-12" style={{ color: "var(--admin-text-muted)" }}>
        Loading product...
      </div>
    );
  }

  if (!product) {
    return (
      <div className="p-6">
        <p className="text-lg font-medium mb-2" style={{ color: "var(--admin-error)" }}>Product not found</p>
        <Link href="/dashboard/products" className="text-sm" style={{ color: "var(--admin-secondary)" }}>
          ← Back to Products
        </Link>
      </div>
    );
  }

  const v = product.vendor;

  return (
    <div className="p-6 max-w-5xl" style={{ color: "var(--admin-text)" }}>
      <div className="mb-6">
        <Link
          href="/dashboard/products"
          className="text-sm flex items-center gap-1 mb-2"
          style={{ color: "var(--admin-secondary)" }}
        >
          ← Back to Products
        </Link>
        <h1 className="text-2xl font-bold">{product.name}</h1>
        <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
          Read-only product details
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
          <h2 className="text-lg font-semibold mb-3">Product</h2>
          {product.primary_image_url && (
            <div className="relative w-full aspect-square rounded-lg overflow-hidden mb-4" style={{ background: "var(--admin-bg)" }}>
              <Image src={product.primary_image_url} alt={product.name} fill className="object-contain" sizes="400px" />
            </div>
          )}
          <p className="text-sm mb-2"><span className="font-medium">Base price:</span> {formatCurrency(product.base_price)}</p>
          <p className="text-sm mb-2"><span className="font-medium">Total stock:</span> {product.total_stock ?? "—"}</p>
          <p className="text-sm mb-2">
            <span className="font-medium">Status:</span>{" "}
            <span style={{ color: product.is_active ? "var(--admin-success-dark)" : "var(--admin-text-muted)" }}>
              {product.is_active ? "Active" : "Inactive"}
            </span>
          </p>
          {product.category && (
            <p className="text-sm"><span className="font-medium">Category:</span> {product.category.name}</p>
          )}
          {product.description && (
            <p className="text-sm mt-3 pt-3 border-t" style={{ borderColor: "var(--admin-border)" }}>
              {product.description}
            </p>
          )}
        </div>

        <div className="p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
          <h2 className="text-lg font-semibold mb-3">Vendor</h2>
          {v ? (
            <>
              <p className="text-sm font-medium">{v.store_name}</p>
              {v.business_name && <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>{v.business_name}</p>}
              <p className="text-sm mt-2">{v.email}</p>
              {v.phone && <p className="text-sm">{v.phone}</p>}
              <p className="text-sm mt-2">
                <span className="font-medium">Status:</span>{" "}
                <span className="capitalize">{v.status}</span>
              </p>
              <Link
                href={`/dashboard/vendors/${v.id}`}
                className="inline-block mt-3 text-sm font-medium"
                style={{ color: "var(--admin-secondary)" }}
              >
                View vendor →
              </Link>
            </>
          ) : (
            <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>—</p>
          )}
        </div>
      </div>

      <div className="p-4 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
        <h2 className="text-lg font-semibold mb-3">Variants ({product.variants.length})</h2>
        {product.variants.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>No variants</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: "1px solid var(--admin-border)" }}>
                  <th className="text-left py-2 pr-4" style={{ color: "var(--admin-text-muted)" }}>SKU / Name</th>
                  <th className="text-left py-2 pr-4" style={{ color: "var(--admin-text-muted)" }}>Size / Color</th>
                  <th className="text-right py-2 pr-4" style={{ color: "var(--admin-text-muted)" }}>Price</th>
                  <th className="text-right py-2 pr-4" style={{ color: "var(--admin-text-muted)" }}>Stock</th>
                  <th className="text-left py-2" style={{ color: "var(--admin-text-muted)" }}>Available</th>
                </tr>
              </thead>
              <tbody>
                {product.variants.map((variant) => (
                  <tr key={variant.id} style={{ borderBottom: "1px solid var(--admin-border)" }}>
                    <td className="py-2 pr-4">{variant.sku || variant.name || "—"}</td>
                    <td className="py-2 pr-4">{[variant.size, variant.color].filter(Boolean).join(" / ") || "—"}</td>
                    <td className="py-2 pr-4 text-right">{formatCurrency(variant.price)}</td>
                    <td className="py-2 pr-4 text-right">{variant.stock_quantity}</td>
                    <td className="py-2">{variant.is_available ? "Yes" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
