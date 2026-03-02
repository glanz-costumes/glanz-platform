/**
 * Size Chart Upload - Optional single image per product
 */

"use client";

import * as React from "react";
import { createBrowserClient, deleteFileFromUrl } from "@glanz/supabase-client";
import { maybeCompress } from "@/lib/compress-image";

interface SizeChartUploadProps {
  imageUrl: string;
  onChange: (url: string) => void;
  disabled?: boolean;
}

export function SizeChartUpload({
  imageUrl,
  onChange,
  disabled,
}: SizeChartUploadProps) {
  const [isUploading, setIsUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const initializeStorage = async () => {
    try {
      const supabase = createBrowserClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session?.access_token) return false;
      const response = await fetch("/api/init-storage", {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      return response.ok;
    } catch {
      return false;
    }
  };

  const handleFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsUploading(true);

    try {
      await initializeStorage();

      const supabase = createBrowserClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: membership } = await supabase
        .from("vendor_members")
        .select("vendor_id")
        .eq("user_id", user.id)
        .maybeSingle();

      let vendorId = membership?.vendor_id;
      if (!vendorId) {
        const { data: vendor } = await supabase
          .from("vendors")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();
        vendorId = vendor?.id;
      }
      if (!vendorId) throw new Error("Vendor not found");

      const compressed = await maybeCompress(file);
      const fileExt = compressed.name.split(".").pop() || "jpg";
      const fileName = `products/${vendorId}/size-charts/${Date.now()}-${Math.random()
        .toString(36)
        .substring(7)}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("products")
        .upload(fileName, compressed);
      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("products").getPublicUrl(fileName);
      onChange(publicUrl);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to upload size chart",
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemove = async () => {
    // NOTE: We no longer hard-delete from storage here to prevent accidental loss
    // The API will handle soft-deletion of the database reference if needed.
    /*
    if (value.startsWith("http")) {
        const supabase = createBrowserClient();
        await deleteFileFromUrl(supabase, value);
    }
    */
    onChange("");
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium">
        Size chart <span className="text-xs font-normal text-muted-foreground">(optional)</span>
      </label>
      <div className="flex items-center gap-3">
        {imageUrl ? (
          <div className="relative group">
            <img
              src={imageUrl}
              alt="Size chart"
              className="w-32 h-32 object-contain rounded-lg border bg-muted"
            />
            <button
              type="button"
              onClick={handleRemove}
              disabled={disabled}
              className="absolute top-1.5 right-1.5 px-2 py-0.5 text-[11px] rounded-full bg-black/70 text-white hover:bg-black disabled:opacity-50"
            >
              Remove
            </button>
          </div>
        ) : (
          <label
            className="flex flex-col items-center justify-center w-32 h-32 border-2 border-dashed rounded-lg cursor-pointer transition-colors hover:border-[var(--admin-secondary)] text-xs text-muted-foreground"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              disabled={disabled || isUploading}
              className="hidden"
            />
            {isUploading ? (
              <svg
                className="w-6 h-6 animate-spin"
                viewBox="0 0 24 24"
                fill="none"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            ) : (
              <>
                <span className="text-lg">+</span>
                <span className="mt-1 text-[11px]">Upload image</span>
              </>
            )}
          </label>
        )}
      </div>
      {error && (
        <p className="text-xs text-red-500">
          {error}
        </p>
      )}
      <p className="text-[11px] text-muted-foreground">
        Add a size guide image (e.g. measurements table). Customers will see this on the product page.
      </p>
    </div>
  );
}

