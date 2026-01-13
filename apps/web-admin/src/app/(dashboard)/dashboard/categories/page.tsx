/**
 * Categories List Page
 * Responsive with mobile card view and hierarchical display
 */

"use client";

import * as React from "react";
import Link from "next/link";
// import { toast } from "sonner"; // Removed as store handles it
import { createBrowserClient } from "@glanz/supabase-client";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CategoryDetailDialog } from "@/components/category-detail-dialog";
import Image from "next/image";
import { useCategoriesStore, Category } from "@/stores/use-categories-store";
import { EVENT_TYPES } from "@/lib/constants";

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
        primary: { bg: "var(--admin-secondary)", color: "#fff", border: "none" },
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
    // Use Zustand selectors to prevent unnecessary re-renders
    const categories = useCategoriesStore((state) => state.categories);
    const allCategories = useCategoriesStore((state) => state.allCategories);
    const totalCount = useCategoriesStore((state) => state.totalCount);
    const loading = useCategoriesStore((state) => state.loading);
    const search = useCategoriesStore((state) => state.search);
    const eventFilter = useCategoriesStore((state) => state.eventFilter);
    const statusFilter = useCategoriesStore((state) => state.statusFilter);
    const parentFilter = useCategoriesStore((state) => state.parentFilter);
    const currentPage = useCategoriesStore((state) => state.currentPage);
    const setSearch = useCategoriesStore((state) => state.setSearch);
    const setDebouncedSearch = useCategoriesStore((state) => state.setDebouncedSearch);
    const setEventFilter = useCategoriesStore((state) => state.setEventFilter);
    const setStatusFilter = useCategoriesStore((state) => state.setStatusFilter);
    const setParentFilter = useCategoriesStore((state) => state.setParentFilter);
    const setCurrentPage = useCategoriesStore((state) => state.setCurrentPage);
    const fetchCategories = useCategoriesStore((state) => state.fetchCategories);
    const fetchAllCategories = useCategoriesStore((state) => state.fetchAllCategories);
    const updateCategory = useCategoriesStore((state) => state.updateCategory);
    const storeDeleteCategory = useCategoriesStore((state) => state.deleteCategory);

    const [actionLoading, setActionLoading] = React.useState<string | null>(null);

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

    // Handle search debouncing - Bridge between UI search and Store debouncedSearch
    React.useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, 300);
        return () => clearTimeout(timer);
    }, [search, setDebouncedSearch]);

    // OPTIMIZED: Only fetch paginated categories on mount
    // fetchAllCategories will be called lazily when needed (parent filter)
    React.useEffect(() => {
        fetchCategories();
        // Only fetch all categories if we need them for parent filter
        // This will be called on-demand when parent filter is used
    }, [fetchCategories]);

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
                    await updateCategory(categoryId, { is_active: newStatus });
                    // No need for toast here as store handles it, or customization if needed
                } catch {
                    // Store handles error toast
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
                    await storeDeleteCategory(categoryId);
                } catch {
                    // Store handles error toast
                } finally {
                    setActionLoading(null);
                }
            },
        });
    };

    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    // OPTIMIZED: Lazy load all categories only when parent filter is needed
    const [allCategoriesLoaded, setAllCategoriesLoaded] = React.useState(false);
    
    // Get root categories for the parent filter dropdown
    const rootCategories = allCategories.filter((c) => !c.parent_id);
    
    React.useEffect(() => {
        // Only fetch all categories when parent filter dropdown is opened or used
        if (!allCategoriesLoaded && (parentFilter || (rootCategories.length === 0 && allCategories.length === 0))) {
            fetchAllCategories().then(() => setAllCategoriesLoaded(true));
        }
    }, [parentFilter, allCategoriesLoaded, fetchAllCategories, rootCategories.length, allCategories.length]);

    // Build category tree structure (categories with their subcategories)
    // This respects filters and search: shows filtered categories with their subcategories
    const buildCategoryTree = () => {
        const searchLower = search.trim().toLowerCase();
        const hasSearch = searchLower.length > 0;
        
        // When searching, filter allCategories client-side to get all matches (not just paginated)
        // Otherwise use the paginated categories from the store
        const categoriesToUse = hasSearch 
            ? allCategories.filter((cat) => {
                // Apply same filters as store
                if (eventFilter && cat.event_type !== eventFilter) return false;
                if (statusFilter !== "" && cat.is_active !== (statusFilter === "true")) return false;
                if (parentFilter === "root" && cat.parent_id !== null) return false;
                if (parentFilter && parentFilter !== "root" && cat.parent_id !== parentFilter) return false;
                // Apply search
                return cat.name.toLowerCase().includes(searchLower) ||
                       cat.slug.toLowerCase().includes(searchLower) ||
                       (cat.description && cat.description.toLowerCase().includes(searchLower));
            })
            : categories;
        
        // If filtering by a specific parent, show only that parent's subcategories
        if (parentFilter && parentFilter !== "root") {
            const parent = allCategories.find((c) => c.id === parentFilter);
            if (!parent) return [];
            
            // Get subcategories that match the search/filters
            const matchingSubcategories = categoriesToUse.filter((c) => c.parent_id === parentFilter);
            return [{
                ...parent,
                subcategories: matchingSubcategories,
            }];
        }
        
        // If filtering for root categories only, show only root categories
        if (parentFilter === "root") {
            const rootCats = categoriesToUse.filter((c) => !c.parent_id);
            return rootCats.map((root) => ({
                ...root,
                subcategories: [],
            }));
        }
        
        // Default: show filtered root categories with their subcategories
        // Get root categories from filtered results
        const rootCats = categoriesToUse.filter((c) => !c.parent_id);
        const subcategoriesMap = new Map<string, Category[]>();
        
        // Get all subcategories that match the search/filters
        const matchingSubcategories = categoriesToUse.filter((c) => c.parent_id !== null);
        
        // Group matching subcategories by parent
        matchingSubcategories.forEach((cat) => {
            if (cat.parent_id) {
                if (!subcategoriesMap.has(cat.parent_id)) {
                    subcategoriesMap.set(cat.parent_id, []);
                }
                subcategoriesMap.get(cat.parent_id)!.push(cat);
            }
        });
        
        // If searching, also include subcategories of matching root categories
        // (so when a parent matches, show all its children)
        if (hasSearch) {
            rootCats.forEach((root) => {
                if (!subcategoriesMap.has(root.id)) {
                    // Get all subcategories of this root category
                    const children = allCategories.filter((c) => c.parent_id === root.id);
                    // Filter children that match the search
                    const matchingChildren = children.filter((c) => 
                        c.name.toLowerCase().includes(searchLower) ||
                        c.slug.toLowerCase().includes(searchLower) ||
                        (c.description && c.description.toLowerCase().includes(searchLower))
                    );
                    if (matchingChildren.length > 0) {
                        subcategoriesMap.set(root.id, matchingChildren);
                    }
                }
            });
        } else {
            // No search: show all subcategories of root categories
            rootCats.forEach((root) => {
                if (!subcategoriesMap.has(root.id)) {
                    const children = allCategories.filter((c) => c.parent_id === root.id);
                    subcategoriesMap.set(root.id, children);
                }
            });
        }
        
        return rootCats.map((root) => ({
            ...root,
            subcategories: subcategoriesMap.get(root.id) || [],
        }));
    };

    // OPTIMIZED: Memoize tree building - only rebuild when necessary
    const categoryTree = React.useMemo(() => {
        // If allCategories is empty and we're not searching, use paginated categories
        if (allCategories.length === 0 && !search.trim()) {
            return categories.map(cat => ({ ...cat, subcategories: [] }));
        }
        return buildCategoryTree();
    }, [
        categories,
        allCategories,
        search,
        parentFilter,
        eventFilter,
        statusFilter,
    ]);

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
                onClose={() => {
                    setDetailOpen(false);
                    setSelectedCategory(null);
                }}
                onDelete={(categoryId) => {
                    // Remove from local state
                    setSelectedCategory(null);
                    setDetailOpen(false);
                }}
                onRefresh={() => {
                    fetchCategories();
                    fetchAllCategories();
                }}
                onCategorySelect={async (category) => {
                    // When clicking on a subcategory, show its details
                    // Need to fetch full category data including parent info
                    try {
                        const supabase = createBrowserClient();
                        const { data: fullCategory } = await supabase
                            .from("categories")
                            .select("id, name, slug, description, image_url, parent_id, event_type, is_active, is_deleted, created_at, updated_at")
                            .eq("id", category.id)
                            .single();
                        
                        if (fullCategory) {
                            setSelectedCategory(fullCategory);
                        }
                    } catch (error) {
                        console.error("Failed to fetch category:", error);
                        setSelectedCategory(category);
                    }
                }}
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
                    style={{ background: "var(--admin-secondary)" }}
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
                    <option value="">All Categories</option>
                    <option value="root">Categories Only</option>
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
                                borderTopColor: "var(--admin-secondary)",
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
                                            Type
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
                                    {categoryTree.map((category) => (
                                        <React.Fragment key={category.id}>
                                            {/* Main Category Row */}
                                            <tr
                                                style={{
                                                    borderTop: "1px solid var(--admin-border)",
                                                    background: "rgba(0, 0, 0, 0.02)",
                                                }}
                                                className="hover:bg-gray-50/50 cursor-pointer transition-colors"
                                                onClick={(e) => {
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
                                                            <p className="font-semibold" style={{ color: "var(--admin-text)" }}>
                                                                {category.name}
                                                            </p>
                                                            <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                                                {category.slug} {category.subcategories.length > 0 && `(${category.subcategories.length} subcategories)`}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-4 text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                                    <span className="font-medium">Category</span>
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
                                            
                                            {/* Subcategories Rows */}
                                            {category.subcategories.map((subcategory) => (
                                                <tr
                                                    key={subcategory.id}
                                                    style={{ borderTop: "1px solid var(--admin-border)" }}
                                                    className="hover:bg-gray-50/50 cursor-pointer transition-colors"
                                                    onClick={(e) => {
                                                        if (
                                                            (e.target as HTMLElement).closest("button") ||
                                                            (e.target as HTMLElement).closest("a")
                                                        ) {
                                                            return;
                                                        }
                                                        setSelectedCategory(subcategory);
                                                        setDetailOpen(true);
                                                    }}
                                                >
                                                    <td className="px-4 py-3 pl-12">
                                                        <div className="flex items-center gap-3">
                                                            {subcategory.image_url ? (
                                                                <Image
                                                                    src={subcategory.image_url}
                                                                    alt={subcategory.name}
                                                                    width={32}
                                                                    height={32}
                                                                    className="rounded-lg object-cover"
                                                                />
                                                            ) : (
                                                                <div
                                                                    className="w-8 h-8 rounded-lg flex items-center justify-center"
                                                                    style={{ background: "var(--admin-bg)" }}
                                                                >
                                                                    <svg
                                                                        className="w-4 h-4"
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
                                                                <p className="font-medium text-sm" style={{ color: "var(--admin-text)" }}>
                                                                    ↳ {subcategory.name}
                                                                </p>
                                                                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                                                    {subcategory.slug}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                                        <span className="text-xs">Subcategory</span>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <EventBadge eventType={subcategory.event_type} />
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <StatusBadge isActive={subcategory.is_active} />
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Link href={`/dashboard/categories/${subcategory.id}`}>
                                                                <ActionButton variant="ghost">Edit</ActionButton>
                                                            </Link>
                                                            <ActionButton
                                                                variant={subcategory.is_active ? "warning" : "success"}
                                                                onClick={() =>
                                                                    toggleStatus(subcategory.id, subcategory.is_active, subcategory.name)
                                                                }
                                                                disabled={actionLoading === subcategory.id}
                                                            >
                                                                {subcategory.is_active ? "Deactivate" : "Activate"}
                                                            </ActionButton>
                                                            <ActionButton
                                                                variant="danger"
                                                                onClick={() => deleteCategory(subcategory.id, subcategory.name)}
                                                                disabled={actionLoading === subcategory.id}
                                                            >
                                                                Delete
                                                            </ActionButton>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </React.Fragment>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card View */}
                        <div className="md:hidden divide-y" style={{ borderColor: "var(--admin-border)" }}>
                            {categoryTree.map((category) => (
                                <React.Fragment key={category.id}>
                                    {/* Main Category Card */}
                                    <div
                                        className="p-4 cursor-pointer hover:bg-gray-50/50 transition-colors"
                                        style={{ background: "rgba(0, 0, 0, 0.02)" }}
                                        onClick={(e) => {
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
                                                    <p className="font-semibold" style={{ color: "var(--admin-text)" }}>
                                                        {category.name}
                                                    </p>
                                                    <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                                        Category {category.subcategories.length > 0 && `(${category.subcategories.length} subcategories)`}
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
                                    
                                    {/* Subcategories Cards */}
                                    {category.subcategories.map((subcategory) => (
                                        <div
                                            key={subcategory.id}
                                            className="p-4 pl-8 cursor-pointer hover:bg-gray-50/50 transition-colors"
                                            onClick={(e) => {
                                                if (
                                                    (e.target as HTMLElement).closest("button") ||
                                                    (e.target as HTMLElement).closest("a")
                                                ) {
                                                    return;
                                                }
                                                setSelectedCategory(subcategory);
                                                setDetailOpen(true);
                                            }}
                                        >
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="flex items-center gap-3">
                                                    {subcategory.image_url ? (
                                                        <Image
                                                            src={subcategory.image_url}
                                                            alt={subcategory.name}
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
                                                        <p className="font-medium text-sm" style={{ color: "var(--admin-text)" }}>
                                                            ↳ {subcategory.name}
                                                        </p>
                                                        <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                                            Subcategory
                                                        </p>
                                                    </div>
                                                </div>
                                                <StatusBadge isActive={subcategory.is_active} />
                                            </div>
                                            <div
                                                className="flex items-center gap-3 mb-3"
                                                style={{ color: "var(--admin-text-muted)" }}
                                            >
                                                <EventBadge eventType={subcategory.event_type} />
                                            </div>
                                            <div className="flex flex-wrap gap-2">
                                                <Link href={`/dashboard/categories/${subcategory.id}`} className="flex-1">
                                                    <ActionButton variant="ghost" className="w-full">
                                                        Edit
                                                    </ActionButton>
                                                </Link>
                                                <ActionButton
                                                    variant={subcategory.is_active ? "warning" : "success"}
                                                    onClick={() => toggleStatus(subcategory.id, subcategory.is_active, subcategory.name)}
                                                    disabled={actionLoading === subcategory.id}
                                                    className="flex-1"
                                                >
                                                    {subcategory.is_active ? "Deactivate" : "Activate"}
                                                </ActionButton>
                                                <ActionButton
                                                    variant="danger"
                                                    onClick={() => deleteCategory(subcategory.id, subcategory.name)}
                                                    disabled={actionLoading === subcategory.id}
                                                    className="flex-1"
                                                >
                                                    Delete
                                                </ActionButton>
                                            </div>
                                        </div>
                                    ))}
                                </React.Fragment>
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
                                        onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                        disabled={currentPage === 1}
                                        className={`${
                                            currentPage === 1 ? "" : "cursor-pointer"
                                        } px-3 py-1.5 rounded text-sm disabled:opacity-40`}
                                        style={{ border: "1px solid var(--admin-border)" }}
                                    >
                                        ←
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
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
                                style={{ background: "var(--admin-secondary)" }}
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
