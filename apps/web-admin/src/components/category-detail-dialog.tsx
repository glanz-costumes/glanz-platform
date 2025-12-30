"use client";

import Image from "next/image";
import * as React from "react";

interface Category {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    image_url: string | null;
    parent_id: string | null;
    event_type: string | null;
    is_active: boolean;
    created_at: string;
    updated_at?: string;
}

interface CategoryDetailDialogProps {
    open: boolean;
    category: Category | null;
    parentName: string | null;
    onClose: () => void;
}

export function CategoryDetailDialog({ open, category, parentName, onClose }: CategoryDetailDialogProps) {
    if (!open || !category) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

            {/* Dialog */}
            <div
                className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-200"
                style={{ background: "var(--admin-bg-card)" }}
            >
                {/* Header */}
                <div
                    className="flex items-center justify-between p-6 border-b"
                    style={{ borderColor: "var(--admin-border)" }}
                >
                    <h2 className="text-xl font-bold" style={{ color: "var(--admin-text)" }}>
                        Category Details
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
                        style={{ color: "var(--admin-text-muted)" }}
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Content */}
                <div className="overflow-y-auto p-6">
                    <div className="flex flex-col md:flex-row gap-6">
                        {/* Image */}
                        <div className="shrink-0">
                            {category.image_url ? (
                               <Image
                                    src={category.image_url}
                                    alt={category.name}
                                    width={192}
                                    height={192}
                                    className="w-full md:w-48 h-48 object-cover rounded-lg border"
                                    style={{ borderColor: "var(--admin-border)" }}
                                    />

                            ) : (
                                <div
                                    className="w-full md:w-48 h-48 rounded-lg border flex items-center justify-center"
                                    style={{
                                        borderColor: "var(--admin-border)",
                                        background: "var(--admin-bg)",
                                    }}
                                >
                                    <svg
                                        className="w-12 h-12"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="var(--admin-text-muted)"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            strokeWidth={1.5}
                                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                        />
                                    </svg>
                                </div>
                            )}
                        </div>

                        {/* Details Grid */}
                        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                            <div className="col-span-2">
                                <label
                                    className="text-xs font-semibold uppercase tracking-wider"
                                    style={{ color: "var(--admin-text-muted)" }}
                                >
                                    Name
                                </label>
                                <p className="text-lg font-medium" style={{ color: "var(--admin-text)" }}>
                                    {category.name}
                                </p>
                            </div>

                            <div className="col-span-2">
                                <label
                                    className="text-xs font-semibold uppercase tracking-wider"
                                    style={{ color: "var(--admin-text-muted)" }}
                                >
                                    Description
                                </label>
                                <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--admin-text)" }}>
                                    {category.description || (
                                        <span className="italic opacity-50">No description provided</span>
                                    )}
                                </p>
                            </div>

                            <div>
                                <label
                                    className="text-xs font-semibold uppercase tracking-wider"
                                    style={{ color: "var(--admin-text-muted)" }}
                                >
                                    Status
                                </label>
                                <div className="mt-1">
                                    <span
                                        className="px-2.5 py-1 rounded-full text-xs font-medium inline-flex items-center gap-1.5"
                                        style={{
                                            background: category.is_active
                                                ? "var(--admin-success-light)"
                                                : "var(--admin-error-light)",
                                            color: category.is_active
                                                ? "var(--admin-success-dark)"
                                                : "var(--admin-error-dark)",
                                        }}
                                    >
                                        <span
                                            className={`w-1.5 h-1.5 rounded-full ${
                                                category.is_active ? "bg-green-500" : "bg-red-500"
                                            }`}
                                        />
                                        {category.is_active ? "Active" : "Inactive"}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <label
                                    className="text-xs font-semibold uppercase tracking-wider"
                                    style={{ color: "var(--admin-text-muted)" }}
                                >
                                    Parent Category
                                </label>
                                <p className="text-sm" style={{ color: "var(--admin-text)" }}>
                                    {parentName || <span className="opacity-50">Root Category</span>}
                                </p>
                            </div>

                            <div>
                                <label
                                    className="text-xs font-semibold uppercase tracking-wider"
                                    style={{ color: "var(--admin-text-muted)" }}
                                >
                                    Event Type
                                </label>
                                <p className="text-sm capitalize" style={{ color: "var(--admin-text)" }}>
                                    {category.event_type || <span className="opacity-50">-</span>}
                                </p>
                            </div>

                            <div>
                                <label
                                    className="text-xs font-semibold uppercase tracking-wider"
                                    style={{ color: "var(--admin-text-muted)" }}
                                >
                                    Created At
                                </label>
                                <p className="text-sm" style={{ color: "var(--admin-text)" }}>
                                    {new Date(category.created_at).toLocaleDateString("en-IN", {
                                        day: "numeric",
                                        month: "long",
                                        year: "numeric",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                    })}
                                </p>
                            </div>

                            {/* {category.updated_at && (
                                <div>
                                    <label
                                        className="text-xs font-semibold uppercase tracking-wider"
                                        style={{ color: "var(--admin-text-muted)" }}
                                    >
                                        Last Updated
                                    </label>
                                    <p className="text-sm" style={{ color: "var(--admin-text)" }}>
                                        {new Date(category.updated_at).toLocaleDateString("en-IN", {
                                            day: "numeric",
                                            month: "long",
                                            year: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </p>
                                </div>
                            )} */}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div
                    className="p-6 border-t bg-black/5"
                    style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                >
                    <div className="flex justify-end">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 cursor-pointer rounded-lg font-medium border shadow-sm hover:bg-black/5 transition-colors"
                            style={{
                                background: "var(--admin-bg-card)",
                                color: "var(--admin-text)",
                                borderColor: "var(--admin-border)",
                            }}
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
