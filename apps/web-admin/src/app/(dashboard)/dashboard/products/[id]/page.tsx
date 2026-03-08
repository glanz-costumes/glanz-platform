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
  color_id: string | null;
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
  image_urls: string[] | null;
  colors?: Array<{
    id: string;
    color_name: string;
    images: Array<{ image_url: string }>;
  }>;
  vendor: { id: string; store_name: string; business_name: string | null; email: string; phone: string | null; status: string } | null;
  category: { id: string; name: string } | null;
  variants: Variant[];
  low_stock_threshold?: number | null;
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
          {/* Main Product Image with Fallback */}
          {(() => {
            const firstColorImage = product.colors?.[0]?.images?.[0]?.image_url;
            const mainImage = product.primary_image_url || 
                             (product.image_urls && product.image_urls.length > 0 ? product.image_urls[0] : null) || 
                             firstColorImage;
            
            return (
              <div className="relative w-full aspect-square rounded-lg overflow-hidden mb-4 border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
                {mainImage ? (
                  <Image src={mainImage} alt={product.name} fill className="object-contain" sizes="400px" unoptimized />
                ) : (
                  <div className="w-full h-full flex items-center justify-center" style={{ color: "var(--admin-text-muted)" }}>
                    <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                )}
              </div>
            );
          })()}
          <p className="text-sm mb-2"><span className="font-medium">Base price:</span> {formatCurrency(product.base_price)}</p>
          <p className="text-sm mb-2">
            <span className="font-medium">Total stock:</span>{" "}
            {(() => {
              const stock = product.total_stock ?? 0;
              const isOutOfStock = stock === 0;
              const isLowStock = !isOutOfStock && stock !== null && stock <= (product.low_stock_threshold || 5);
              
              if (isOutOfStock) {
                return (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-700 border border-red-200 uppercase ml-2">
                    Out of stock
                  </span>
                );
              }
              if (isLowStock) {
                return (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 ml-2">
                    Low stock ({stock})
                  </span>
                );
              }
              return stock;
            })()}
          </p>
          <p className="text-sm mb-2">
            <span className="font-medium">Status:</span>{" "}
            <span
              className="px-2 py-0.5 rounded text-[10px] font-bold ml-2"
              style={{
                background: product.is_active ? "var(--admin-success-light)" : "var(--admin-bg-secondary)",
                color: product.is_active ? "var(--admin-success-dark)" : "var(--admin-text-muted)",
              }}
            >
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
                  <th className="text-left py-2 pr-4 text-xs font-medium" style={{ color: "var(--admin-text-muted)" }}>Img</th>
                  <th className="text-left py-2 pr-4 text-xs font-medium" style={{ color: "var(--admin-text-muted)" }}>SKU / Name</th>
                  <th className="text-left py-2 pr-4 text-xs font-medium" style={{ color: "var(--admin-text-muted)" }}>Size / Color</th>
                  <th className="text-right py-2 pr-4 text-xs font-medium" style={{ color: "var(--admin-text-muted)" }}>Price</th>
                  <th className="text-right py-2 text-xs font-medium" style={{ color: "var(--admin-text-muted)" }}>Stock</th>
                </tr>
              </thead>
              <tbody>
                {product.variants.map((variant) => {
                  // Resolve specific variant image
                  const variantColor = product.colors?.find(c => 
                    (variant.color_id && c.id === variant.color_id) || 
                    (variant.color && c.color_name.toLowerCase() === variant.color.toLowerCase())
                  );
                  const vImg = variant.image_url || variantColor?.images?.[0]?.image_url;
                  
                  // Logic improvements
                  const stock = variant.stock_quantity || 0;
                  const isOutOfStock = stock === 0;
                  const isLowStock = !isOutOfStock && stock <= (product.low_stock_threshold || 5);
                  
                  // Availability logic: Is it active AND in stock?
                  // If it's active but out of stock, it's still "Available" from a configuration standpoint.
                  // If it has stock but is NOT available, it's "Hidden by Vendor".
                  let availabilityLabel = "Yes";
                  let availabilityColor = "text-green-600";

                  if (!variant.is_available) {
                    availabilityLabel = "Hidden by Vendor";
                    availabilityColor = "text-gray-400 font-medium";
                  } else if (isOutOfStock) {
                    availabilityLabel = "Out of Stock";
                    availabilityColor = "text-red-500 font-medium";
                  }

                  return (
                    <tr key={variant.id} style={{ borderBottom: "1px solid var(--admin-border)" }}>
                      <td className="py-2 pr-4">
                        <div className="w-8 h-8 rounded overflow-hidden bg-gray-50 border relative" style={{ borderColor: "var(--admin-border)" }}>
                          {vImg ? (
                            <Image src={vImg} alt="" fill className="object-cover" sizes="32px" unoptimized />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center" style={{ color: "var(--admin-text-muted)" }}>
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="py-2 pr-4 font-medium text-xs">{variant.sku || variant.name || "—"}</td>
                      <td className="py-2 pr-4 text-xs">{[variant.size, variant.color].filter(Boolean).join(" / ") || "—"}</td>
                      <td className="py-2 text-right font-medium">{formatCurrency(variant.price)}</td>
                      <td className="py-2 text-right">
                        <div className="flex flex-col items-end">
                          <span className={isOutOfStock ? "text-red-600 font-bold" : ""}>
                            {stock}
                          </span>
                          {isLowStock && (
                            <span className="text-[10px] font-bold text-amber-600">LOW</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
