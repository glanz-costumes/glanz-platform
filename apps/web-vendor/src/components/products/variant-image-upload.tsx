/**
 * Variant Image Upload - Optional single image per variant
 * Reuses same storage bucket and auth as ProductImageUpload
 */

"use client";

import * as React from "react";
import { X } from "lucide-react";
import { createBrowserClient } from "@glanz/supabase-client";
import { maybeCompress } from "@/lib/compress-image";

interface VariantImageUploadProps {
    imageUrl: string;
    onChange: (url: string) => void;
    disabled?: boolean;
}

export function VariantImageUpload({ imageUrl, onChange, disabled }: VariantImageUploadProps) {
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

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

            // Auto-compress large images before upload
            const compressed = await maybeCompress(file);
            const fileExt = compressed.name.split(".").pop() || "jpg";
            const fileName = `products/${vendorId}/variants/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

            const { error: uploadError } = await supabase.storage.from("products").upload(fileName, compressed);
            if (uploadError) throw uploadError;

            const {
                data: { publicUrl },
            } = supabase.storage.from("products").getPublicUrl(fileName);
            onChange(publicUrl);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "Failed to upload image");
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const handleRemove = () => {
        // NOTE: We no longer hard-delete from storage here to prevent accidental loss
        // The API will handle soft-deletion of the database reference.
        /*
        if (imageUrl.startsWith("http")) {
            const supabase = createBrowserClient();
            await deleteFileFromUrl(supabase, imageUrl);
        }
        */
        onChange("");
    };

    const inputStyle = {
        borderColor: "var(--admin-border)",
        background: "var(--admin-bg)",
        color: "var(--admin-text)",
    };

    return (
        <div className="mt-3">
            <label className="block text-xs font-medium mb-1.5 uppercase tracking-wide" style={{ color: "var(--admin-text-muted)" }}>
                Variant photo <span className="normal-case font-normal">(optional)</span>
            </label>
            <div className="flex items-center gap-3">
                {imageUrl ? (
                    <div className="relative group">
                        <img
                            src={imageUrl}
                            alt="Variant"
                            className="w-20 h-20 object-cover rounded-lg border"
                            style={{ borderColor: "var(--admin-border)" }}
                        />
                        <button
                            type="button"
                            onClick={handleRemove}
                            disabled={disabled}
                            className="absolute -top-2 -right-2 h-6 w-6 flex items-center justify-center rounded-full bg-destructive text-white shadow-md hover:bg-destructive/90 transition-colors z-10"
                            title="Remove image"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                        <div className="absolute inset-0 bg-black/20 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                ) : (
                    <label
                        className="flex flex-col items-center justify-center w-20 h-20 border-2 border-dashed rounded-lg cursor-pointer transition-colors hover:border-[var(--admin-secondary)]"
                        style={{
                            borderColor: "var(--admin-border)",
                            background: "var(--admin-bg-card)",
                        }}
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
                                style={{ color: "var(--admin-text-muted)" }}
                                fill="none"
                                viewBox="0 0 24 24"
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
                            <svg
                                className="w-6 h-6"
                                style={{ color: "var(--admin-text-muted)" }}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                            </svg>
                        )}
                        <span className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                            {isUploading ? "Uploading…" : "Add photo"}
                        </span>
                    </label>
                )}
            </div>
            {error && (
                <p className="text-xs mt-1" style={{ color: "var(--admin-error)" }}>
                    {error}
                </p>
            )}
        </div>
    );
}
