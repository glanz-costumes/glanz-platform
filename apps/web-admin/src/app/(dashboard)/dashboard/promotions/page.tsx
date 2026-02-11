"use client";

import * as React from "react";
import Image from "next/image";
import { Search, Trash2, Star, TrendingUp, Tag, ToggleLeft, ToggleRight } from "lucide-react";
import { toast } from "sonner";
import { usePromotionsStore, type Promotion } from "@/stores/use-promotions-store";
import { AddPromotionDialog } from "@/components/promotions/add-promotion-dialog";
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
    } = usePromotionsStore();

    // Featured products state
    const [featuredProducts, setFeaturedProducts] = React.useState<any[]>([]);
    const [featuredLoading, setFeaturedLoading] = React.useState(false);
    const [activeSection, setActiveSection] = React.useState<"deals" | "featured">("deals");

    // Debounce search
    React.useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(search), 400);
        return () => clearTimeout(timer);
    }, [search, setDebouncedSearch]);

    // Fetch on mount
    React.useEffect(() => {
        fetchPromotions();
        fetchFeatured();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps

    const fetchFeatured = async () => {
        setFeaturedLoading(true);
        try {
            const supabase = createBrowserClient();
            const { data, error } = await supabase
                .from("products")
                .select("id, name, primary_image_url, base_price, is_featured, view_count, vendors(store_name)")
                .eq("is_active", true)
                .eq("is_deleted", false)
                .eq("is_featured", true)
                .order("created_at", { ascending: false });

            if (!error && data) {
                setFeaturedProducts(data);
            }
        } catch {
            // silent
        } finally {
            setFeaturedLoading(false);
        }
    };

    const toggleFeatured = async (productId: string, currentValue: boolean) => {
        try {
            const supabase = createBrowserClient();
            const { error } = await supabase
                .from("products")
                .update({ is_featured: !currentValue })
                .eq("id", productId);

            if (error) throw error;

            toast.success(currentValue ? "Removed from featured" : "Marked as featured");
            fetchFeatured();
        } catch {
            toast.error("Failed to update featured status");
        }
    };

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
                    <h1 className="text-2xl font-bold">Product Curation</h1>
                    <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                        Manage deals, featured products, and trending items for the homepage
                    </p>
                </div>
            </div>

            {/* Section Tabs */}
            <div className="flex gap-2">
                <button
                    onClick={() => setActiveSection("deals")}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                    style={{
                        background: activeSection === "deals" ? "var(--admin-secondary)" : "var(--admin-bg-card)",
                        color: activeSection === "deals" ? "white" : "var(--admin-text-muted)",
                        border: `1px solid ${activeSection === "deals" ? "var(--admin-secondary)" : "var(--admin-border)"}`,
                    }}
                >
                    <Tag className="h-4 w-4" />
                    Special Deals
                    <span className="px-1.5 py-0.5 text-xs rounded-full" style={{
                        background: activeSection === "deals" ? "rgba(255,255,255,0.2)" : "var(--admin-bg)",
                    }}>
                        {totalCount}
                    </span>
                </button>

                <button
                    onClick={() => setActiveSection("featured")}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
                    style={{
                        background: activeSection === "featured" ? "var(--admin-secondary)" : "var(--admin-bg-card)",
                        color: activeSection === "featured" ? "white" : "var(--admin-text-muted)",
                        border: `1px solid ${activeSection === "featured" ? "var(--admin-secondary)" : "var(--admin-border)"}`,
                    }}
                >
                    <Star className="h-4 w-4" />
                    Featured Products
                    <span className="px-1.5 py-0.5 text-xs rounded-full" style={{
                        background: activeSection === "featured" ? "rgba(255,255,255,0.2)" : "var(--admin-bg)",
                    }}>
                        {featuredProducts.length}
                    </span>
                </button>
            </div>

            {/* Content Area */}
            <div className="rounded-xl border overflow-hidden" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)", boxShadow: "var(--admin-shadow)" }}>
                {activeSection === "deals" && (
                    <>
                        {/* Deals Header */}
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 p-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                            <div className="relative flex-1 max-w-sm">
                                <Search className="absolute left-3 top-2.5 h-4 w-4" style={{ color: "var(--admin-text-muted)" }} />
                                <input
                                    type="text"
                                    placeholder="Search deals..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="w-full pl-9 pr-4 py-2 rounded-lg border text-sm"
                                    style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}
                                />
                            </div>
                            <AddPromotionDialog />
                        </div>

                        {/* Deals Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
                                        <th className="text-left px-4 py-3 font-medium" style={{ color: "var(--admin-text-muted)" }}>Product</th>
                                        <th className="text-left px-4 py-3 font-medium" style={{ color: "var(--admin-text-muted)" }}>Vendor</th>
                                        <th className="text-left px-4 py-3 font-medium" style={{ color: "var(--admin-text-muted)" }}>Price</th>
                                        <th className="text-left px-4 py-3 font-medium" style={{ color: "var(--admin-text-muted)" }}>Status</th>
                                        <th className="text-left px-4 py-3 font-medium" style={{ color: "var(--admin-text-muted)" }}>Added</th>
                                        <th className="text-right px-4 py-3 font-medium" style={{ color: "var(--admin-text-muted)" }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading && (
                                        <tr>
                                            <td colSpan={6} className="text-center py-12" style={{ color: "var(--admin-text-muted)" }}>
                                                Loading deals...
                                            </td>
                                        </tr>
                                    )}
                                    {!loading && promotions.length === 0 && (
                                        <tr>
                                            <td colSpan={6} className="text-center py-12" style={{ color: "var(--admin-text-muted)" }}>
                                                <Tag className="h-8 w-8 mx-auto mb-2 opacity-40" />
                                                <p className="font-medium mb-1">No deals yet</p>
                                                <p className="text-xs">Add products to show them in the &quot;Deals of the Week&quot; section</p>
                                            </td>
                                        </tr>
                                    )}
                                    {!loading && promotions.map((promo) => (
                                        <tr key={promo.id} className="border-b hover:bg-black/5 transition-colors" style={{ borderColor: "var(--admin-border)" }}>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="relative h-10 w-10 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                                                        {promo.products?.primary_image_url ? (
                                                            <Image
                                                                src={promo.products.primary_image_url}
                                                                alt={promo.products?.name || ""}
                                                                fill
                                                                className="object-cover"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">—</div>
                                                        )}
                                                    </div>
                                                    <span className="font-medium truncate max-w-[200px]">{promo.products?.name || "Unknown"}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3" style={{ color: "var(--admin-text-muted)" }}>
                                                {promo.products?.vendors?.store_name || "—"}
                                            </td>
                                            <td className="px-4 py-3 font-medium">
                                                ₹{promo.products?.base_price?.toLocaleString() || "—"}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${promo.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"}`}>
                                                    {promo.is_active ? "Active" : "Inactive"}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                                {new Date(promo.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    onClick={() => handleDelete(promo.id)}
                                                    className="p-2 rounded-lg hover:bg-red-50 text-red-500 transition-colors"
                                                    title="Remove from deals"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        {totalPages > 1 && (
                            <div className="flex items-center justify-between px-4 py-3 border-t" style={{ borderColor: "var(--admin-border)" }}>
                                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                    Page {currentPage} of {totalPages} ({totalCount} deals)
                                </p>
                                <div className="flex gap-1">
                                    <button
                                        onClick={() => setCurrentPage(currentPage - 1)}
                                        disabled={currentPage <= 1}
                                        className="px-3 py-1.5 rounded-lg text-xs font-medium border disabled:opacity-50"
                                        style={{ borderColor: "var(--admin-border)" }}
                                    >
                                        Previous
                                    </button>
                                    <button
                                        onClick={() => setCurrentPage(currentPage + 1)}
                                        disabled={currentPage >= totalPages}
                                        className="px-3 py-1.5 rounded-lg text-xs font-medium border disabled:opacity-50"
                                        style={{ borderColor: "var(--admin-border)" }}
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {activeSection === "featured" && (
                    <>
                        {/* Featured Header */}
                        <div className="p-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                            <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                Featured products appear in the &quot;Featured Products&quot; section on the homepage.
                                To add a product, mark it as featured from the product detail page.
                            </p>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg)" }}>
                                        <th className="text-left px-4 py-3 font-medium" style={{ color: "var(--admin-text-muted)" }}>Product</th>
                                        <th className="text-left px-4 py-3 font-medium" style={{ color: "var(--admin-text-muted)" }}>Vendor</th>
                                        <th className="text-left px-4 py-3 font-medium" style={{ color: "var(--admin-text-muted)" }}>Price</th>
                                        <th className="text-right px-4 py-3 font-medium" style={{ color: "var(--admin-text-muted)" }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {featuredLoading && (
                                        <tr>
                                            <td colSpan={4} className="text-center py-12" style={{ color: "var(--admin-text-muted)" }}>
                                                Loading featured products...
                                            </td>
                                        </tr>
                                    )}
                                    {!featuredLoading && featuredProducts.length === 0 && (
                                        <tr>
                                            <td colSpan={4} className="text-center py-12" style={{ color: "var(--admin-text-muted)" }}>
                                                <Star className="h-8 w-8 mx-auto mb-2 opacity-40" />
                                                <p className="font-medium mb-1">No featured products</p>
                                                <p className="text-xs">Mark products as featured from the product detail page</p>
                                            </td>
                                        </tr>
                                    )}
                                    {!featuredLoading && featuredProducts.map((product) => (
                                        <tr key={product.id} className="border-b hover:bg-black/5 transition-colors" style={{ borderColor: "var(--admin-border)" }}>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="relative h-10 w-10 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                                                        {product.primary_image_url ? (
                                                            <Image
                                                                src={product.primary_image_url}
                                                                alt={product.name}
                                                                fill
                                                                className="object-cover"
                                                            />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">—</div>
                                                        )}
                                                    </div>
                                                    <span className="font-medium truncate max-w-[200px]">{product.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3" style={{ color: "var(--admin-text-muted)" }}>
                                                {product.vendors?.store_name || "—"}
                                            </td>
                                            <td className="px-4 py-3 font-medium">
                                                ₹{product.base_price?.toLocaleString() || "—"}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    onClick={() => toggleFeatured(product.id, true)}
                                                    className="flex items-center gap-1 ml-auto px-3 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                                                    title="Remove from featured"
                                                >
                                                    <Star className="h-3.5 w-3.5 fill-current" />
                                                    Remove
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
                    <div className="flex items-center gap-2 mb-2">
                        <Tag className="h-4 w-4" style={{ color: "var(--admin-secondary)" }} />
                        <h3 className="text-sm font-semibold">Special Deals</h3>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--admin-text-muted)" }}>
                        Products added here appear in the &quot;Deals of the Week&quot; section on the homepage. Add or remove products anytime.
                    </p>
                </div>
                <div className="p-4 rounded-xl border" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
                    <div className="flex items-center gap-2 mb-2">
                        <Star className="h-4 w-4" style={{ color: "var(--admin-secondary)" }} />
                        <h3 className="text-sm font-semibold">Featured Products</h3>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--admin-text-muted)" }}>
                        Hand-picked products that appear in the &quot;Featured Products&quot; carousel. Toggle featured status on/off.
                    </p>
                </div>
                <div className="p-4 rounded-xl border" style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}>
                    <div className="flex items-center gap-2 mb-2">
                        <TrendingUp className="h-4 w-4" style={{ color: "var(--admin-secondary)" }} />
                        <h3 className="text-sm font-semibold">Trending & New Arrivals</h3>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--admin-text-muted)" }}>
                        These are <strong>automatic</strong> — Trending is based on view counts, New Arrivals shows recently added products. No manual management needed.
                    </p>
                </div>
            </div>
        </div>
    );
}
