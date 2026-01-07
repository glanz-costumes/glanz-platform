/**
 * Product Image Upload Component
 * Supports multiple image upload for products
 */

"use client";

import * as React from "react";
import { createBrowserClient } from "@glanz/supabase-client";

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

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        try {
            const files = e.target.files;
            if (!files || files.length === 0) return;

            // Check max images limit
            if (images.length + files.length > maxImages) {
                setError(`You can upload a maximum of ${maxImages} images`);
                return;
            }

            setIsUploading(true);
            setError(null);

            const supabase = createBrowserClient();
            const uploadedUrls: string[] = [];

            for (let i = 0; i < files.length; i++) {
                const file = files[i];

                // Validate file type
                if (!file.type.startsWith("image/")) {
                    setError("Please upload only image files");
                    continue;
                }

                // Validate file size (max 5MB)
                if (file.size > 5 * 1024 * 1024) {
                    setError("Each image must be less than 5MB");
                    continue;
                }

                const fileExt = file.name.split(".").pop();
                const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;
                const filePath = `${fileName}`;

                let { error: uploadError } = await supabase.storage.from("products").upload(filePath, file);

                // If bucket not found, try to create it and retry
                if (uploadError?.message?.includes("Bucket not found") || uploadError?.message?.includes("not found")) {
                    const initialized = await initializeStorage();
                    if (initialized) {
                        const retryResult = await supabase.storage.from("products").upload(filePath, file);
                        uploadError = retryResult.error;
                    }
                }

                if (uploadError) {
                    console.error("Upload error:", uploadError);
                    setError(uploadError.message || "Failed to upload image");
                    continue;
                }

                const {
                    data: { publicUrl },
                } = supabase.storage.from("products").getPublicUrl(filePath);

                uploadedUrls.push(publicUrl);
            }

            if (uploadedUrls.length > 0) {
                onChange([...images, ...uploadedUrls]);
            }
        } catch (err) {
            console.error("Upload failed:", err);
            setError("Failed to upload images");
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };

    const handleRemove = (index: number) => {
        const newImages = images.filter((_, i) => i !== index);
        onChange(newImages);
    };

    const handleSetPrimary = (index: number) => {
        if (index === 0) return;
        const newImages = [...images];
        const [removed] = newImages.splice(index, 1);
        newImages.unshift(removed);
        onChange(newImages);
    };

    const canUploadMore = images.length < maxImages;

    return (
        <div className="space-y-4">
            {/* Images Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {images.map((url, index) => (
                    <div
                        key={url}
                        className="relative group rounded-lg overflow-hidden aspect-square"
                        style={{ border: "1px solid var(--admin-border)" }}
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt={`Product ${index + 1}`} className="w-full h-full object-cover" />
                        {index === 0 && (
                            <span
                                className="absolute top-2 left-2 px-2 py-0.5 text-xs font-medium rounded z-10"
                                style={{
                                    background: "var(--admin-secondary)",
                                    color: "#fff",
                                }}
                            >
                                Primary
                            </span>
                        )}
                        {/* X Button - Always visible in top right corner */}
                        <button
                            type="button"
                            onClick={() => handleRemove(index)}
                            disabled={disabled}
                            className="absolute top-2 right-2 p-1.5 rounded-full bg-red-500 hover:bg-red-600 text-white shadow-lg transition-all z-10 disabled:opacity-50 disabled:cursor-not-allowed"
                            title="Remove image"
                            style={{ 
                                width: "28px", 
                                height: "28px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center"
                            }}
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </button>
                        {/* Hover overlay for set primary action */}
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            {index !== 0 && (
                                <button
                                    type="button"
                                    onClick={() => handleSetPrimary(index)}
                                    className="p-2 rounded-full bg-white/20 hover:bg-white/30 text-white"
                                    title="Set as primary"
                                >
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={2}
                                            d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                                        />
                                    </svg>
                                </button>
                            )}
                        </div>
                    </div>
                ))}

                {/* Add More Button */}
                {canUploadMore && (
                    <div
                        onClick={() => !disabled && !isUploading && fileInputRef.current?.click()}
                        className={`
                            aspect-square border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-all relative
                            ${disabled || isUploading ? "opacity-50 cursor-not-allowed" : "hover:border-solid hover:bg-opacity-5"}
                        `}
                        style={{
                            borderColor: error ? "var(--admin-danger)" : "var(--admin-border)",
                            background: "var(--admin-bg)",
                        }}
                    >
                        {isUploading ? (
                            <div
                                className="animate-spin rounded-full h-8 w-8 border-b-2"
                                style={{ borderColor: "var(--admin-primary)" }}
                            />
                        ) : (
                            <>
                                <svg
                                    className="w-10 h-10 mb-2"
                                    style={{ color: "var(--admin-text-muted)" }}
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                                </svg>
                                <p className="text-xs text-center px-2" style={{ color: "var(--admin-text-muted)" }}>
                                    Add Image
                                </p>
                                <p className="text-xs text-center px-2 mt-1" style={{ color: "var(--admin-secondary)", fontSize: "10px" }}>
                                    3:4 Ratio
                                </p>
                            </>
                        )}
                    </div>
                )}
            </div>

            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleUpload}
                disabled={disabled || isUploading}
                className="hidden"
            />

            {error && (
                <p className="text-sm" style={{ color: "var(--admin-danger)" }}>
                    {error}
                </p>
            )}

            <div className="space-y-1">
                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                    JPG, PNG, WebP. Max 5MB each. First image is primary.
                </p>
                <p className="text-xs font-medium" style={{ color: "var(--admin-secondary)" }}>
                    📐 Recommended: 3:4 aspect ratio (e.g., 1200×1600px) for best display on customer website
                </p>
            </div>
        </div>
    );
}
