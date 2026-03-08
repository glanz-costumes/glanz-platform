"use client";

import * as React from "react";
import Image from "next/image";
import { Search, X, Filter, ChevronDown, Check, Loader2, Plus } from "lucide-react";
import { addPromotion, searchProductsAdvanced, type ProductSearchResult } from "@/actions/promotions";
import { toast } from "sonner";
import { usePromotionsStore } from "@/stores/use-promotions-store";

export function AddPromotionDialog() {
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState("");
    const [results, setResults] = React.useState<ProductSearchResult[]>([]);
    const [loading, setLoading] = React.useState(false);
    const [adding, setAdding] = React.useState(false);

    const fetchPromotions = usePromotionsStore((state) => state.fetchPromotions);
    const activeType = usePromotionsStore((state) => state.activeType);

    const getCollectionLabel = (type: string) => {
        const labels: Record<string, string> = {
            special_deal: "Special Deal",
            best_seller: "Best Seller",
            trending_now: "Trending Now",
        };
        return labels[type] || "Promotion";
    };

    // Initial fetch when dialog opens
    React.useEffect(() => {
        if (open) {
            const fetchInitial = async () => {
                setLoading(true);
                const products = await searchProductsAdvanced({});
                setResults(products);
                setLoading(false);
            };
            fetchInitial();
        }
    }, [open]);

    // Debounce search
    React.useEffect(() => {
        if (!open || query.length === 0) {
            if (open && query.length === 0) {
                // Restore original results if query cleared
                const restore = async () => {
                    setLoading(true);
                    const products = await searchProductsAdvanced({});
                    setResults(products);
                    setLoading(false);
                };
                restore();
            }
            return;
        }

        const timer = setTimeout(async () => {
            if (query.length >= 2) {
                setLoading(true);
                const products = await searchProductsAdvanced({ query });
                setResults(products);
                setLoading(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [query, open]);

    const handleAdd = async (productId: string) => {
        setAdding(true);
        try {
            const result = await addPromotion(productId, activeType);
            if (result.error) {
                toast.error(result.error);
            } else {
                toast.success(`${getCollectionLabel(activeType)} added successfully`);
                setOpen(false);
                setQuery(""); // Reset query
                setResults([]); // Reset results
                fetchPromotions(); // Refresh list
            }
        } catch {
            toast.error("An unexpected error occurred");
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
                <Plus className="h-4 w-4" />
                Add Promotion
            </button>

            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div
                        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border"
                        style={{ borderColor: "var(--admin-border)" }}
                    >
                        <div className="flex items-center justify-between p-6 border-b bg-white">
                            <div>
                                <h3 className="text-xl font-bold text-[var(--admin-text)]">Add Promotion</h3>
                                <p className="text-sm text-[var(--admin-text-muted)] mt-1">
                                    Collection: {getCollectionLabel(activeType)}
                                </p>
                            </div>
                            <button
                                onClick={() => setOpen(false)}
                                className="p-2 text-[var(--admin-text-light)] hover:bg-[var(--admin-bg)] rounded-lg transition-all"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="p-6">
                            <div className="relative mb-4">
                                <Search className="absolute left-3.5 top-3 h-4 w-4 text-[var(--admin-text-light)]" />
                                <input
                                    placeholder="Search products..."
                                    className="w-full pl-10 pr-4 py-2 bg-[var(--admin-bg)] border rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)] transition-all text-sm"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                />
                            </div>

                            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                                {loading && (
                                    <div className="flex flex-col items-center justify-center py-10 gap-2">
                                        <Loader2 className="h-6 w-6 animate-spin text-[var(--admin-secondary)]" />
                                        <p className="text-xs text-[var(--admin-text-muted)]">Searching...</p>
                                    </div>
                                )}

                                {!loading && query.length >= 2 && results.length === 0 && (
                                    <div className="text-center py-10">
                                        <p className="text-sm text-[var(--admin-text-muted)]">No products found.</p>
                                    </div>
                                )}

                                {!loading && query.length < 2 && (
                                    <div className="text-center py-10">
                                        <p className="text-sm text-[var(--admin-text-muted)]">
                                            Enter 2+ characters to search
                                        </p>
                                    </div>
                                )}

                                {results.map((product) => (
                                    <div
                                        key={product.id}
                                        className="flex items-center gap-3 p-3 border rounded-lg hover:border-[var(--admin-border-hover)] transition-all bg-white"
                                        style={{ borderColor: "var(--admin-border)" }}
                                    >
                                        <div className="relative h-12 w-12 bg-[#1a1f5c]/5 rounded-lg overflow-hidden flex-shrink-0 border border-[#1a1f5c]/10">
                                            {product.primary_image_url ? (
                                                <Image
                                                    src={product.primary_image_url}
                                                    alt={product.name}
                                                    fill
                                                    className="object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-[10px] font-bold text-[#1a1f5c]/40">
                                                    NO IMG
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-black text-sm text-[#1a1f5c] truncate">{product.name}</p>
                                            <p className="text-[10px] text-[#1a1f5c]/60 font-bold truncate">
                                                {product.vendors?.store_name} • ₹{product.base_price}
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => handleAdd(product.id)}
                                            disabled={adding}
                                            className="px-4 py-2 text-xs font-black text-white bg-[#1a1f5c] rounded-lg hover:shadow-lg disabled:opacity-20 transition-all"
                                        >
                                            {adding ? "..." : "ADD"}
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
