/**
 * Product Image Upload Component
 * Supports multiple image upload for products
 */

"use client";

import * as React from "react";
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

    const handleRemove = (index: number) => {
        onChange(images.filter((_, i) => i !== index));
    };

    const handleSetPrimary = (index: number) => {
        const newImages = [...images];
        const [primary] = newImages.splice(index, 1);
        newImages.unshift(primary);
        onChange(newImages);
    };

    return (
        <div className="space-y-4">
            <div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {images.map((url, index) => (
                        <div key={index} className="relative group">
                            <img src={url} alt={`Product ${index + 1}`} className="w-full h-32 object-cover rounded-lg" />
                            {index === 0 && (
                                <span className="absolute top-2 left-2 px-2 py-0.5 text-xs font-medium bg-blue-600 text-white rounded">
                                    Primary
                                </span>
                            )}
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-opacity rounded-lg flex items-center justify-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleSetPrimary(index)}
                                    disabled={index === 0 || disabled}
                                    className="opacity-0 group-hover:opacity-100 px-2 py-1 text-xs text-white bg-blue-600 rounded hover:bg-blue-700 disabled:opacity-50"
                                >
                                    Set Primary
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleRemove(index)}
                                    disabled={disabled}
                                    className="opacity-0 group-hover:opacity-100 px-2 py-1 text-xs text-white bg-red-600 rounded hover:bg-red-700"
                                >
                                    Remove
                                </button>
                            </div>
                        </div>
                    ))}
                    {images.length < maxImages && (
                        <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-gray-400 transition-colors">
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
                                <svg className="w-8 h-8 text-gray-400 animate-spin" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path
                                        className="opacity-75"
                                        fill="currentColor"
                                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                    />
                                </svg>
                            ) : (
                                <>
                                    <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M12 4v16m8-8H4"
                                        />
                                    </svg>
                                    <span className="text-xs text-gray-500 mt-1">Add Image</span>
                                </>
                            )}
                        </label>
                    )}
                </div>
                {error && <p className="text-sm mt-2" style={{ color: "var(--admin-error)" }}>{error}</p>}
                <p className="pf-hint mt-2">{images.length} / {maxImages} · First image is primary</p>
            </div>
        </div>
    );
}
