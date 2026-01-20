"use client";

import * as React from "react";
import Image from "next/image";
import { AddPromotionDialog } from "@/components/promotions/add-promotion-dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { usePromotionsStore } from "@/stores/use-promotions-store";

// Action button component (same as Categories page)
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

export default function PromotionsPage() {
    const promotions = usePromotionsStore((state) => state.promotions);
    const totalCount = usePromotionsStore((state) => state.totalCount);
    const loading = usePromotionsStore((state) => state.loading);
    const search = usePromotionsStore((state) => state.search);
    const setSearch = usePromotionsStore((state) => state.setSearch);
    const setDebouncedSearch = usePromotionsStore((state) => state.setDebouncedSearch);
    const fetchPromotions = usePromotionsStore((state) => state.fetchPromotions);
    const storeDeletePromotion = usePromotionsStore((state) => state.deletePromotion);
    const currentPage = usePromotionsStore((state) => state.currentPage);
    const setCurrentPage = usePromotionsStore((state) => state.setCurrentPage);

    const ITEMS_PER_PAGE = 10;
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    const [actionLoading, setActionLoading] = React.useState<string | null>(null);
    const [confirmState, setConfirmState] = React.useState<{
        open: boolean;
        title: string;
        message: string;
        variant: "danger" | "warning" | "default";
        onConfirm: () => void;
    }>({ open: false, title: "", message: "", variant: "default", onConfirm: () => {} });

    // Handle search debouncing
    React.useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, 300);
        return () => clearTimeout(timer);
    }, [search, setDebouncedSearch]);

    // Fetch on mount
    React.useEffect(() => {
        fetchPromotions();
    }, [fetchPromotions]);

    const deletePromotion = async (promotionId: string, productName: string) => {
        setConfirmState({
            open: true,
            title: "Remove Promotion?",
            message: `Are you sure you want to remove the promotion for "${productName}"?`,
            variant: "danger",
            onConfirm: async () => {
                setConfirmState((s) => ({ ...s, open: false }));
                try {
                    setActionLoading(promotionId);
                    await storeDeletePromotion(promotionId);
                } catch {
                    // Store handles toast
                } finally {
                    setActionLoading(null);
                }
            },
        });
    };

    return (
        <div>
            <ConfirmDialog
                open={confirmState.open}
                title={confirmState.title}
                message={confirmState.message}
                variant={confirmState.variant}
                confirmText={confirmState.variant === "danger" ? "Remove" : "Confirm"}
                onConfirm={confirmState.onConfirm}
                onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
            />

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-xl md:text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                        Promotions & Deals
                    </h1>
                    <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                        {totalCount} active promotions
                    </p>
                </div>
                <AddPromotionDialog />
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
                        placeholder="Search promotions by product..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 rounded-lg border outline-none text-sm"
                        style={{ borderColor: "var(--admin-border)" }}
                    />
                </div>
            </div>

            {/* Content */}
            <div
                className="rounded-xl overflow-hidden"
                style={{
                    background: "var(--admin-bg-card)",
                    boxShadow: "var(--admin-shadow)",
                }}
            >
                {loading && promotions.length === 0 ? (
                    <div className="flex items-center justify-center py-16">
                        <div
                            className="w-8 h-8 border-4 rounded-full animate-spin"
                            style={{
                                borderColor: "var(--admin-border)",
                                borderTopColor: "var(--admin-secondary)",
                            }}
                        />
                    </div>
                ) : promotions.length > 0 ? (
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
                                            Product
                                        </th>
                                        <th
                                            className="text-left px-4 py-3 text-xs font-semibold uppercase"
                                            style={{ color: "var(--admin-text-muted)" }}
                                        >
                                            Vendor
                                        </th>
                                        <th
                                            className="text-left px-4 py-3 text-xs font-semibold uppercase"
                                            style={{ color: "var(--admin-text-muted)" }}
                                        >
                                            Price
                                        </th>
                                        <th
                                            className="text-left px-4 py-3 text-xs font-semibold uppercase"
                                            style={{ color: "var(--admin-text-muted)" }}
                                        >
                                            Added At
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
                                    {promotions.map((promo) => (
                                        <tr
                                            key={promo.id}
                                            style={{
                                                borderTop: "1px solid var(--admin-border)",
                                                background: "rgba(0, 0, 0, 0.02)",
                                            }}
                                            className="hover:bg-gray-50/50 transition-colors"
                                        >
                                            <td className="px-4 py-4">
                                                <div className="flex items-center gap-3">
                                                    {promo.products?.primary_image_url ? (
                                                        <Image
                                                            src={promo.products.primary_image_url}
                                                            alt={promo.products.name}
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
                                                                    d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                                                />
                                                            </svg>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <p className="font-semibold" style={{ color: "var(--admin-text)" }}>
                                                            {promo.products?.name}
                                                        </p>
                                                        <p
                                                            className="text-xs capitalize"
                                                            style={{ color: "var(--admin-text-muted)" }}
                                                        >
                                                            {promo.promotion_type.replace(/_/g, " ")}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-4 text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                                {promo.products?.vendors?.store_name || "N/A"}
                                            </td>
                                            <td className="px-4 py-4 text-sm font-medium">₹{promo.products?.base_price}</td>
                                            <td className="px-4 py-4 text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                                {new Date(promo.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-4 py-4 text-right">
                                                <ActionButton
                                                    variant="danger"
                                                    onClick={() =>
                                                        deletePromotion(promo.id, promo.products?.name || "Product")
                                                    }
                                                    disabled={actionLoading === promo.id}
                                                >
                                                    Remove
                                                </ActionButton>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Mobile Card View */}
                        <div className="md:hidden divide-y" style={{ borderColor: "var(--admin-border)" }}>
                            {promotions.map((promo) => (
                                <div
                                    key={promo.id}
                                    className="p-4 hover:bg-gray-50/50 transition-colors"
                                    style={{ background: "rgba(0, 0, 0, 0.02)" }}
                                >
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="flex items-center gap-3">
                                            {promo.products?.primary_image_url ? (
                                                <Image
                                                    src={promo.products.primary_image_url}
                                                    alt={promo.products.name || ""}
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
                                                            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                                        />
                                                    </svg>
                                                </div>
                                            )}
                                            <div>
                                                <p className="font-semibold" style={{ color: "var(--admin-text)" }}>
                                                    {promo.products?.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground capitalize">
                                                    {promo.promotion_type.replace(/_/g, " ")} • ₹
                                                    {promo.products?.base_price}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center justify-between mt-4">
                                        <p className="text-xs text-muted-foreground">
                                            Added {new Date(promo.created_at).toLocaleDateString()}
                                        </p>
                                        <ActionButton
                                            variant="danger"
                                            onClick={() => deletePromotion(promo.id, promo.products?.name || "Product")}
                                            disabled={actionLoading === promo.id}
                                        >
                                            Remove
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
                    <div className="p-8 text-center text-muted-foreground">
                        No promotions found. Add a new promotion to get started.
                    </div>
                )}
            </div>
        </div>
    );
}
