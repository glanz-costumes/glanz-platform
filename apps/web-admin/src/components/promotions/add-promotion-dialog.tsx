"use client";

import * as React from "react";
import Image from "next/image";
import { Search, X } from "lucide-react";
import { addPromotion, searchProducts, type ProductSearchResult } from "@/actions/promotions";
import { toast } from "sonner";
import { usePromotionsStore } from "@/stores/use-promotions-store";

export function AddPromotionDialog() {
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState("");
    const [results, setResults] = React.useState<ProductSearchResult[]>([]);
    const [loading, setLoading] = React.useState(false);
    const [adding, setAdding] = React.useState(false);

    const fetchPromotions = usePromotionsStore((state) => state.fetchPromotions);

    // Debounce search
    React.useEffect(() => {
        const timer = setTimeout(async () => {
            if (query.length >= 2) {
                setLoading(true);
                const products = await searchProducts(query);
                setResults(products);
                setLoading(false);
            } else {
                setResults([]);
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [query]);

    const handleAdd = async (productId: string) => {
        setAdding(true);
        try {
            const result = await addPromotion(productId);
            if (result.error) {
                toast.error(result.error);
            } else {
                toast.success("Promotion added successfully");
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
                className="px-4 py-2 bg-[var(--admin-secondary)] text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
            >
                Add Promotion
            </button>

            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
                    <div
                        className="relative w-full max-w-lg bg-white rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
                        style={{ background: "var(--admin-bg-card)", color: "var(--admin-text)" }}
                    >
                        <div className="flex items-center justify-between p-6 border-b border-gray-100">
                            <div>
                                <h3 className="text-lg font-semibold">Add Deal of the Week</h3>
                                <p className="text-sm text-gray-500 mt-1">
                                    Search for a product to add to the &quot;Deals of the Week&quot;.
                                </p>
                            </div>
                            <button
                                onClick={() => setOpen(false)}
                                className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="p-6">
                            <div className="relative mb-4">
                                <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                <input
                                    placeholder="Search active products..."
                                    className="w-full pl-9 pr-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--admin-secondary)]"
                                    value={query}
                                    onChange={(e) => setQuery(e.target.value)}
                                    style={{ background: "var(--admin-bg)", borderColor: "var(--admin-border)" }}
                                />
                            </div>

                            <div className="space-y-2 max-h-[300px] overflow-y-auto">
                                {loading && <p className="text-center text-sm text-gray-500 py-4">Searching...</p>}

                                {!loading && query.length >= 2 && results.length === 0 && (
                                    <p className="text-center text-sm text-gray-500 py-4">No products found.</p>
                                )}

                                {!loading && query.length < 2 && (
                                    <p className="text-center text-sm text-gray-500 py-4">
                                        Type at least 2 characters to search.
                                    </p>
                                )}

                                {results.map((product) => (
                                    <div
                                        key={product.id}
                                        className="flex items-center gap-3 p-3 border rounded-lg hover:bg-gray-50 transition-colors"
                                        style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                                    >
                                        <div className="relative h-12 w-12 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                                            {product.primary_image_url ? (
                                                <Image
                                                    src={product.primary_image_url}
                                                    alt={product.name}
                                                    fill
                                                    className="object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                                                    No Img
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-medium text-sm truncate">{product.name}</p>
                                            <p className="text-xs text-gray-500 truncate">
                                                {product.vendors?.store_name} • ₹{product.base_price}
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => handleAdd(product.id)}
                                            disabled={adding}
                                            className="px-3 py-1.5 text-xs font-medium text-white bg-[var(--admin-secondary)] rounded-md hover:opacity-90 disabled:opacity-50"
                                        >
                                            {adding ? "Adding..." : "Add"}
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
