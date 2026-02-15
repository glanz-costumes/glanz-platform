"use client";

import * as React from "react";
import Image from "next/image";
import { Search, X, Filter, ChevronDown, Check, Loader2, Plus } from "lucide-react";
import { searchProductsAdvanced, type ProductSearchResult } from "@/actions/promotions";
import { toast } from "sonner";
import { usePromotionsStore } from "@/stores/use-promotions-store";
import { createBrowserClient } from "@glanz/supabase-client";

export function ProductSelectorDialog() {
    const [open, setOpen] = React.useState(false);
    const [loading, setLoading] = React.useState(false);
    const [adding, setAdding] = React.useState(false);
    const [results, setResults] = React.useState<ProductSearchResult[]>([]);
    const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
    const [categories, setCategories] = React.useState<{ id: string, name: string }[]>([]);

    // Filters
    const [query, setQuery] = React.useState("");
    const [categoryId, setCategoryId] = React.useState("all");
    const [minPrice, setMinPrice] = React.useState<number | undefined>(undefined);
    const [maxPrice, setMaxPrice] = React.useState<number | undefined>(undefined);
    const [sortBy, setSortBy] = React.useState<any>("newest");
    const [showFilters, setShowFilters] = React.useState(false);

    const { addPromotionsBulk, activeType } = usePromotionsStore();

    const fetchCategories = async () => {
        try {
            const supabase = createBrowserClient();
            const { data } = await supabase.from("categories").select("id, name").eq("is_deleted", false);
            if (data) setCategories(data);
        } catch (e) {}
    };

    const handleSearch = async () => {
        setLoading(true);
        try {
            const products = await searchProductsAdvanced({
                query,
                categoryId,
                minPrice,
                maxPrice,
                sortBy
            });
            setResults(products);
        } catch (err) {
            toast.error("Failed to fetch products");
        } finally {
            setLoading(false);
        }
    };

    // Initial fetch and on filter change
    React.useEffect(() => {
        if (open) {
            fetchCategories();
            handleSearch();
        }
    }, [open, categoryId, sortBy]);

    // Debounce search query
    React.useEffect(() => {
        if (!open) return;
        const timer = setTimeout(handleSearch, 300);
        return () => clearTimeout(timer);
    }, [query, minPrice, maxPrice]);

    const toggleSelect = (id: string) => {
        const next = new Set(selectedIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedIds(next);
    };

    const handleBulkAdd = async () => {
        if (selectedIds.size === 0) return;
        setAdding(true);
        try {
            await addPromotionsBulk(Array.from(selectedIds));
            setOpen(false);
            setSelectedIds(new Set());
        } finally {
            setAdding(false);
        }
    };

    return (
        <>
            <button
                onClick={() => setOpen(true)}
                className="px-4 py-2 bg-[var(--admin-secondary)] text-white rounded-lg font-medium hover:opacity-90 transition-all flex items-center gap-2"
            >
                <Filter className="h-4 w-4" />
                Select Products
            </button>

            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="relative w-full max-w-5xl h-[85vh] bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 border border-[var(--admin-border)]">
                        {/* Header */}
                        <div className="flex items-center justify-between p-6 border-b bg-white">
                            <div>
                                <h1 className="text-xl font-bold text-[var(--admin-text)]">Select Products</h1>
                                <p className="text-sm text-[var(--admin-text-muted)] mt-1">Browse and select products to add to your collection</p>
                            </div>
                            <button
                                onClick={() => setOpen(false)}
                                className="p-3 text-[var(--admin-text-light)] hover:bg-[var(--admin-bg)] rounded-lg transition-all"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Search & Filters */}
                        <div className="p-6 bg-[var(--admin-bg)] border-b">
                            <div className="flex flex-col md:flex-row gap-3">
                                <div className="relative flex-1">
                                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-[var(--admin-text-light)]" />
                                    <input
                                        placeholder="Search by product name..."
                                        className="w-full pl-9 pr-4 py-2 bg-white border rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)] transition-all text-sm"
                                        value={query}
                                        onChange={(e) => setQuery(e.target.value)}
                                    />
                                </div>
                                <button
                                    onClick={() => setShowFilters(!showFilters)}
                                    className={`px-4 py-2 rounded-lg border font-medium text-sm flex items-center gap-2 transition-all ${showFilters ? 'bg-[var(--admin-secondary)] text-white border-[var(--admin-secondary)]' : 'bg-white text-[var(--admin-text)] border-[var(--admin-border)] hover:bg-[var(--admin-bg)]'}`}
                                >
                                    <Filter className="h-4 w-4" />
                                    Filters
                                </button>
                                <select
                                    className="px-4 py-2 rounded-lg border bg-white text-[var(--admin-text)] font-medium text-sm focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)] transition-all cursor-pointer"
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value)}
                                >
                                    <option value="newest">Newest First</option>
                                    <option value="price_asc">Price: Low to High</option>
                                    <option value="price_desc">Price: High to Low</option>
                                    <option value="orders">Best Sellers (Automatic)</option>
                                </select>
                            </div>

                            {showFilters && (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-white border mt-4 animate-in slide-in-from-top-2 duration-200">
                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">Category</label>
                                        <select
                                            className="w-full px-3 py-2 rounded-lg border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)] transition-all"
                                            value={categoryId}
                                            onChange={(e) => setCategoryId(e.target.value)}
                                        >
                                            <option value="all">All Categories</option>
                                            {categories.map(c => (
                                                <option key={c.id} value={c.id}>{c.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">Min Price (₹)</label>
                                        <input
                                            type="number"
                                            className="w-full px-3 py-2 rounded-lg border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)] transition-all"
                                            placeholder="0"
                                            value={minPrice ?? ""}
                                            onChange={(e) => setMinPrice(e.target.value ? Number(e.target.value) : undefined)}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-xs font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">Max Price (₹)</label>
                                        <input
                                            type="number"
                                            className="w-full px-3 py-2 rounded-lg border bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)] transition-all"
                                            placeholder="Max"
                                            value={maxPrice ?? ""}
                                            onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : undefined)}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Results Grid */}
                        <div className="flex-1 overflow-y-auto p-6 bg-[var(--admin-bg)]">
                            {loading ? (
                                <div className="flex flex-col items-center justify-center py-20 gap-4">
                                    <Loader2 className="h-10 w-10 animate-spin text-[var(--admin-secondary)]" />
                                    <p className="text-sm font-medium text-[var(--admin-text-muted)]">Fetching products...</p>
                                </div>
                            ) : results.length > 0 ? (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                                    {results.map((product) => (
                                        <div
                                            key={product.id}
                                            onClick={() => toggleSelect(product.id)}
                                            className={`relative group cursor-pointer bg-white border rounded-xl overflow-hidden transition-all hover:shadow-md ${selectedIds.has(product.id) ? 'ring-2 ring-[var(--admin-secondary)]' : 'hover:border-[var(--admin-secondary-light)]'}`}
                                        >
                                            <div className="relative aspect-square bg-[var(--admin-bg)]">
                                                {product.primary_image_url ? (
                                                    <Image
                                                        src={product.primary_image_url}
                                                        alt={product.name}
                                                        fill
                                                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-[10px] font-semibold text-[var(--admin-text-light)]">NO IMAGE</div>
                                                )}
                                                
                                                {/* Selection Checkbox */}
                                                <div className={`absolute top-2 right-2 h-6 w-6 rounded-md border flex items-center justify-center shadow-sm transition-all ${selectedIds.has(product.id) ? 'bg-[var(--admin-secondary)] border-[var(--admin-secondary)] text-white' : 'bg-white/80 border-[var(--admin-border)] text-transparent'}`}>
                                                    <Check className="h-4 w-4" />
                                                </div>
                                            </div>
                                            <div className="p-3">
                                                <p className="text-sm font-semibold text-[var(--admin-text)] truncate">{product.name}</p>
                                                <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">{product.vendors?.store_name}</p>
                                                <p className="text-sm font-bold text-[var(--admin-secondary)] mt-1 border-t pt-2">₹{product.base_price.toLocaleString()}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-20 text-center opacity-40">
                                    <Search className="h-12 w-12 mb-4" />
                                    <p className="text-lg font-bold">No products found</p>
                                    <p className="text-sm">Try adjusting your filters or search query</p>
                                </div>
                            )}
                        </div>

                        {/* Footer */}
                        <div className="p-6 border-t bg-white flex items-center justify-between">
                            <p className="text-sm font-medium text-[var(--admin-text-muted)]">
                                {selectedIds.size} {selectedIds.size === 1 ? 'product' : 'products'} selected
                            </p>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setOpen(false)}
                                    className="px-6 py-2.5 rounded-lg font-medium text-sm text-[var(--admin-text)] hover:bg-[var(--admin-bg)] transition-all border"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleBulkAdd}
                                    disabled={selectedIds.size === 0 || adding}
                                    className="px-8 py-2.5 bg-[var(--admin-secondary)] text-white rounded-lg font-bold text-sm hover:shadow-lg transition-all disabled:opacity-50 disabled:shadow-none flex items-center gap-2"
                                >
                                    {adding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                                    Add to Collection
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
