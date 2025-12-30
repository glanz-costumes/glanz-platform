/**
 * Categories List Page
 * Responsive with mobile card view and hierarchical display
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { createBrowserClient } from "@glanz/supabase-client";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CategoryDetailDialog } from "@/components/category-detail-dialog";
import Image from "next/image";

// Event types matching the database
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
}

// Status badge
function StatusBadge({ isActive }: { isActive: boolean }) {
    return (
        <span
            className="px-2.5 py-1 rounded-full text-xs font-medium"
            style={{
                background: isActive ? "var(--admin-success-light)" : "var(--admin-error-light)",
                color: isActive ? "var(--admin-success-dark)" : "var(--admin-error-dark)",
            }}
        >
            {isActive ? "Active" : "Inactive"}
        </span>
    );
}

// Event type badge
function EventBadge({ eventType }: { eventType: string | null }) {
    if (!eventType) return <span style={{ color: "var(--admin-text-muted)" }}>-</span>;

    const colors: Record<string, { bg: string; text: string }> = {
        school: { bg: "#dbeafe", text: "#1e40af" },
        wedding: { bg: "#fce7f3", text: "#9d174d" },
        dance: { bg: "#d1fae5", text: "#065f46" },
        theatre: { bg: "#fef3c7", text: "#92400e" },
        festival: { bg: "#ede9fe", text: "#5b21b6" },
        film: { bg: "#fee2e2", text: "#991b1b" },
        other: { bg: "#f3f4f6", text: "#374151" },
    };

    const style = colors[eventType] || colors.other;

    return (
        <span
            className="px-2 py-0.5 rounded text-xs font-medium capitalize"
            style={{ background: style.bg, color: style.text }}
        >
            {eventType}
        </span>
    );
}

// Action button component
function ActionButton({
    onClick,
    variant,
    disabled,
    children,
    className = "",
}: {
    onClick?: () => void;
    variant: "primary" | "success" | "warning" | "danger" | "ghost";
    disabled?: boolean;
    children: React.ReactNode;
    className?: string;
}) {
    const styles = {
        primary: { bg: "var(--admin-primary)", color: "#fff", border: "none" },
        success: { bg: "var(--admin-success)", color: "#fff", border: "none" },
        warning: { bg: "var(--admin-warning)", color: "#fff", border: "none" },
        danger: {
            bg: "transparent",
            color: "var(--admin-error)",
            border: "1px solid var(--admin-error)",
        },
        ghost: {
            bg: "transparent",
            color: "var(--admin-text)",
            border: "1px solid var(--admin-border)",
        },
    };
    const style = styles[variant];

    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={`px-3 cursor-pointer py-1.5 rounded-md text-xs font-medium transition-opacity disabled:opacity-50 ${className}`}
            style={{ background: style.bg, color: style.color, border: style.border }}
        >
            {children}
        </button>
    );
}

const ITEMS_PER_PAGE = 15;

export default function CategoriesPage() {
    const [categories, setCategories] = React.useState<Category[]>([]);
    const [allCategories, setAllCategories] = React.useState<Category[]>([]); // For parent lookup
    const [loading, setLoading] = React.useState(true);
    const [actionLoading, setActionLoading] = React.useState<string | null>(null);

    const [search, setSearch] = React.useState("");
    const [eventFilter, setEventFilter] = React.useState("");
    const [statusFilter, setStatusFilter] = React.useState("");
    const [parentFilter, setParentFilter] = React.useState("");
    const [currentPage, setCurrentPage] = React.useState(1);
    const [totalCount, setTotalCount] = React.useState(0);

    // Detail dialog state
    const [selectedCategory, setSelectedCategory] = React.useState<Category | null>(null);
    const [detailOpen, setDetailOpen] = React.useState(false);

    const [confirmState, setConfirmState] = React.useState<{
        open: boolean;
        title: string;
        message: string;
        variant: "danger" | "warning" | "default";
        onConfirm: () => void;
    }>({ open: false, title: "", message: "", variant: "default", onConfirm: () => {} });

    const searchTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);

    React.useEffect(() => {
        fetchCategories();
        fetchAllCategories();
    }, [currentPage, eventFilter, statusFilter, parentFilter]);

    React.useEffect(() => {
        if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = setTimeout(() => {
            setCurrentPage(1);
            fetchCategories();
        }, 300);
        return () => {
            if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
        };
    }, [search]);

    const getAuthToken = async () => {
        const supabase = createBrowserClient();
        const {
            data: { session },
        } = await supabase.auth.getSession();
        return session?.access_token;
    };

    const fetchAllCategories = async () => {
        try {
            const supabase = createBrowserClient();
            const { data } = await supabase.from("categories").select("*").eq("is_deleted", false).order("name");
            setAllCategories(data || []);
        } catch (err) {
            console.error("Failed to load all categories:", err);
        }
    };

    const fetchCategories = async () => {
        try {
            setLoading(true);
            const supabase = createBrowserClient();

            let query = supabase
                .from("categories")
                .select("*", { count: "exact" })
                .eq("is_deleted", false)
                .order("name", { ascending: true });

            if (eventFilter) query = query.eq("event_type", eventFilter);
            if (statusFilter !== "") query = query.eq("is_active", statusFilter === "true");
            if (parentFilter === "root") {
                query = query.is("parent_id", null);
            } else if (parentFilter) {
                query = query.eq("parent_id", parentFilter);
            }
            if (search.trim()) {
                query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
            }

            const from = (currentPage - 1) * ITEMS_PER_PAGE;
            query = query.range(from, from + ITEMS_PER_PAGE - 1);

            const { data, count } = await query;
            setCategories(data || []);
            setTotalCount(count || 0);
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "Unknown error";
            toast.error("Failed to load categories", { description: message });
        } finally {
            setLoading(false);
        }
    };

    const getParentName = (parentId: string | null) => {
        if (!parentId) return null;
        const parent = allCategories.find((c) => c.id === parentId);
        return parent?.name || null;
    };

    const toggleStatus = async (categoryId: string, currentStatus: boolean, categoryName: string) => {
        const newStatus = !currentStatus;
        const action = newStatus ? "activate" : "deactivate";

        setConfirmState({
            open: true,
            title: `${action.charAt(0).toUpperCase() + action.slice(1)} Category?`,
            message: `Are you sure you want to ${action} "${categoryName}"?`,
            variant: newStatus ? "default" : "warning",
            onConfirm: async () => {
                setConfirmState((s) => ({ ...s, open: false }));
                try {
                    setActionLoading(categoryId);
                    const token = await getAuthToken();

                    const response = await fetch(`/api/categories/${categoryId}`, {
                        method: "PATCH",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${token}`,
                        },
                        body: JSON.stringify({ is_active: newStatus }),
                    });

                    if (!response.ok) throw new Error((await response.json()).error);

                    setCategories(categories.map((c) => (c.id === categoryId ? { ...c, is_active: newStatus } : c)));
                    toast.success(`Category ${action}d`, {
                        description: `${categoryName} has been ${action}d.`,
                    });
                } catch (err: unknown) {
                    const message = err instanceof Error ? err.message : "Unknown error";
                    toast.error(`Failed to ${action}`, { description: message });
                } finally {
                    setActionLoading(null);
                }
            },
        });
    };

    const deleteCategory = async (categoryId: string, categoryName: string) => {
        setConfirmState({
            open: true,
            title: "Delete Category?",
            message: `This will permanently delete "${categoryName}". Categories with subcategories or products cannot be deleted.`,
            variant: "danger",
            onConfirm: async () => {
                setConfirmState((s) => ({ ...s, open: false }));
                try {
                    setActionLoading(categoryId);
                    const token = await getAuthToken();

                    const response = await fetch(`/api/categories/${categoryId}`, {
                        method: "DELETE",
                        headers: { Authorization: `Bearer ${token}` },
                    });

                    if (!response.ok) throw new Error((await response.json()).error);

                    setCategories(categories.filter((c) => c.id !== categoryId));
                    setTotalCount((prev) => prev - 1);
                    toast.success("Category deleted", {
                        description: `${categoryName} has been deleted.`,
                    });
                } catch (err: unknown) {
                    const message = err instanceof Error ? err.message : "Unknown error";
                    toast.error("Failed to delete", { description: message });
                } finally {
                    setActionLoading(null);
                }
            },
        });
    };

    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    // Get root categories for the parent filter dropdown
    const rootCategories = allCategories.filter((c) => !c.parent_id);

    return (
        <div>
            <ConfirmDialog
                open={confirmState.open}
                title={confirmState.title}
                message={confirmState.message}
                variant={confirmState.variant}
                confirmText={confirmState.variant === "danger" ? "Delete" : "Confirm"}
                onConfirm={confirmState.onConfirm}
                onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
            />

            <CategoryDetailDialog
                open={detailOpen}
                category={selectedCategory}
                parentName={selectedCategory ? getParentName(selectedCategory.parent_id) : null}
                onClose={() => setDetailOpen(false)}
            />

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-xl md:text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                        Categories
                    </h1>
                    <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                        {totalCount} total categories
                    </p>
                </div>
                <Link
                    href="/dashboard/categories/new"
                    className="px-4 py-2.5 rounded-lg font-medium text-white inline-flex items-center justify-center gap-2"
                    style={{ background: "var(--admin-primary)" }}
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Category
                </Link>
            </div>

            {/* Search & Filter */}
            <div
                className="flex flex-col sm:flex-row gap-3 mb-6 p-4 rounded-xl"
                style={{
                    background: "var(--admin-bg-card)",
                    boxShadow: "var(--admin-shadow)",
                }}
            >
                <div className="flex-1 relative">
                    <svg
                        className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="var(--admin-text-muted)"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                    </svg>
                    <input
                        type="text"
                        placeholder="Search categories..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border outline-none text-sm"
                        style={{ borderColor: "var(--admin-border)" }}
                    />
                </div>
                <select
                    value={eventFilter}
                    onChange={(e) => {
                        setEventFilter(e.target.value);
                        setCurrentPage(1);
                    }}
                    className="px-4 py-2.5 rounded-lg border outline-none text-sm"
                    style={{
                        borderColor: "var(--admin-border)",
                        background: "var(--admin-bg-card)",
                    }}
                >
                    <option value="">All Events</option>
                    {EVENT_TYPES.map((et) => (
                        <option key={et.value} value={et.value}>
                            {et.label}
                        </option>
                    ))}
                </select>
                <select
                    value={parentFilter}
                    onChange={(e) => {
                        setParentFilter(e.target.value);
                        setCurrentPage(1);
                    }}
                    className="px-4 py-2.5 rounded-lg border outline-none text-sm"
                    style={{
                        borderColor: "var(--admin-border)",
                        background: "var(--admin-bg-card)",
                    }}
                >
                    <option value="">All Levels</option>
                    <option value="root">Root Categories</option>
                    {rootCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                            ↳ {cat.name}
                        </option>
                    ))}
                </select>
                <select
                    value={statusFilter}
                    onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setCurrentPage(1);
                    }}
                    className="px-4 py-2.5 rounded-lg border outline-none text-sm"
                    style={{
                        borderColor: "var(--admin-border)",
                        background: "var(--admin-bg-card)",
                    }}
                >
                    <option value="">All Status</option>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                </select>
            </div>

            {/* Content */}
            <div
                className="rounded-xl overflow-hidden"
                style={{
                    background: "var(--admin-bg-card)",
                    boxShadow: "var(--admin-shadow)",
                }}
            >
                {loading ? (
                    <div className="flex items-center justify-center py-16">
                        <div
                            className="w-8 h-8 border-4 rounded-full animate-spin"
                            style={{
                                borderColor: "var(--admin-border)",
                                borderTopColor: "var(--admin-primary)",
                            }}
                        />
                    </div>
                ) : categories.length > 0 ? (
                    <>
                        {/* Desktop Table */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full">
                                <thead style={{ background: "var(--admin-bg)" }}>
                                    <tr>
                                        <th
                                            className="text-left px-4 py-3 text-xs font-semibold uppercase"
                                            style={{ color: "var(--admin-text-muted)" }}
                                        >
                                            Category
                                        </th>
                                        <th
                                            className="text-left px-4 py-3 text-xs font-semibold uppercase"
                                            style={{ color: "var(--admin-text-muted)" }}
                                        >
                                            Parent
                                        </th>
                                        <th
                                            className="text-left px-4 py-3 text-xs font-semibold uppercase"
                                            style={{ color: "var(--admin-text-muted)" }}
                                        >
                                            Event Type
                                        </th>

                                        <th
                                            className="text-left px-4 py-3 text-xs font-semibold uppercase"
                                            style={{ color: "var(--admin-text-muted)" }}
                                        >
                                            Status
                                        </th>
                                        <th
                                            className="text-right px-4 py-3 text-xs font-semibold uppercase"
                                            style={{ color: "var(--admin-text-muted)" }}
                                        >
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {categories.map((category) => (
                                        <tr
                                            key={category.id}
                                            style={{ borderTop: "1px solid var(--admin-border)" }}
                                            className="hover:bg-gray-50/50 cursor-pointer transition-colors"
                                            onClick={(e) => {
                                                // Prevent opening if clicking on actions or buttons
                                                if (
                                                    (e.target as HTMLElement).closest("button") ||
                                                    (e.target as HTMLElement).closest("a")
                                                ) {
                                                    return;
                                                }
                                                setSelectedCategory(category);
                                                setDetailOpen(true);
                                            }}
                                        >
                                            <td className="px-4 py-4">
                                                <div className="flex items-center gap-3">
                                                    {category.image_url ? (
                                                 <Image
                                                    src={category.image_url}
                                                    alt={category.name}
                                                    width={40} 
                                                    height={40}
                                                    className="rounded-lg object-cover"
                                                    />
                                                    ) : (
                                                        <div
                                                            className="w-10 h-10 rounded-lg flex items-center justify-center"
                                                            style={{ background: "var(--admin-bg)" }}
                                                        >
                                                            <svg
                                                                className="w-5 h-5"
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
                                                    <div>
                                                        <p className="font-medium" style={{ color: "var(--admin-text)" }}>
                                                            {category.name}
                                                        </p>
                                                        <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                                            {category.slug}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                                {getParentName(category.parent_id) || <span className="italic">Root</span>}
                                            </td>
                                            <td className="px-4 py-4">
                                                <EventBadge eventType={category.event_type} />
                                            </td>
                                            <td className="px-4 py-4">
                                                <StatusBadge isActive={category.is_active} />
                                            </td>
                                            <td className="px-4 py-4">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Link href={`/dashboard/categories/${category.id}`}>
                                                        <ActionButton variant="ghost">Edit</ActionButton>
                                                    </Link>
                                                    <ActionButton
                                                        variant={category.is_active ? "warning" : "success"}
                                                        onClick={() =>
                                                            toggleStatus(category.id, category.is_active, category.name)
                                                        }
                                                        disabled={actionLoading === category.id}
                                                    >
                                                        {category.is_active ? "Deactivate" : "Activate"}
                                                    </ActionButton>
                                                    <ActionButton
                                                        variant="danger"
                                                        onClick={() => deleteCategory(category.id, category.name)}
                                                        disabled={actionLoading === category.id}
                                                    >
                                                        Delete
                                                    </ActionButton>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card View */}
                        <div className="md:hidden divide-y" style={{ borderColor: "var(--admin-border)" }}>
                            {categories.map((category) => (
                                <div
                                    key={category.id}
                                    className="p-4 cursor-pointer hover:bg-gray-50/50 transition-colors"
                                    onClick={(e) => {
                                        // Prevent opening if clicking on actions or buttons
                                        if (
                                            (e.target as HTMLElement).closest("button") ||
                                            (e.target as HTMLElement).closest("a")
                                        ) {
                                            return;
                                        }
                                        setSelectedCategory(category);
                                        setDetailOpen(true);
                                    }}
                                >
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            {category.image_url ? (
                                                <Image
                                                    src={category.image_url}
                                                    alt={category.name}
                                                    width={48} 
                                                    height={48}
                                                    className="rounded-lg object-cover"
                                                />
                                            ) : (
                                                <div
                                                    className="w-12 h-12 rounded-lg flex items-center justify-center"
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
                                            <div>
                                                <p className="font-medium" style={{ color: "var(--admin-text)" }}>
                                                    {category.name}
                                                </p>
                                                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                                    {getParentName(category.parent_id) || "Root Category"}
                                                </p>
                                            </div>
                                        </div>
                                        <StatusBadge isActive={category.is_active} />
                                    </div>
                                    <div
                                        className="flex items-center gap-3 mb-3"
                                        style={{ color: "var(--admin-text-muted)" }}
                                    >
                                        <EventBadge eventType={category.event_type} />
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <Link href={`/dashboard/categories/${category.id}`} className="flex-1">
                                            <ActionButton variant="ghost" className="w-full">
                                                Edit
                                            </ActionButton>
                                        </Link>
                                        <ActionButton
                                            variant={category.is_active ? "warning" : "success"}
                                            onClick={() => toggleStatus(category.id, category.is_active, category.name)}
                                            disabled={actionLoading === category.id}
                                            className="flex-1"
                                        >
                                            {category.is_active ? "Deactivate" : "Activate"}
                                        </ActionButton>
                                        <ActionButton
                                            variant="danger"
                                            onClick={() => deleteCategory(category.id, category.name)}
                                            disabled={actionLoading === category.id}
                                            className="flex-1"
                                        >
                                            Delete
                                        </ActionButton>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div
                                className="flex items-center justify-between px-4 py-3"
                                style={{ borderTop: "1px solid var(--admin-border)" }}
                            >
                                <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                    {currentPage}/{totalPages}
                                </span>
                                <div className="flex gap-1">
                                    <button
                                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                        disabled={currentPage === 1}
                                        className={`${
                                            currentPage === 1 ? "" : "cursor-pointer"
                                        } px-3 py-1.5 rounded text-sm disabled:opacity-40`}
                                        style={{ border: "1px solid var(--admin-border)" }}
                                    >
                                        ←
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                        disabled={currentPage === totalPages}
                                        className={`${
                                            currentPage === totalPages ? "" : "cursor-pointer"
                                        } px-3 py-1.5 rounded text-sm disabled:opacity-40`}
                                        style={{ border: "1px solid var(--admin-border)" }}
                                    >
                                        →
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                ) : (
                    <div className="py-16 text-center">
                        <svg
                            className="w-12 h-12 mx-auto mb-4"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="var(--admin-text-muted)"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={1}
                                d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
                            />
                        </svg>
                        <p className="font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                            {search || eventFilter || statusFilter || parentFilter
                                ? "No categories found"
                                : "No categories yet"}
                        </p>
                        <p className="text-sm mb-4" style={{ color: "var(--admin-text-muted)" }}>
                            {search || eventFilter || statusFilter || parentFilter
                                ? "Try different filters"
                                : "Create your first category"}
                        </p>
                        {!search && !eventFilter && !statusFilter && !parentFilter && (
                            <Link
                                href="/dashboard/categories/new"
                                className="px-4 py-2 rounded-lg text-white font-medium"
                                style={{ background: "var(--admin-primary)" }}
                            >
                                + Add Category
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
