"use client";

import Image from "next/image";
import * as React from "react";
import Link from "next/link";
import { createBrowserClient } from "@glanz/supabase-client";
import { toast } from "sonner";
import type { Category } from "@/lib/categories";

interface CategoryDetailDialogProps {
    open: boolean;
    category: Category | null;
    parentName: string | null;
    onClose: () => void;
    onDelete?: (categoryId: string) => void;
    onRefresh?: () => void;
    onCategorySelect?: (category: Category) => void;
}

export function CategoryDetailDialog({ 
    open, 
    category, 
    parentName, 
    onClose,
    onDelete,
    onRefresh,
    onCategorySelect
}: CategoryDetailDialogProps) {
    const [subcategories, setSubcategories] = React.useState<Category[]>([]);
    const [loadingSubcategories, setLoadingSubcategories] = React.useState(false);
    const [deleting, setDeleting] = React.useState<string | null>(null);
    const [showDeleteConfirm, setShowDeleteConfirm] = React.useState<string | null>(null);

    // Fetch subcategories when category changes
    React.useEffect(() => {
        if (open && category) {
            fetchSubcategories(category.id);
        } else {
            setSubcategories([]);
        }
    }, [open, category?.id]);

    const fetchSubcategories = async (categoryId: string) => {
        setLoadingSubcategories(true);
        try {
            const supabase = createBrowserClient();
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            const { data: { session } } = await supabase.auth.getSession();
            if (userError || !user || !session?.access_token) return;
            const res = await fetch(
                `/api/categories?parent_id=${encodeURIComponent(categoryId)}&limit=100`,
                { headers: { Authorization: `Bearer ${session.access_token}` } }
            );
            if (!res.ok) throw new Error("Failed to fetch");
            const json = await res.json();
            setSubcategories(json.categories || []);
        } catch (error) {
            console.error("Failed to fetch subcategories:", error);
            toast.error("Failed to load subcategories");
        } finally {
            setLoadingSubcategories(false);
        }
    };

    const handleDelete = async (categoryId: string, categoryName: string) => {
        if (showDeleteConfirm !== categoryId) {
            setShowDeleteConfirm(categoryId);
            return;
        }

        setDeleting(categoryId);
        try {
            const supabase = createBrowserClient();
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            const { data: { session } } = await supabase.auth.getSession();
            if (userError || !user || !session?.access_token) throw new Error("Session expired");

            const response = await fetch(`/api/categories/${categoryId}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${session.access_token}` },
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error || "Failed to delete category");
            }

            toast.success("Category deleted successfully");
            setShowDeleteConfirm(null);
            
            // If deleting a subcategory, refresh the list
            if (onRefresh) {
                onRefresh();
            }
            
            // If deleting the main category, close dialog
            if (categoryId === category?.id) {
                onClose();
            } else {
                // Refresh subcategories list
                if (category) {
                    fetchSubcategories(category.id);
                }
            }

            if (onDelete) {
                onDelete(categoryId);
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : "Unknown error";
            toast.error("Failed to delete category", { description: message });
        } finally {
            setDeleting(null);
        }
    };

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
                    <div className="flex items-center gap-3">
                        {parentName && onCategorySelect && category.parent_id && (
                            <button
                                onClick={async () => {
                                    // Fetch parent category and show it
                                    try {
                                        const supabase = createBrowserClient();
                                        const { data: parentCategory } = await supabase
                                            .from("categories")
                                            .select("*")
                                            .eq("id", category.parent_id)
                                            .single();
                                        
                                        if (parentCategory) {
                                            onCategorySelect(parentCategory);
                                        }
                                    } catch (error) {
                                        console.error("Failed to fetch parent category:", error);
                                        toast.error("Failed to load parent category");
                                    }
                                }}
                                className="p-2 rounded-lg hover:bg-black/5 transition-colors cursor-pointer"
                                style={{ color: "var(--admin-text-muted)" }}
                                title="Back to parent category"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                        )}
                        <div>
                            <h2 className="text-xl font-bold" style={{ color: "var(--admin-text)" }}>
                                {parentName ? "Subcategory Details" : "Category Details"}
                            </h2>
                            {parentName && (
                                <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                                    Parent: {parentName}
                                </p>
                            )}
                        </div>
                    </div>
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
                                    Type
                                </label>
                                <p className="text-sm" style={{ color: "var(--admin-text)" }}>
                                    {parentName ? (
                                        <span>Subcategory of <span className="font-medium">{parentName}</span></span>
                                    ) : (
                                        <span className="font-medium">Category</span>
                                    )}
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

                    {/* Subcategories Section */}
                    <div className="mt-8 pt-6 border-t" style={{ borderColor: "var(--admin-border)" }}>
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                                Subcategories
                                {subcategories.length > 0 && (
                                    <span className="ml-2 text-sm font-normal" style={{ color: "var(--admin-text-muted)" }}>
                                        ({subcategories.length})
                                    </span>
                                )}
                            </h3>
                            <Link
                                href={`/dashboard/categories/new?parent_id=${category.id}`}
                                className="px-3 py-1.5 text-sm rounded-lg font-medium text-white"
                                style={{ background: "var(--admin-secondary)" }}
                            >
                                + Add Subcategory
                            </Link>
                        </div>

                        {loadingSubcategories ? (
                            <div className="flex items-center justify-center py-8">
                                <div
                                    className="w-6 h-6 border-2 rounded-full animate-spin"
                                    style={{
                                        borderColor: "var(--admin-border)",
                                        borderTopColor: "var(--admin-secondary)",
                                    }}
                                />
                            </div>
                        ) : subcategories.length > 0 ? (
                            <div className="space-y-3">
                                {subcategories.map((subcategory) => (
                                    <div
                                        key={subcategory.id}
                                        className="p-4 rounded-lg border hover:bg-black/5 transition-colors"
                                        style={{ borderColor: "var(--admin-border)" }}
                                    >
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex items-center gap-3 flex-1">
                                                {subcategory.image_url ? (
                                                    <Image
                                                        src={subcategory.image_url}
                                                        alt={subcategory.name}
                                                        width={48}
                                                        height={48}
                                                        className="rounded-lg object-cover"
                                                    />
                                                ) : (
                                                    <div
                                                        className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0"
                                                        style={{ background: "var(--admin-bg)" }}
                                                    >
                                                        <svg
                                                            className="w-6 h-6"
                                                            fill="none"
                                                            viewBox="0 0 24 24"
                                                            stroke="var(--admin-text-muted)"
                                                        >
                                                            <path
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                                strokeWidth={1.5}
                                                                d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                                                            />
                                                        </svg>
                                                    </div>
                                                )}
                                                    <div className="flex-1 min-w-0">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <p 
                                                            className="font-medium cursor-pointer hover:underline"
                                                            style={{ color: "var(--admin-secondary)" }}
                                                            onClick={() => {
                                                                if (onCategorySelect) {
                                                                    // Open subcategory in detail dialog
                                                                    onCategorySelect(subcategory);
                                                                } else {
                                                                    // Fallback: navigate to edit page
                                                                    window.location.href = `/dashboard/categories/${subcategory.id}`;
                                                                }
                                                            }}
                                                        >
                                                            {subcategory.name}
                                                        </p>
                                                        <span
                                                            className="px-2 py-0.5 rounded text-xs font-medium"
                                                            style={{
                                                                background: "var(--admin-info-light)",
                                                                color: "var(--admin-info-dark)",
                                                            }}
                                                        >
                                                            Subcategory
                                                        </span>
                                                    </div>
                                                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                                        {subcategory.slug}
                                                    </p>
                                                    {subcategory.description && (
                                                        <p className="text-xs mt-1 line-clamp-2" style={{ color: "var(--admin-text-muted)" }}>
                                                            {subcategory.description}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <Link href={`/dashboard/categories/${subcategory.id}`}>
                                                    <button
                                                        className="px-3 py-1.5 text-xs rounded-lg font-medium border transition-colors hover:bg-black/5"
                                                        style={{
                                                            borderColor: "var(--admin-border)",
                                                            color: "var(--admin-text)",
                                                        }}
                                                    >
                                                        Edit
                                                    </button>
                                                </Link>
                                                <button
                                                    onClick={() => handleDelete(subcategory.id, subcategory.name)}
                                                    disabled={deleting === subcategory.id}
                                                    className="px-3 py-1.5 text-xs rounded-lg font-medium transition-colors disabled:opacity-50"
                                                    style={{
                                                        background: showDeleteConfirm === subcategory.id 
                                                            ? "var(--admin-error-dark)" 
                                                            : "transparent",
                                                        color: showDeleteConfirm === subcategory.id 
                                                            ? "#fff" 
                                                            : "var(--admin-error)",
                                                        border: `1px solid ${showDeleteConfirm === subcategory.id ? "var(--admin-error-dark)" : "var(--admin-error)"}`,
                                                    }}
                                                >
                                                    {deleting === subcategory.id 
                                                        ? "Deleting..." 
                                                        : showDeleteConfirm === subcategory.id 
                                                        ? "Confirm Delete" 
                                                        : "Delete"}
                                                </button>
                                                {showDeleteConfirm === subcategory.id && (
                                                    <button
                                                        onClick={() => setShowDeleteConfirm(null)}
                                                        className="px-3 py-1.5 text-xs rounded-lg font-medium border transition-colors hover:bg-black/5"
                                                        style={{
                                                            borderColor: "var(--admin-border)",
                                                            color: "var(--admin-text)",
                                                        }}
                                                    >
                                                        Cancel
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-8 rounded-lg border-2 border-dashed" style={{ borderColor: "var(--admin-border)" }}>
                                <svg
                                    className="w-12 h-12 mx-auto mb-3"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="var(--admin-text-muted)"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={1.5}
                                        d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                                    />
                                </svg>
                                <p className="text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                    No subcategories yet
                                </p>
                                <p className="text-xs mb-4" style={{ color: "var(--admin-text-muted)" }}>
                                    Create subcategories to organize products under this category
                                </p>
                                <Link
                                    href={`/dashboard/categories/new?parent_id=${category.id}`}
                                    className="inline-block px-4 py-2 text-sm rounded-lg font-medium text-white"
                                    style={{ background: "var(--admin-secondary)" }}
                                >
                                    + Add Subcategory
                                </Link>
                            </div>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div
                    className="p-6 border-t bg-black/5"
                    style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                >
                    <div className="flex items-center justify-between">
                        <div>
                            {showDeleteConfirm === category.id && (
                                <button
                                    onClick={() => setShowDeleteConfirm(null)}
                                    className="px-4 py-2 mr-2 rounded-lg font-medium border transition-colors hover:bg-black/5"
                                    style={{
                                        borderColor: "var(--admin-border)",
                                        color: "var(--admin-text)",
                                    }}
                                >
                                    Cancel
                                </button>
                            )}
                        </div>
                        <div className="flex items-center gap-3">
                            <Link href={`/dashboard/categories/${category.id}`}>
                                <button
                                    className="px-4 py-2 rounded-lg font-medium border shadow-sm hover:bg-black/5 transition-colors"
                                    style={{
                                        background: "var(--admin-bg-card)",
                                        color: "var(--admin-text)",
                                        borderColor: "var(--admin-border)",
                                    }}
                                >
                                    Edit Category
                                </button>
                            </Link>
                            <button
                                onClick={() => handleDelete(category.id, category.name)}
                                disabled={deleting === category.id}
                                className="px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
                                style={{
                                    background: showDeleteConfirm === category.id 
                                        ? "var(--admin-error-dark)" 
                                        : "transparent",
                                    color: showDeleteConfirm === category.id 
                                        ? "#fff" 
                                        : "var(--admin-error)",
                                    border: `1px solid ${showDeleteConfirm === category.id ? "var(--admin-error-dark)" : "var(--admin-error)"}`,
                                }}
                            >
                                {deleting === category.id 
                                    ? "Deleting..." 
                                    : showDeleteConfirm === category.id 
                                    ? "Confirm Delete" 
                                    : "Delete Category"}
                            </button>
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
        </div>
    );
}
