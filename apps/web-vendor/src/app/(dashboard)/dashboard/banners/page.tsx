"use client";

import * as React from "react";
import Link from "next/link";
import { createBrowserClient } from "@glanz/supabase-client";
import { ConfirmDialog } from "@/components/confirm-dialog";

interface VendorBanner {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string;
  link_type: "category" | "product" | "none";
  category_id: string | null;
  product_id: string | null;
  button_text: string;
  position: number;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
}

export default function VendorBannersPage() {
  const [banners, setBanners] = React.useState<VendorBanner[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = React.useState<{ open: boolean; banner: VendorBanner | null }>({
    open: false,
    banner: null,
  });

  const fetchBanners = React.useCallback(async () => {
    try {
      setLoading(true);
      const supabase = createBrowserClient();
      const { data, error } = await supabase
        .from("vendor_banners")
        .select("*")
        .order("position", { ascending: true });

      if (error) throw error;
      setBanners(data || []);
    } catch (err) {
      console.error("Failed to fetch banners:", err);
      setError("Failed to load banners");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchBanners();
  }, [fetchBanners]);

  const handleToggleActive = async (banner: VendorBanner) => {
    try {
      const supabase = createBrowserClient();
      const { error } = await supabase
        .from("vendor_banners")
        .update({ is_active: !banner.is_active })
        .eq("id", banner.id);

      if (error) throw error;
      fetchBanners();
    } catch (err) {
      console.error("Failed to toggle banner:", err);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm.banner) return;
    try {
      const supabase = createBrowserClient();
      const { error } = await supabase.from("vendor_banners").delete().eq("id", deleteConfirm.banner.id);

      if (error) throw error;
      setDeleteConfirm({ open: false, banner: null });
      fetchBanners();
    } catch (err) {
      console.error("Failed to delete banner:", err);
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "—";
    return new Date(dateString).toLocaleDateString();
  };

  const getLinkTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      category: "Category",
      product: "Product",
      none: "No Link",
    };
    return labels[type] || type;
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center h-64">
          <div
            className="animate-spin rounded-full h-8 w-8 border-4"
            style={{
              borderTopColor: "var(--admin-secondary)",
              borderRightColor: "transparent",
              borderBottomColor: "transparent",
              borderLeftColor: "transparent",
            }}
          ></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div
          className="p-4 rounded-lg text-center"
          style={{ background: "var(--admin-error-light)", color: "var(--admin-error-dark)" }}
        >
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6">
      {/* Delete Confirmation */}
      <ConfirmDialog
        open={deleteConfirm.open}
        title="Delete Banner"
        message={`Are you sure you want to delete "${deleteConfirm.banner?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
        onConfirm={handleDelete}
        onCancel={() => setDeleteConfirm({ open: false, banner: null })}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
            Store Banners
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
            Manage banners displayed on your store page
          </p>
        </div>
        <Link
          href="/dashboard/banners/new"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-white transition-all hover:opacity-90"
          style={{ background: "var(--admin-secondary)" }}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Banner
        </Link>
      </div>

      {/* Info Box */}
      <div
        className="p-4 rounded-lg mb-6 border"
        style={{
          background: "var(--admin-info-light)",
          borderColor: "var(--admin-info)",
          color: "var(--admin-info-dark)",
        }}
      >
        <div className="flex items-start gap-3">
          <svg className="w-5 h-5 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm">
            These banners will be displayed on your store page when customers visit your shop. 
            You can link them to your products or categories.
          </p>
        </div>
      </div>

      {/* Banner List */}
      {banners.length === 0 ? (
        <div
          className="p-8 rounded-xl text-center border"
          style={{
            background: "var(--admin-bg-card)",
            borderColor: "var(--admin-border)",
          }}
        >
          <svg
            className="w-16 h-16 mx-auto mb-4"
            style={{ color: "var(--admin-text-muted)" }}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <h3 className="text-lg font-medium mb-2" style={{ color: "var(--admin-text)" }}>
            No banners yet
          </h3>
          <p className="mb-4" style={{ color: "var(--admin-text-muted)" }}>
            Create your first banner to display on your store page
          </p>
          <Link
            href="/dashboard/banners/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-white"
            style={{ background: "var(--admin-secondary)" }}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Create Banner
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {banners.map((banner) => (
            <div
              key={banner.id}
              className="flex flex-col md:flex-row gap-4 p-4 rounded-xl border transition-all hover:shadow-md"
              style={{
                background: "var(--admin-bg-card)",
                borderColor: "var(--admin-border)",
                opacity: banner.is_active ? 1 : 0.7,
              }}
            >
              {/* Thumbnail */}
              <div className="w-full md:w-48 h-28 rounded-lg overflow-hidden flex-shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={banner.image_url}
                  alt={banner.title}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-medium text-lg" style={{ color: "var(--admin-text)" }}>
                      {banner.title}
                    </h3>
                    {banner.subtitle && (
                      <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                        {banner.subtitle}
                      </p>
                    )}
                  </div>
                  <span
                    className={`px-2 py-1 text-xs font-medium rounded-full ${
                      banner.is_active
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {banner.is_active ? "Active" : "Inactive"}
                  </span>
                </div>

                <div className="flex flex-wrap gap-4 mt-3 text-sm" style={{ color: "var(--admin-text-muted)" }}>
                  <span>Link: {getLinkTypeLabel(banner.link_type)}</span>
                  <span>Position: #{banner.position + 1}</span>
                  <span>Starts: {formatDate(banner.starts_at)}</span>
                  <span>Ends: {formatDate(banner.ends_at)}</span>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 mt-4">
                  <button
                    onClick={() => handleToggleActive(banner)}
                    className="px-3 py-1.5 text-sm font-medium rounded-lg border transition-all hover:bg-gray-50"
                    style={{ borderColor: "var(--admin-border)" }}
                  >
                    {banner.is_active ? "Deactivate" : "Activate"}
                  </button>
                  <Link
                    href={`/dashboard/banners/${banner.id}/edit`}
                    className="px-3 py-1.5 text-sm font-medium rounded-lg border transition-all hover:bg-gray-50"
                    style={{ borderColor: "var(--admin-border)" }}
                  >
                    Edit
                  </Link>
                  <button
                    onClick={() => setDeleteConfirm({ open: true, banner })}
                    className="px-3 py-1.5 text-sm font-medium rounded-lg text-red-600 border border-red-200 transition-all hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Max banners hint */}
      {banners.length > 0 && banners.length < 5 && (
        <p className="text-sm mt-4 text-center" style={{ color: "var(--admin-text-muted)" }}>
          You can add up to 5 banners. Currently using {banners.length}/5.
        </p>
      )}
    </div>
  );
}
