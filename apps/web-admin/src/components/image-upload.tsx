"use client";

import * as React from "react";
import { createBrowserClient } from "@glanz/supabase-client";

interface ImageUploadProps {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}

/**
 * Compress an image file using canvas.
 * - Resizes to fit within maxWidth x maxHeight (default 1600px)
 * - Outputs JPEG at the given quality (default 0.8)
 * - Returns a Blob smaller than targetSizeBytes (default 5MB), reducing quality iteratively if needed
 */
async function compressImage(
    file: File,
    maxWidth = 1600,
    maxHeight = 1600,
    initialQuality = 0.85,
    targetSizeBytes = 4.5 * 1024 * 1024 // 4.5MB to leave headroom under 5MB
): Promise<File> {
    return new Promise((resolve, reject) => {
        const img = new window.Image();
        const url = URL.createObjectURL(file);

        img.onload = () => {
            URL.revokeObjectURL(url);

            // Calculate new dimensions keeping aspect ratio
            let { width, height } = img;
            if (width > maxWidth || height > maxHeight) {
                const ratio = Math.min(maxWidth / width, maxHeight / height);
                width = Math.round(width * ratio);
                height = Math.round(height * ratio);
            }

            const canvas = document.createElement("canvas");
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
                reject(new Error("Could not get canvas context"));
                return;
            }
            ctx.drawImage(img, 0, 0, width, height);

            // Try progressively lower quality until under target size
            let quality = initialQuality;
            const tryCompress = () => {
                canvas.toBlob(
                    (blob) => {
                        if (!blob) {
                            reject(new Error("Canvas compression failed"));
                            return;
                        }

                        if (blob.size <= targetSizeBytes || quality <= 0.3) {
                            // Good enough — return as File
                            const compressedFile = new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), {
                                type: "image/jpeg",
                                lastModified: Date.now(),
                            });
                            resolve(compressedFile);
                        } else {
                            // Still too big — try lower quality
                            quality -= 0.1;
                            tryCompress();
                        }
                    },
                    "image/jpeg",
                    quality
                );
            };

            tryCompress();
        };

        img.onerror = () => {
            URL.revokeObjectURL(url);
            reject(new Error("Failed to load image for compression"));
        };

        img.src = url;
    });
}

export function ImageUpload({ value, onChange, disabled }: ImageUploadProps) {
    const [isUploading, setIsUploading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [compressionNote, setCompressionNote] = React.useState<string | null>(null);
    const fileInputRef = React.useRef<HTMLInputElement>(null);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        try {
            const file = e.target.files?.[0];
            if (!file) return;

            // Validate file type
            if (!file.type.startsWith("image/")) {
                setError("Please upload an image file");
                return;
            }

            setIsUploading(true);
            setError(null);
            setCompressionNote(null);

            // Auto-compress if file is over 2MB or not JPEG/PNG
            let fileToUpload = file;
            const MAX_DIRECT_SIZE = 2 * 1024 * 1024; // 2MB — compress anything bigger

            if (file.size > MAX_DIRECT_SIZE) {
                const originalSizeMB = (file.size / (1024 * 1024)).toFixed(1);
                setCompressionNote(`Compressing ${originalSizeMB}MB image...`);

                try {
                    fileToUpload = await compressImage(file);
                    const compressedSizeMB = (fileToUpload.size / (1024 * 1024)).toFixed(1);
                    setCompressionNote(`Compressed: ${originalSizeMB}MB → ${compressedSizeMB}MB`);
                } catch (compressErr) {
                    console.error("Compression failed, trying original:", compressErr);
                    // Fall back to original file if compression fails
                    fileToUpload = file;
                    setCompressionNote(null);
                }
            }

            // Final size check (after compression)
            if (fileToUpload.size > 5 * 1024 * 1024) {
                setError("Image is still too large after compression. Please use a smaller image.");
                setIsUploading(false);
                return;
            }

            const supabase = createBrowserClient();
            const fileExt = fileToUpload.name.split(".").pop() || "jpg";
            const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage.from("categories").upload(filePath, fileToUpload);

            if (uploadError) {
                throw uploadError;
            }

            const {
                data: { publicUrl },
            } = supabase.storage.from("categories").getPublicUrl(filePath);

            onChange(publicUrl);
            // Clear compression note after successful upload
            setTimeout(() => setCompressionNote(null), 3000);
        } catch (err: unknown) {
            console.error("Upload failed:", err);
            setError("Failed to upload image. Please try again.");
        } finally {
            setIsUploading(false);
            // Reset input so the same file can be selected again if needed
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };

    const handleRemove = (e: React.MouseEvent) => {
        e.preventDefault();
        onChange("");
    };

    return (
        <div className="space-y-4">
            <div className="flex items-center gap-4">
                {value ? (
                    <div
                        className="relative w-40 h-40 rounded-lg overflow-hidden border"
                        style={{ borderColor: "var(--admin-border)" }}
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={value} alt="Category" className="w-full h-full object-cover" />
                        <button
                            onClick={handleRemove}
                            disabled={disabled}
                            className="absolute top-2 right-2 p-1 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors"
                            type="button"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </button>
                    </div>
                ) : (
                    <div
                        onClick={() => fileInputRef.current?.click()}
                        className={`
                            w-full md:w-64 h-40 border-2 border-dashed rounded-lg flex flex-col items-center justify-center cursor-pointer transition-colors
                            ${disabled ? "opacity-50 cursor-not-allowed" : "hover:bg-opacity-5"}
                        `}
                        style={{
                            borderColor: error ? "var(--admin-error-dark)" : "var(--admin-border)",
                            background: "var(--admin-bg-card)",
                        }}
                    >
                        {isUploading ? (
                            <div className="flex flex-col items-center gap-2">
                                <div
                                    className="animate-spin rounded-full h-8 w-8 border-b-2"
                                    style={{ borderColor: "var(--admin-secondary)" }}
                                ></div>
                                {compressionNote && (
                                    <span className="text-xs font-medium" style={{ color: "var(--admin-secondary)" }}>
                                        {compressionNote}
                                    </span>
                                )}
                            </div>
                        ) : (
                            <>
                                <svg
                                    className="w-8 h-8 mb-2"
                                    style={{ color: "var(--admin-text-muted)" }}
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                    />
                                </svg>
                                <span className="text-sm font-medium" style={{ color: "var(--admin-text-muted)" }}>
                                    Upload Image
                                </span>
                            </>
                        )}
                    </div>
                )}
            </div>

            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUpload}
                disabled={disabled || isUploading}
                className="hidden"
            />

            {error && (
                <p className="text-xs mt-1" style={{ color: "var(--admin-error-dark)" }}>
                    {error}
                </p>
            )}
            {compressionNote && !isUploading && (
                <p className="text-xs mt-1" style={{ color: "var(--admin-success-dark)" }}>
                    ✓ {compressionNote}
                </p>
            )}
            <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                Supported formats: JPG, PNG, GIF. Large images are auto-compressed.
            </p>
        </div>
    );
}
