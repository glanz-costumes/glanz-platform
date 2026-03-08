"use client";

import * as React from "react";
import Image from "next/image";
import { Search, Trash2, Star, TrendingUp, Tag, Loader2, X, Filter, ChevronDown, Check, Plus } from "lucide-react";
import { toast } from "sonner";
import { usePromotionsStore } from "@/stores/use-promotions-store";
import { ProductSelectorDialog } from "@/components/promotions/product-selector-dialog";
import { createBrowserClient } from "@glanz/supabase-client";

export default function PromotionsPage() {
    const {
        promotions,
        totalCount,
        loading,
        search,
        currentPage,
        setSearch,
        setDebouncedSearch,
        setCurrentPage,
        fetchPromotions,
        deletePromotion,
        activeType,
        setActiveType,
        collectionCounts,
    } = usePromotionsStore();

    // Debounce search
    React.useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(search), 400);
        return () => clearTimeout(timer);
    }, [search, setDebouncedSearch]);

    // Fetch on mount and changes
    React.useEffect(() => {
        fetchPromotions();
        usePromotionsStore.getState().fetchAllCounts();
    }, [activeType, fetchPromotions]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleDelete = async (id: string) => {
        if (!confirm("Remove this product from deals?")) return;
        await deletePromotion(id);
    };

    const ITEMS_PER_PAGE = 10;
    const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE);

    return (
        <div className="p-6 space-y-6" style={{ color: "var(--admin-text)" }}>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Promotion Collections</h1>
                    <p className="text-sm mt-1 text-[var(--admin-text-muted)]">
                        Manage products for your store's frontpage collections.
                    </p>
                </div>
            </div>

            {/* Collection Navigation */}
            <div className="flex flex-wrap gap-2 border-b pb-4 animate-in fade-in slide-in-from-left-2 duration-300" style={{ borderColor: "var(--admin-border-light)" }}>
                {[
                    { id: "special_deal", label: "Special Deals", icon: Tag },
                    { id: "best_seller", label: "Best Sellers", icon: Star },
                    { id: "trending_now", label: "Trending Now", icon: TrendingUp },
                ].map((type) => (
                    <button
                        key={type.id}
                        onClick={() => setActiveType(type.id)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${activeType === type.id ? 'bg-[var(--admin-secondary-light)] text-[var(--admin-secondary)] border-[var(--admin-secondary)] border shadow-sm' : 'bg-white border hover:bg-[var(--admin-bg)] text-[var(--admin-text-muted)]'}`}
                        style={{ borderColor: activeType === type.id ? 'var(--admin-secondary)' : 'var(--admin-border)' }}
                    >
                        <type.icon className="h-4 w-4" />
                        {type.label}
                        <span className="ml-2 px-1.5 py-0.5 text-[10px] bg-[var(--admin-bg)] text-[var(--admin-text-muted)] rounded-md font-bold">
                            {collectionCounts[type.id] ?? 0}
                        </span>
                    </button>
                ))}
            </div>


            {/* Content Area */}
            <div className="rounded-2xl border overflow-hidden shadow-sm min-h-[400px]" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
                {/* Table Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                    <div className="relative flex-1 max-w-sm">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--admin-text-muted)]" />
                        <input
                            placeholder="Search in this collection..."
                            className="w-full pl-9 pr-4 py-2 bg-[var(--admin-bg)] border rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)] transition-all text-sm text-[var(--admin-text)]"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <ProductSelectorDialog />
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="border-b bg-white text-[var(--admin-text-muted)]" style={{ borderColor: "var(--admin-border)" }}>
                                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wider">Product</th>
                                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wider">Vendor</th>
                                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wider">Price</th>
                                <th className="text-left px-4 py-3 font-semibold text-xs uppercase tracking-wider">Status</th>
                                <th className="text-right px-4 py-3 font-semibold text-xs uppercase tracking-wider">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={5} className="text-center py-20 bg-white">
                                        <div className="flex flex-col items-center justify-center gap-4 text-[var(--admin-text-light)]">
                                            <Loader2 className="h-10 w-10 animate-spin text-[var(--admin-secondary)]" />
                                            <p className="text-sm font-medium">Loading products...</p>
                                        </div>
                                    </td>
                                </tr>
                            ) : promotions.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="text-center py-20 bg-white text-[var(--admin-text-muted)] text-sm">
                                        No products found in this collection.
                                    </td>
                                </tr>
                            ) : (
                                promotions.map((promo) => (
                                    <tr key={promo.id} className="border-b transition-colors hover:bg-[var(--admin-bg)]" style={{ borderColor: "var(--admin-border-light)" }}>
                                        <td className="px-4 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="relative h-10 w-10 rounded-lg overflow-hidden bg-[var(--admin-bg)] border flex-shrink-0" style={{ borderColor: "var(--admin-border)" }}>
                                                    {promo.products?.primary_image_url ? (
                                                        <Image src={promo.products.primary_image_url} alt="" fill className="object-cover" />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-[10px] text-[var(--admin-text-light)]">—</div>
                                                    )}
                                                </div>
                                                <p className="font-semibold text-sm text-[var(--admin-text)] truncate">{promo.products?.name}</p>
                                            </div>
                                        </td>
                                        <td className="px-4 py-4 text-[var(--admin-text-muted)] text-sm">{promo.products?.vendors?.store_name || "—"}</td>
                                        <td className="px-4 py-4 font-medium text-sm text-[var(--admin-text)]">₹{promo.products?.base_price?.toLocaleString()}</td>
                                        <td className="px-4 py-4">
                                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${promo.is_active ? "bg-green-50 text-green-700 border-green-200" : "bg-gray-100 text-gray-600 border-gray-200"}`}>
                                                {promo.is_active ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 text-right">
                                            <button
                                                onClick={() => handleDelete(promo.id)}
                                                className="p-2 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-600 transition-all border border-transparent hover:border-red-100"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {totalPages > 1 && (
                    <div className="p-4 border-t flex items-center justify-between" style={{ borderColor: "var(--admin-border)" }}>
                        <div className="flex items-center gap-4">
                            <p className="text-xs font-medium text-[var(--admin-text-muted)]">Page {currentPage} of {totalPages}</p>
                            <div className="flex gap-2">
                                <button onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1} className="px-4 py-2 rounded-lg bg-white border text-[var(--admin-text)] text-xs font-semibold disabled:opacity-40 hover:bg-[var(--admin-bg)] transition-all">Previous</button>
                                <button onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages} className="px-4 py-2 rounded-lg bg-white border text-[var(--admin-text)] text-xs font-semibold disabled:opacity-40 hover:bg-[var(--admin-bg)] transition-all">Next</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
