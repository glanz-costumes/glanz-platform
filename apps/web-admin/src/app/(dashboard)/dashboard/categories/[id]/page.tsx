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
import { useCategoriesStore } from "@/stores/use-categories-store";
import { EVENT_TYPES } from "@/lib/constants";
import { buildCategoryOptions, buildCategoryOptionsWithUncategorized, getDescendantIds } from "@/lib/categories";

interface ProductInCategory {
    id: string;
    name: string;
    primary_image_url: string | null;
    vendor: { id: string; store_name: string; email: string } | null;
    category: { id: string; name: string } | null;
}

export default function EditCategoryPage() {
    const router = useRouter();
    const params = useParams();
    const categoryId = params.id as string;
    const { getCategory, updateCategory, fetchAllCategories, allCategories } = useCategoriesStore();

    const [isLoading, setIsLoading] = React.useState(false);
    const [isFetching, setIsFetching] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);

    // Form state
    const [name, setName] = React.useState("");
    const [description, setDescription] = React.useState("");
    const [parentId, setParentId] = React.useState("");
    const [eventType, setEventType] = React.useState("");
    const [isActive, setIsActive] = React.useState(true);
    const [imageUrl, setImageUrl] = React.useState("");
    const [bannerUrl, setBannerUrl] = React.useState("");
    const [slug, setSlug] = React.useState("");
    const [createdAt, setCreatedAt] = React.useState("");

    // Products in this category (for listing and reassignment)
    const [productsInCategory, setProductsInCategory] = React.useState<ProductInCategory[]>([]);
    const [loadingProducts, setLoadingProducts] = React.useState(false);
    const [reassigningId, setReassigningId] = React.useState<string | null>(null);

    const getAuthToken = async () => {
        const supabase = createBrowserClient();
        const { data: { session } } = await supabase.auth.getSession();
        return session?.access_token ?? null;
    };

    const fetchProductsForCategory = React.useCallback(async () => {
        const token = await getAuthToken();
        if (!token) return;
        setLoadingProducts(true);
        try {
            const res = await fetch(
                `/api/products?categoryId=${encodeURIComponent(categoryId)}&limit=200`,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            if (!res.ok) throw new Error("Failed to fetch products");
            const data = await res.json();
            setProductsInCategory(data.products || []);
        } catch (err) {
            console.error("Products fetch:", err);
            toast.error("Failed to load products in this category");
            setProductsInCategory([]);
        } finally {
            setLoadingProducts(false);
        }
    }, [categoryId]);

    React.useEffect(() => {
        const init = async () => {
            setIsFetching(true);
            try {
                // Parallel fetch
                const [category] = await Promise.all([
                    getCategory(categoryId),
                    allCategories.length === 0 ? fetchAllCategories() : Promise.resolve(),
                ]);

                if (!category) {
                    toast.error("Category not found");
                    router.push("/dashboard/categories");
                    return;
                }

                setName(category.name);
                setDescription(category.description || "");
                setParentId(category.parent_id || "");
                setEventType(category.event_type || "");
                setIsActive(category.is_active);
                setImageUrl(category.image_url || "");
                setBannerUrl(category.banner_url || "");
                setSlug(category.slug || "");
                setCreatedAt(category.created_at || "");
            } catch (err) {
                console.error("Failed to load category:", err);
            } finally {
                setIsFetching(false);
            }
        };
        init();
    }, [categoryId, getCategory, fetchAllCategories, allCategories.length, router]);

    React.useEffect(() => {
        if (!isFetching && categoryId) fetchProductsForCategory();
    }, [isFetching, categoryId, fetchProductsForCategory]);

    // Parent category dropdown: exclude self and descendants to avoid circular refs
    const categoryOptions = React.useMemo(() => {
        const descendantIds = new Set(getDescendantIds(categoryId, allCategories));
        descendantIds.add(categoryId);
        return buildCategoryOptions(allCategories, descendantIds);
    }, [categoryId, allCategories]);

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        const data = {
            name: name.trim(),
            description: description.trim() || null,
            image_url: imageUrl.trim() || null,
            banner_url: bannerUrl.trim() || null,
            parent_id: parentId || null,
            event_type: eventType || null,
            is_active: isActive,
        };

        try {
            await updateCategory(categoryId, data);
            router.push("/dashboard/categories");
            router.refresh();
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            setError(message);
        } finally {
            setIsLoading(false);
        }
    };

    const reassignOptions = React.useMemo(
        () => buildCategoryOptionsWithUncategorized(allCategories, { uncategorizedLabel: "Uncategorized" }),
        [allCategories]
    );

    const handleReassignProduct = async (productId: string, newCategoryId: string) => {
        const token = await getAuthToken();
        if (!token) return;
        setReassigningId(productId);
        try {
            const res = await fetch(`/api/products/${productId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
                body: JSON.stringify({ category_id: newCategoryId || null }),
            });
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                throw new Error(data.error || "Failed to update");
            }
            toast.success("Product reassigned");
            await fetchProductsForCategory();
        } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to reassign product");
        } finally {
            setReassigningId(null);
        }
    };

    if (isFetching) {
        return (
            <div className="flex items-center justify-center py-16">
                <div
                    className="w-8 h-8 border-4 rounded-full animate-spin"
                    style={{
                        borderColor: "var(--admin-border)",
                        borderTopColor: "var(--admin-secondary)",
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
                    style={{ color: "var(--admin-secondary)" }}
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
                                    onChange={(e) => setDescription(e.target.value.slice(0, 200))}
                                    rows={3}
                                    placeholder="Brief description of this category..."
                                    className="w-full px-3 py-2 rounded-lg border outline-none resize-none"
                                    style={{ borderColor: "var(--admin-border)" }}
                                />
                                <div className="flex justify-end mt-1 text-[10px] font-medium" style={{ color: description.length >= 200 ? "var(--admin-error-dark)" : "var(--admin-text-muted)" }}>
                                    {description.length}/200 characters
                                </div>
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

                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium mb-1.5" style={{ color: "var(--admin-text)" }}>
                                    Banner Image
                                </label>
                                <p className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                                    Wide banner shown at the top of the category page on the customer site (recommended: 1200×400)
                                </p>
                                <ImageUpload value={bannerUrl} onChange={setBannerUrl} disabled={isLoading} />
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
                                    <option value="">None (Create as Category)</option>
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
                            style={{ background: "var(--admin-secondary)" }}
                        >
                            {isLoading ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </div>

            {/* Products in this category – list and reassign */}
            <div
                className="mt-8 rounded-xl p-4 md:p-6"
                style={{
                    background: "var(--admin-bg-card)",
                    boxShadow: "var(--admin-shadow)",
                }}
            >
                <h2 className="text-lg font-semibold mb-4" style={{ color: "var(--admin-text)" }}>
                    Products in this category
                </h2>
                <p className="text-sm mb-4" style={{ color: "var(--admin-text-muted)" }}>
                    Products assigned to this category or subcategory. Reassign via the dropdown to move a product to another category or Uncategorized.
                </p>
                {loadingProducts ? (
                    <div className="py-8 flex items-center justify-center" style={{ color: "var(--admin-text-muted)" }}>
                        <div
                            className="w-8 h-8 border-4 rounded-full animate-spin"
                            style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }}
                        />
                    </div>
                ) : productsInCategory.length === 0 ? (
                    <p className="py-6 text-sm" style={{ color: "var(--admin-text-muted)" }}>
                        No products assigned to this category.
                    </p>
                ) : (
                    <div className="overflow-x-auto rounded-lg border" style={{ borderColor: "var(--admin-border)" }}>
                        <table className="w-full text-sm">
                            <thead style={{ background: "var(--admin-bg)" }}>
                                <tr>
                                    <th className="px-4 py-3 text-left font-medium" style={{ color: "var(--admin-text-muted)" }}>Product</th>
                                    <th className="px-4 py-3 text-left font-medium" style={{ color: "var(--admin-text-muted)" }}>Vendor</th>
                                    <th className="px-4 py-3 text-left font-medium" style={{ color: "var(--admin-text-muted)" }}>Move to category</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y" style={{ borderColor: "var(--admin-border)" }}>
                                {productsInCategory.map((p) => (
                                    <tr key={p.id}>
                                        <td className="px-4 py-3">
                                            <Link
                                                href={`/dashboard/products/${p.id}`}
                                                className="font-medium hover:underline"
                                                style={{ color: "var(--admin-secondary)" }}
                                            >
                                                {p.name}
                                            </Link>
                                        </td>
                                        <td className="px-4 py-3" style={{ color: "var(--admin-text)" }}>
                                            {p.vendor?.store_name ?? "-"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <select
                                                value={p.category?.id ?? ""}
                                                onChange={(e) => handleReassignProduct(p.id, e.target.value)}
                                                disabled={reassigningId === p.id}
                                                className="px-3 py-1.5 rounded border text-sm max-w-[220px]"
                                                style={{
                                                    borderColor: "var(--admin-border)",
                                                    background: "var(--admin-bg-card)",
                                                    color: "var(--admin-text)",
                                                }}
                                            >
                                                {reassignOptions.map((opt) => (
                                                    <option key={opt.value || "uncat"} value={opt.value}>
                                                        {"  ".repeat(opt.indent)}{opt.indent > 0 ? "↳ " : ""}{opt.label}
                                                    </option>
                                                ))}
                                            </select>
                                            {reassigningId === p.id && (
                                                <span className="ml-2 text-xs" style={{ color: "var(--admin-text-muted)" }}>Updating...</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
