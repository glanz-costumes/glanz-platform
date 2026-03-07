/**
 * Product Image Upload Component
 * Supports multiple image upload for products
 */

"use client";

import * as React from "react";
import { X } from "lucide-react";
import { createBrowserClient } from "@glanz/supabase-client";
import { maybeCompress } from "@/lib/compress-image";

interface ProductImageUploadProps {
    images: string[];
    onChange: (images: string[]) => void;
    maxImages?: number;
    disabled?: boolean;
}

export function ProductImageUpload({ images, onChange, maxImages = 8, disabled }: ProductImageUploadProps) {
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
                headers: {
                    Authorization: `Bearer ${session.access_token}`,
                },
            });

            return response.ok;
        } catch {
            return false;
        }
    };

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        if (images.length + files.length > maxImages) {
            setError(`Maximum ${maxImages} images allowed`);
            return;
        }

        setError(null);
        setIsUploading(true);

        try {
            // Initialize storage if needed
            await initializeStorage();

            const supabase = createBrowserClient();
            const {
                data: { user },
            } = await supabase.auth.getUser();

            if (!user) {
                throw new Error("Not authenticated");
            }

            // Get vendor ID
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

            if (!vendorId) {
                throw new Error("Vendor not found");
            }

            const uploadPromises = Array.from(files).map(async (file) => {
                // Auto-compress large images before upload
                const compressed = await maybeCompress(file);
                const fileExt = compressed.name.split(".").pop() || "jpg";
                const fileName = `products/${vendorId}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

                const { error: uploadError } = await supabase.storage.from("products").upload(fileName, compressed);

                if (uploadError) throw uploadError;

                const {
                    data: { publicUrl },
                } = supabase.storage.from("products").getPublicUrl(fileName);

                return publicUrl;
            });

            const uploadedUrls = await Promise.all(uploadPromises);
            onChange([...images, ...uploadedUrls]);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Failed to upload images";
            setError(message);
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const handleRemove = async (index: number) => {
        const urlToRemove = images[index];
        const newImages = images.filter((_, i) => i !== index);
        onChange(newImages);

        // NOTE: We no longer hard-delete from storage here to prevent accidental loss
        // The API will handle soft-deletion of the database reference.
        /*
        if (urlToRemove.startsWith("http")) {
            const supabase = createBrowserClient();
            await deleteFileFromUrl(supabase, urlToRemove);
        }
        */
    };

    const handleSetPrimary = (index: number) => {
        const newImages = [...images];
        const [primary] = newImages.splice(index, 1);
        newImages.unshift(primary);
        onChange(newImages);
    };

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {images.map((url, index) => (
                    <div
                        key={index}
                        className="relative group rounded-lg border bg-background overflow-hidden shadow-sm"
                        style={{ borderColor: "var(--admin-border)" }}
                    >
                        <img
                            src={url}
                            alt={`Product ${index + 1}`}
                            className="h-40 w-full object-cover"
                        />
                        {index === 0 && (
                            <span className="absolute top-2 left-2 px-2 py-0.5 text-xs font-medium rounded-full"
                                style={{ background: "var(--admin-success-light)", color: "var(--admin-success-dark)" }}
                            >
                                Primary
                            </span>
                        )}
                        <button
                            type="button"
                            onClick={() => handleRemove(index)}
                            disabled={disabled}
                            className="absolute top-1.5 right-1.5 h-6 w-6 flex items-center justify-center rounded-full bg-black/40 text-white hover:bg-destructive transition-colors opacity-0 group-hover:opacity-100 z-10"
                            title="Remove image"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                        
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-2">
                            <button
                                type="button"
                                onClick={() => handleSetPrimary(index)}
                                disabled={index === 0 || disabled}
                                className="w-full py-1 text-[10px] font-medium rounded bg-white/20 hover:bg-white/30 text-white border border-white/30 backdrop-blur-sm disabled:hidden"
                            >
                                Set as primary
                            </button>
                        </div>
                    </div>
                ))}
                {images.length < maxImages && (
                    <label className="flex flex-col items-center justify-center h-40 border-2 border-dashed rounded-lg cursor-pointer transition-colors"
                        style={{ borderColor: "var(--admin-border)" }}
                    >
                        <input
                            ref={fileInputRef}
                            type="file"
                            multiple
                            accept="image/*"
                            onChange={handleFileSelect}
                            disabled={disabled || isUploading}
                            className="hidden"
                        />
                        {isUploading ? (
                            <svg className="w-8 h-8 text-muted-foreground animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path
                                    className="opacity-75"
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                />
                            </svg>
                        ) : (
                            <>
                                <svg className="w-8 h-8 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 4v16m8-8H4"
                                    />
                                </svg>
                                <span className="mt-1 text-xs text-muted-foreground">Click to upload</span>
                                <span className="mt-1 text-[11px] text-muted-foreground/80">
                                    PNG, JPG up to 5MB
                                </span>
                            </>
                        )}
                    </label>
                )}
            </div>
            {error && (
                <p className="mt-2 text-sm" style={{ color: "var(--admin-error)" }}>
                    {error}
                </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
                {images.length} / {maxImages} images · Drag to reorder by setting primary first.
            </p>
        </div>
    );
}
