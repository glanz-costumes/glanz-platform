"use client";

import * as React from "react";
import { createBrowserClient } from "@glanz/supabase-client";

interface ImageUploadProps {
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
}

export function ImageUpload({ value, onChange, disabled }: ImageUploadProps) {
    const [isUploading, setIsUploading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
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

            // Validate file size (max 5MB)
            if (file.size > 5 * 1024 * 1024) {
                setError("Image must be less than 5MB");
                return;
            }

            setIsUploading(true);
            setError(null);

            const supabase = createBrowserClient();
            const fileExt = file.name.split(".").pop();
            const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
            const filePath = `${fileName}`;

            const { error: uploadError } = await supabase.storage.from("categories").upload(filePath, file);

            if (uploadError) {
                throw uploadError;
            }

            const {
                data: { publicUrl },
            } = supabase.storage.from("categories").getPublicUrl(filePath);

            onChange(publicUrl);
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
                            <div
                                className="animate-spin rounded-full h-8 w-8 border-b-2"
                                style={{ borderColor: "var(--admin-secondary)" }}
                            ></div>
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
            <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                Supported formats: JPG, PNG, GIF. Max size: 5MB.
            </p>
        </div>
    );
}
