/**
 * Edit Category Page
 * Form to update an existing product category
 */

"use client";

import * as React from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import { ImageUpload } from "@/components/image-upload";

// Event types matching the database enum
const EVENT_TYPES = [
    { value: "school", label: "School" },
    { value: "wedding", label: "Wedding" },
    { value: "dance", label: "Dance" },
    { value: "theatre", label: "Theatre" },
    { value: "festival", label: "Festival" },
    { value: "film", label: "Film" },
    { value: "other", label: "Other" },
];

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
    updated_at: string;
}

export default function EditCategoryPage() {
    const router = useRouter();
    const params = useParams();
    const categoryId = params.id as string;

    const [isLoading, setIsLoading] = React.useState(false);
    const [isFetching, setIsFetching] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);
    const [categories, setCategories] = React.useState<Category[]>([]);

    // Form state
    const [name, setName] = React.useState("");
    const [description, setDescription] = React.useState("");
    const [parentId, setParentId] = React.useState("");
    const [eventType, setEventType] = React.useState("");
    const [isActive, setIsActive] = React.useState(true);
    const [imageUrl, setImageUrl] = React.useState("");
    const [slug, setSlug] = React.useState("");
    const [createdAt, setCreatedAt] = React.useState("");

    React.useEffect(() => {
        fetchCategory();
        fetchCategories();
    }, [categoryId]);

    const fetchCategory = async () => {
        try {
            setIsFetching(true);
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                router.push("/login");
                return;
            }

            const response = await fetch(`/api/categories/${categoryId}`, {
                headers: {
                    Authorization: `Bearer ${session.access_token}`,
                },
            });

            if (!response.ok) {
                if (response.status === 404) {
                    toast.error("Category not found");
                    router.push("/dashboard/categories");
                    return;
                }
                throw new Error("Failed to load category");
            }

            const { category } = await response.json();

            setName(category.name);
            setDescription(category.description || "");
            setParentId(category.parent_id || "");
            setEventType(category.event_type || "");
            setIsActive(category.is_active);
            setImageUrl(category.image_url || "");
            setSlug(category.slug);
            setCreatedAt(category.created_at);
        } catch (err) {
            console.error("Failed to load category:", err);
            toast.error("Failed to load category");
        } finally {
            setIsFetching(false);
        }
    };

    const fetchCategories = async () => {
        try {
            const supabase = createBrowserClient();
            const { data } = await supabase
                .from("categories")
                .select("id, name, parent_id, slug, description, image_url, event_type, is_active, created_at, updated_at")
                .neq("id", categoryId) // Exclude current category
                .eq("is_deleted", false)
                .order("name");
            setCategories((data as Category[]) || []);
        } catch (err) {
            console.error("Failed to load categories:", err);
        }
    };

    // Build hierarchical category options (excluding current category and its children)
    const buildCategoryOptions = () => {
        // Find all descendants of current category (to exclude them)
        const getDescendantIds = (parentId: string): string[] => {
            const children = categories.filter((c) => c.parent_id === parentId);
            const ids: string[] = [];
            children.forEach((child) => {
                ids.push(child.id);
                ids.push(...getDescendantIds(child.id));
            });
            return ids;
        };

        const descendantIds = new Set(getDescendantIds(categoryId));
        const availableCategories = categories.filter((c) => !descendantIds.has(c.id));

        const rootCategories = availableCategories.filter((c) => !c.parent_id);
        const options: { value: string; label: string; indent: number }[] = [];

        const addCategory = (cat: Category, indent: number) => {
            options.push({
                value: cat.id,
                label: cat.name,
                indent,
            });
            const children = availableCategories.filter((c) => c.parent_id === cat.id);
            children.forEach((child) => addCategory(child, indent + 1));
        };

        rootCategories.forEach((cat) => addCategory(cat, 0));
        return options;
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        const data = {
            name: name.trim(),
            description: description.trim() || null,
            image_url: imageUrl.trim() || null,
            parent_id: parentId || null,
            event_type: eventType || null,
            is_active: isActive,
        };

        try {
            const supabase = createBrowserClient();
            const {
                data: { session },
            } = await supabase.auth.getSession();

            if (!session?.access_token) {
                setError("Session expired. Please login again.");
                return;
            }

            const response = await fetch(`/api/categories/${categoryId}`, {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${session.access_token}`,
                },
                body: JSON.stringify(data),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to update category");
            }

            toast.success("Category updated", {
                description: `${name} has been updated successfully.`,
            });
            router.push("/dashboard/categories");
            router.refresh();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    const categoryOptions = buildCategoryOptions();

    if (isFetching) {
        return (
            <div className="flex items-center justify-center py-16">
                <div
                    className="w-8 h-8 border-4 rounded-full animate-spin"
                    style={{
                        borderColor: "var(--admin-border)",
                        borderTopColor: "var(--admin-primary)",
                    }}
                />
            </div>
        );
    }

    return (
        <div>
            {/* Breadcrumb */}
            <div className="mb-6">
                <Link
                    href="/dashboard/categories"
                    className="text-sm flex items-center gap-1"
                    style={{ color: "var(--admin-primary)" }}
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                    Back to Categories
                </Link>
            </div>

            {/* Page Header */}
            <div className="mb-6">
                <h1 className="text-xl md:text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                    Edit Category
                </h1>
                <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                    Update category details • Slug: {slug}
                </p>
            </div>

            {/* Form */}
            <div
                className="rounded-xl p-4 md:p-6"
                style={{
                    background: "var(--admin-bg-card)",
                    boxShadow: "var(--admin-shadow)",
                }}
            >
                <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Basic Details */}
                    <div>
                        <h3
                            className="text-sm font-semibold uppercase tracking-wider mb-4"
                            style={{ color: "var(--admin-text-muted)" }}
                        >
                            Basic Details
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                                    Category Name <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                    placeholder="e.g., School Day Costumes"
                                    className="w-full px-3 py-2 rounded-lg border outline-none"
                                    style={{ borderColor: "var(--admin-border)" }}
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                                    Description
                                </label>
                                <textarea
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    rows={3}
                                    placeholder="Brief description of this category..."
                                    className="w-full px-3 py-2 rounded-lg border outline-none resize-none"
                                    style={{ borderColor: "var(--admin-border)" }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Organization */}
                    <div>
                        <h3
                            className="text-sm font-semibold uppercase tracking-wider mb-4"
                            style={{ color: "var(--admin-text-muted)" }}
                        >
                            Organization
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                                    Category Image
                                </label>
                                <ImageUpload value={imageUrl} onChange={setImageUrl} disabled={isLoading} />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                                    Parent Category
                                </label>
                                <select
                                    value={parentId}
                                    onChange={(e) => setParentId(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg border outline-none"
                                    style={{
                                        borderColor: "var(--admin-border)",
                                        background: "var(--admin-bg-card)",
                                    }}
                                >
                                    <option value="">None (Root Category)</option>
                                    {categoryOptions.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {"  ".repeat(opt.indent)}
                                            {opt.indent > 0 ? "↳ " : ""}
                                            {opt.label}
                                        </option>
                                    ))}
                                </select>
                                <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>
                                    Only categories that won&apos;t create circular references are shown
                                </p>
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                                    Event Type
                                </label>
                                <select
                                    value={eventType}
                                    onChange={(e) => setEventType(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg border outline-none"
                                    style={{
                                        borderColor: "var(--admin-border)",
                                        background: "var(--admin-bg-card)",
                                    }}
                                >
                                    <option value="">No specific event</option>
                                    {EVENT_TYPES.map((et) => (
                                        <option key={et.value} value={et.value}>
                                            {et.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex items-center gap-3 pt-6">
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={isActive}
                                        onChange={(e) => setIsActive(e.target.checked)}
                                        className="sr-only peer"
                                    />
                                    <div
                                        className="w-11 h-6 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all"
                                        style={{
                                            background: isActive ? "var(--admin-success)" : "var(--admin-border)",
                                        }}
                                    />
                                </label>
                                <span className="text-sm font-medium" style={{ color: "var(--admin-text)" }}>
                                    Active Category
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Metadata */}
                    <div className="p-4 rounded-lg" style={{ background: "var(--admin-bg)" }}>
                        <div className="flex flex-wrap gap-6 text-sm">
                            <div>
                                <span style={{ color: "var(--admin-text-muted)" }}>Slug:</span>{" "}
                                <span style={{ color: "var(--admin-text)" }}>{slug}</span>
                            </div>
                            <div>
                                <span style={{ color: "var(--admin-text-muted)" }}>Created:</span>{" "}
                                <span style={{ color: "var(--admin-text)" }}>
                                    {createdAt
                                        ? new Date(createdAt).toLocaleDateString("en-IN", {
                                              day: "numeric",
                                              month: "short",
                                              year: "numeric",
                                          })
                                        : "-"}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Error */}
                    {error && (
                        <div
                            className="p-3 rounded-lg text-sm"
                            style={{
                                background: "var(--admin-error-light)",
                                color: "var(--admin-error-dark)",
                            }}
                        >
                            {error}
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3 pt-4">
                        <Link
                            href="/dashboard/categories"
                            className="px-6 py-2.5 rounded-lg font-medium text-center"
                            style={{
                                background: "var(--admin-bg)",
                                color: "var(--admin-text)",
                                border: "1px solid var(--admin-border)",
                            }}
                        >
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="px-6 py-2.5 rounded-lg font-medium text-white disabled:opacity-60"
                            style={{ background: "var(--admin-primary)" }}
                        >
                            {isLoading ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
