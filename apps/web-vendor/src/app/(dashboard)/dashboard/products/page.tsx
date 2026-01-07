/**
 * Vendor Products Page
 * List, filter, and manage products
 */

"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useProductsStore, Product } from "@/stores/use-products-store";
import { toast } from "@/stores/use-toast-store";

export default function ProductsPage() {
    const {
        products,
        totalCount,
        loading,
        categories,
        search,
        categoryFilter,
        statusFilter,
        currentPage,
        setSearch,
        setDebouncedSearch,
        setCategoryFilter,
        setStatusFilter,
        setCurrentPage,
        fetchProducts,
        fetchCategories,
        deleteProduct,
        updateProduct,
    } = useProductsStore();

    const [deleteConfirmId, setDeleteConfirmId] = React.useState<string | null>(null);
    const [viewProduct, setViewProduct] = React.useState<Product | null>(null);
    const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
    const [updatingStock, setUpdatingStock] = React.useState<string | null>(null);
    const [updatingStatus, setUpdatingStatus] = React.useState<string | null>(null);
    const [stockManageProduct, setStockManageProduct] = React.useState<Product | null>(null);
    const [stockInputValue, setStockInputValue] = React.useState<string>("");

    // Debounce search
    React.useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(search);
        }, 300);
        return () => clearTimeout(timer);
    }, [search, setDebouncedSearch]);

    // Initial fetch
    React.useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, [fetchProducts, fetchCategories]);

    const handleDelete = async (id: string) => {
        try {
            await deleteProduct(id);
            setDeleteConfirmId(null);
        } catch {
            // Error handled in store
        }
    };

    const handleStatusToggle = async (product: Product) => {
        if (updatingStatus) return;
        
        setUpdatingStatus(product.id);
        try {
            await updateProduct(product.id, { is_active: !product.is_active });
            await fetchProducts(); // Refresh list
        } catch (error) {
            console.error("Failed to update status:", error);
        } finally {
            setUpdatingStatus(null);
        }
    };

    const handleOpenStockModal = (product: Product) => {
        if (!product.track_inventory) {
            toast.warning("Inventory tracking is disabled for this product. It will always be available for purchase.");
            return;
        }
        setStockManageProduct(product);
        setStockInputValue(product.total_stock?.toString() || "0");
    };

    const handleCloseStockModal = () => {
        setStockManageProduct(null);
        setStockInputValue("0");
    };

    const handleStockIncrement = () => {
        const currentValue = parseInt(stockInputValue) || 0;
        setStockInputValue((currentValue + 1).toString());
    };

    const handleStockDecrement = () => {
        const currentValue = parseInt(stockInputValue) || 0;
        if (currentValue > 0) {
            setStockInputValue((currentValue - 1).toString());
        }
    };

    const handleStockSave = async () => {
        if (!stockManageProduct || updatingStock) return;

        setUpdatingStock(stockManageProduct.id);
        try {
            const parsedValue = parseInt(stockInputValue);
            if (isNaN(parsedValue) || parsedValue < 0) {
                toast.error("Please enter a valid stock quantity");
                setUpdatingStock(null);
                return;
            }
            
            const updatedProduct = await updateProduct(stockManageProduct.id, { total_stock: parsedValue });
            
            // Refresh the product list
            await fetchProducts();
            
            toast.success("Stock updated successfully");
            
            // Close the modal after successful save
            handleCloseStockModal();
        } catch (error) {
            console.error("Failed to update stock:", error);
            toast.error("Failed to update stock. Please try again.");
        } finally {
            setUpdatingStock(null);
        }
    };

    const handleStockInputChange = (value: string) => {
        // Only allow numbers
        if (value === "" || /^\d+$/.test(value)) {
            setStockInputValue(value);
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(amount);
    };

    const totalPages = Math.ceil(totalCount / 12);

    return (
        <div>
            {/* Page Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold" style={{ color: "var(--admin-text)" }}>
                        Products
                    </h1>
                    <p style={{ color: "var(--admin-text-muted)" }}>Manage your product catalog ({totalCount} products)</p>
                </div>
                <div className="flex items-center gap-3">
                    {/* View Toggle */}
                    <div className="flex items-center gap-1 p-1 rounded-lg" style={{ background: "var(--admin-bg)", border: "1px solid var(--admin-border)" }}>
                        <button
                            onClick={() => setViewMode("grid")}
                            className={`p-2 rounded transition-all ${
                                viewMode === "grid" ? "bg-white shadow-sm" : "hover:bg-white/50"
                            }`}
                            style={{ color: viewMode === "grid" ? "var(--admin-secondary)" : "var(--admin-text-muted)" }}
                            title="Grid View"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                            </svg>
                        </button>
                        <button
                            onClick={() => setViewMode("list")}
                            className={`p-2 rounded transition-all ${
                                viewMode === "list" ? "bg-white shadow-sm" : "hover:bg-white/50"
                            }`}
                            style={{ color: viewMode === "list" ? "var(--admin-secondary)" : "var(--admin-text-muted)" }}
                            title="List View"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                    </div>
                    <Link
                        href="/dashboard/products/new"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-white"
                        style={{ background: "var(--admin-secondary)" }}
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        Add Product
                    </Link>
                </div>
            </div>

            {/* Filters - Shopify Style */}
            <div className="mb-4">
                <div className="flex flex-col sm:flex-row gap-3">
                    {/* Search */}
                    <div className="flex-1 relative">
                        <svg
                            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
                            style={{ color: "var(--admin-text-muted)" }}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search products..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-9 pr-4 py-2 text-sm rounded border outline-none transition-all focus:ring-1 focus:border-transparent"
                            style={{
                                borderColor: "var(--admin-border)",
                                background: "var(--admin-bg-card)",
                                color: "var(--admin-text)",
                            }}
                            onFocus={(e) => {
                                e.target.style.borderColor = "var(--admin-secondary)";
                                e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                            }}
                            onBlur={(e) => {
                                e.target.style.borderColor = "var(--admin-border)";
                                e.target.style.boxShadow = "none";
                            }}
                        />
                    </div>

                    {/* Category Filter */}
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="px-3 py-2 text-sm rounded border outline-none transition-all focus:ring-1 focus:border-transparent"
                        style={{
                            borderColor: "var(--admin-border)",
                            background: "var(--admin-bg-card)",
                            color: "var(--admin-text)",
                            minWidth: "160px",
                        }}
                        onFocus={(e) => {
                            e.target.style.borderColor = "var(--admin-secondary)";
                            e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                        }}
                        onBlur={(e) => {
                            e.target.style.borderColor = "var(--admin-border)";
                            e.target.style.boxShadow = "none";
                        }}
                    >
                        <option value="">All categories</option>
                        {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.name}
                            </option>
                        ))}
                    </select>

                    {/* Status Filter */}
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="px-3 py-2 text-sm rounded border outline-none transition-all focus:ring-1 focus:border-transparent"
                        style={{
                            borderColor: "var(--admin-border)",
                            background: "var(--admin-bg-card)",
                            color: "var(--admin-text)",
                            minWidth: "140px",
                        }}
                        onFocus={(e) => {
                            e.target.style.borderColor = "var(--admin-secondary)";
                            e.target.style.boxShadow = "0 0 0 1px var(--admin-secondary)";
                        }}
                        onBlur={(e) => {
                            e.target.style.borderColor = "var(--admin-border)";
                            e.target.style.boxShadow = "none";
                        }}
                    >
                        <option value="">All status</option>
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                    </select>

                    {/* View Toggle */}
                    <div className="flex items-center gap-1 p-0.5 rounded border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
                        <button
                            onClick={() => setViewMode("grid")}
                            className={`p-1.5 rounded transition-all ${
                                viewMode === "grid" ? "bg-white shadow-sm" : ""
                            }`}
                            style={{
                                color: viewMode === "grid" ? "var(--admin-text)" : "var(--admin-text-muted)",
                            }}
                            title="Grid view"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                            </svg>
                        </button>
                        <button
                            onClick={() => setViewMode("list")}
                            className={`p-1.5 rounded transition-all ${
                                viewMode === "list" ? "bg-white shadow-sm" : ""
                            }`}
                            style={{
                                color: viewMode === "list" ? "var(--admin-text)" : "var(--admin-text-muted)",
                            }}
                            title="List view"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                            </svg>
                        </button>
                    </div>
                </div>
            </div>

            {/* Products Grid */}
            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div
                        className="w-8 h-8 border-4 rounded-full animate-spin"
                        style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-secondary)" }}
                    />
                </div>
            ) : products.length === 0 ? (
                <div
                    className="rounded-xl p-12 text-center"
                    style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
                >
                    <svg
                        className="w-16 h-16 mx-auto mb-4"
                        style={{ color: "var(--admin-text-muted)" }}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
                        />
                    </svg>
                    <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                        No products found
                    </h3>
                    <p style={{ color: "var(--admin-text-muted)" }} className="mb-6">
                        {search || categoryFilter || statusFilter
                            ? "Try adjusting your filters"
                            : "Start by adding your first product"}
                    </p>
                    {!search && !categoryFilter && !statusFilter && (
                        <Link
                            href="/dashboard/products/new"
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-white"
                            style={{ background: "var(--admin-secondary)" }}
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            Add Your First Product
                        </Link>
                    )}
                </div>
            ) : (
                <>
                    {viewMode === "grid" ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {products.map((product) => (
                                <ProductCard
                                    key={product.id}
                                    product={product}
                                    formatCurrency={formatCurrency}
                                    onView={() => setViewProduct(product)}
                                    onDelete={() => setDeleteConfirmId(product.id)}
                                    onStockManage={() => handleOpenStockModal(product)}
                                    onStatusToggle={() => handleStatusToggle(product)}
                                    updatingStatus={updatingStatus === product.id}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {products.map((product) => (
                                <ProductListItem
                                    key={product.id}
                                    product={product}
                                    formatCurrency={formatCurrency}
                                    onView={() => setViewProduct(product)}
                                    onDelete={() => setDeleteConfirmId(product.id)}
                                    onStockManage={() => handleOpenStockModal(product)}
                                    onStatusToggle={() => handleStatusToggle(product)}
                                    updatingStatus={updatingStatus === product.id}
                                />
                            ))}
                        </div>
                    )}

                    {/* Pagination - Shopify Style */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-between mt-6 pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
                            <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                Showing {((currentPage - 1) * 12) + 1} to {Math.min(currentPage * 12, totalCount)} of {totalCount} products
                            </p>
                            <div className="flex items-center gap-2">
                                <button
                                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                    disabled={currentPage === 1}
                                    className="px-3 py-1.5 text-sm rounded border disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:bg-gray-50"
                                    style={{ 
                                        borderColor: "var(--admin-border)",
                                        color: "var(--admin-text)"
                                    }}
                                >
                                    Previous
                                </button>
                                <span className="px-3 py-1.5 text-sm" style={{ color: "var(--admin-text)" }}>
                                    {currentPage} of {totalPages}
                                </span>
                                <button
                                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                    disabled={currentPage === totalPages}
                                    className="px-3 py-1.5 text-sm rounded border disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:bg-gray-50"
                                    style={{ 
                                        borderColor: "var(--admin-border)",
                                        color: "var(--admin-text)"
                                    }}
                                >
                                    Next
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Delete Confirmation Modal */}
            {deleteConfirmId && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                    <div className="rounded-xl p-6 w-full max-w-md" style={{ background: "var(--admin-bg-card)" }}>
                        <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                            Delete Product?
                        </h3>
                        <p style={{ color: "var(--admin-text-muted)" }} className="mb-6">
                            This product will be deactivated and hidden from your store. This action can be undone.
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setDeleteConfirmId(null)}
                                className="px-4 py-2 rounded-lg cursor-pointer"
                                style={{ border: "1px solid var(--admin-border)" }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => handleDelete(deleteConfirmId)}
                                className="px-4 py-2 rounded-lg text-white cursor-pointer"
                                style={{ background: "var(--admin-danger)" }}
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* View Product Modal */}
            {viewProduct && (
                <ProductViewModal
                    product={viewProduct}
                    formatCurrency={formatCurrency}
                    onClose={() => setViewProduct(null)}
                />
            )}

            {/* Stock Management Modal */}
            {stockManageProduct && (
                <StockManagementModal
                    product={stockManageProduct}
                    stockValue={stockInputValue}
                    onStockValueChange={handleStockInputChange}
                    onClose={handleCloseStockModal}
                    onIncrement={handleStockIncrement}
                    onDecrement={handleStockDecrement}
                    onSave={handleStockSave}
                    updating={updatingStock === stockManageProduct.id}
                />
            )}
        </div>
    );
}

// Product Card Component
function ProductCard({
    product,
    formatCurrency,
    onView,
    onDelete,
    onStockManage,
    onStatusToggle,
    updatingStatus,
}: {
    product: Product;
    formatCurrency: (n: number) => string;
    onView: () => void;
    onDelete: () => void;
    onStockManage?: () => void;
    onStatusToggle?: () => void;
    updatingStatus?: boolean;
}) {
    return (
        <div
            className="rounded border overflow-hidden cursor-pointer transition-all hover:shadow-md group"
            style={{ 
                background: "var(--admin-bg-card)", 
                borderColor: "var(--admin-border)",
            }}
            onClick={onView}
        >
            {/* Image */}
            <div className="relative h-48 bg-gray-50 overflow-hidden">
                {product.primary_image_url ? (
                    <Image
                        src={product.primary_image_url}
                        alt={product.name}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-200"
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gray-50">
                        <svg
                            className="w-10 h-10"
                            style={{ color: "var(--admin-text-muted)" }}
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={1.5}
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                            />
                        </svg>
                    </div>
                )}
                {/* Status Badge */}
                <div className="absolute top-2 right-2">
                    <span
                        className="px-2 py-0.5 rounded text-xs font-medium"
                        style={{
                            background: product.is_active ? "#D1FAE5" : "#F3F4F6",
                            color: product.is_active ? "#059669" : "#6B7280",
                        }}
                    >
                        {product.is_active ? "Active" : "Draft"}
                    </span>
                </div>
            </div>

            {/* Content */}
            <div className="p-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
                <h3 className="font-medium text-sm truncate mb-1" style={{ color: "var(--admin-text)" }}>
                    {product.name}
                </h3>
                <p className="text-xs mb-2 truncate" style={{ color: "var(--admin-text-muted)" }}>
                    {product.category?.name || "Uncategorized"}
                </p>
                <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                        {formatCurrency(product.base_price)}
                    </span>
                    
                    {/* Stock Info */}
                    <div className="flex items-center gap-2">
                        {product.track_inventory ? (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onStockManage?.();
                                }}
                                className="text-xs px-2 py-1 rounded border transition-all hover:bg-gray-50"
                                style={{ 
                                    borderColor: "var(--admin-border)",
                                    color: "var(--admin-text)"
                                }}
                                title="Manage stock"
                            >
                                {product.total_stock || 0} in stock
                            </button>
                        ) : (
                            <span className="text-xs px-2 py-1 rounded" style={{ background: "#D1FAE5", color: "#059669" }}>
                                Always available
                            </span>
                        )}
                    </div>
                </div>
                
                {/* Actions */}
                <div className="flex items-center gap-2 pt-3 border-t" style={{ borderColor: "var(--admin-border)" }} onClick={(e) => e.stopPropagation()}>
                    <Link
                        href={`/dashboard/products/${product.id}`}
                        className="flex-1 text-center py-1.5 rounded text-xs font-medium transition-all hover:opacity-90"
                        style={{ background: "var(--admin-secondary)", color: "#fff" }}
                    >
                        Edit
                    </Link>
                    <button
                        onClick={onDelete}
                        className="px-2 py-1.5 rounded cursor-pointer transition-all hover:opacity-80"
                        style={{ border: "1px solid var(--admin-border)", color: "var(--admin-text-muted)" }}
                        title="Delete"
                    >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                        </svg>
                    </button>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onStatusToggle?.();
                        }}
                        disabled={updatingStatus}
                        className={`px-2 py-1.5 rounded text-xs font-medium transition-all disabled:opacity-50 ${
                            product.is_active ? "bg-green-50 text-green-700 border border-green-200" : "bg-gray-50 text-gray-600 border border-gray-200"
                        }`}
                        title={product.is_active ? "Deactivate" : "Activate"}
                    >
                        {updatingStatus ? "..." : product.is_active ? "Active" : "Draft"}
                    </button>
                </div>
            </div>
        </div>
    );
}

// Product List Item Component
function ProductListItem({
    product,
    formatCurrency,
    onView,
    onDelete,
    onStockManage,
    onStatusToggle,
    updatingStatus,
}: {
    product: Product;
    formatCurrency: (n: number) => string;
    onView: () => void;
    onDelete: () => void;
    onStockManage?: () => void;
    onStatusToggle?: () => void;
    updatingStatus?: boolean;
}) {
    return (
        <div
            className="rounded-xl overflow-hidden transition-all hover:shadow-md"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
        >
            <div className="flex items-center gap-4 p-4">
                {/* Image */}
                <div className="relative w-20 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                    {product.primary_image_url ? (
                        <Image
                            src={product.primary_image_url}
                            alt={product.name}
                            fill
                            className="object-cover"
                            sizes="80px"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center">
                            <svg
                                className="w-8 h-8"
                                style={{ color: "var(--admin-text-muted)" }}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={1.5}
                                    d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                            </svg>
                        </div>
                    )}
                </div>

                {/* Product Info */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                            <h3 className="font-semibold truncate mb-1" style={{ color: "var(--admin-text)" }}>
                                {product.name}
                            </h3>
                            <p className="text-sm mb-2" style={{ color: "var(--admin-text-muted)" }}>
                                {product.category?.name || "No category"} • {product.slug}
                            </p>
                            <div className="flex items-center gap-4">
                                <span className="text-lg font-bold" style={{ color: "var(--admin-secondary)" }}>
                                    {formatCurrency(product.base_price)}
                                </span>
                                {product.variants && product.variants.length > 0 && (
                                    <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                        {product.variants.length} variant{product.variants.length > 1 ? "s" : ""}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Stock Management - Clickable */}
                        <div className="flex items-center gap-4">
                            {product.track_inventory ? (
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onStockManage?.();
                                    }}
                                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg border transition-all hover:bg-gray-50 cursor-pointer"
                                    style={{ 
                                        borderColor: "var(--admin-border)",
                                        color: "var(--admin-text)"
                                    }}
                                    title="Manage stock"
                                >
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                                    </svg>
                                    <span className="text-sm font-medium whitespace-nowrap">
                                        Stock: <span className="font-bold">{product.total_stock || 0}</span>
                                    </span>
                                </button>
                            ) : (
                                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg" style={{ background: "var(--admin-bg)" }}>
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: "var(--admin-text-muted)" }}>
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                    <span className="text-sm font-medium whitespace-nowrap" style={{ color: "var(--admin-text-muted)" }}>
                                        Always Available
                                    </span>
                                </div>
                            )}

                            {/* Status Toggle */}
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onStatusToggle?.();
                                }}
                                disabled={updatingStatus}
                                className={`px-3 py-1.5 rounded text-xs font-medium transition-all disabled:opacity-50 whitespace-nowrap ${
                                    product.is_active ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"
                                }`}
                                title={product.is_active ? "Deactivate" : "Activate"}
                            >
                                {updatingStatus ? "..." : product.is_active ? "Active" : "Inactive"}
                            </button>

                            {/* Status Badge */}
                            <span
                                className="px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap"
                                style={{
                                    background: product.is_active ? "var(--admin-success)" : "var(--admin-text-muted)",
                                    color: "#fff",
                                }}
                            >
                                {product.is_active ? "Active" : "Inactive"}
                            </span>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <Link
                                href={`/dashboard/products/${product.id}`}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all hover:opacity-90"
                                style={{ background: "var(--admin-secondary)", color: "#fff" }}
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                                    />
                                </svg>
                                Edit
                            </Link>
                            <button
                                onClick={onDelete}
                                className="p-2 rounded-lg transition-all hover:opacity-80"
                                style={{ border: "1px solid var(--admin-border)", color: "var(--admin-danger)" }}
                                title="Delete"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                    />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

// Product View Modal Component
function ProductViewModal({
    product,
    formatCurrency,
    onClose,
}: {
    product: Product;
    formatCurrency: (n: number) => string;
    onClose: () => void;
}) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div
                className="rounded-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto"
                style={{ background: "var(--admin-bg-card)" }}
            >
                {/* Header */}
                <div
                    className="sticky top-0 flex items-center justify-between p-6 border-b"
                    style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}
                >
                    <h2 className="text-xl font-bold" style={{ color: "var(--admin-text)" }}>
                        Product Details
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 rounded-lg cursor-pointer hover:bg-gray-100"
                        style={{ color: "var(--admin-text-muted)" }}
                    >
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                    {/* Image Gallery */}
                    <div className="flex gap-2 overflow-x-auto pb-2">
                        {product.primary_image_url && (
                            <div
                                className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0"
                                style={{ border: "2px solid var(--admin-secondary)" }}
                            >
                                <Image
                                    src={product.primary_image_url}
                                    alt={product.name}
                                    width={96}
                                    height={96}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        )}
                        {product.image_urls?.map((url, i) => (
                            <div key={i} className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100 flex-shrink-0">
                                <Image
                                    src={url}
                                    alt={`${product.name} ${i + 2}`}
                                    width={96}
                                    height={96}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        ))}
                        {!product.primary_image_url && (!product.image_urls || product.image_urls.length === 0) && (
                            <div className="w-24 h-24 rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                                <svg
                                    className="w-8 h-8"
                                    style={{ color: "var(--admin-text-muted)" }}
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={1.5}
                                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                    />
                                </svg>
                            </div>
                        )}
                    </div>

                    {/* Basic Info */}
                    <div>
                        <div className="flex items-start justify-between mb-2">
                            <h3 className="text-lg font-semibold" style={{ color: "var(--admin-text)" }}>
                                {product.name}
                            </h3>
                            <span
                                className="px-2 py-1 rounded-full text-xs font-medium"
                                style={{
                                    background: product.is_active ? "var(--admin-success)" : "var(--admin-text-muted)",
                                    color: "#fff",
                                }}
                            >
                                {product.is_active ? "Active" : "Inactive"}
                            </span>
                        </div>
                        <p className="text-sm mb-2" style={{ color: "var(--admin-text-muted)" }}>
                            {product.category?.name || "No category"} • {product.slug}
                        </p>
                        <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                            {product.short_description || product.description || "No description"}
                        </p>
                    </div>

                    {/* Pricing & Stock Row */}
                    <div className="flex flex-wrap gap-6 p-4 rounded-lg" style={{ background: "var(--admin-bg)" }}>
                        <div>
                            <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                Base Price
                            </p>
                            <p className="text-xl font-bold" style={{ color: "var(--admin-secondary)" }}>
                                {formatCurrency(product.base_price)}
                            </p>
                        </div>
                        {product.compare_at_price && (
                            <div>
                                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                    MRP
                                </p>
                                <p className="text-xl line-through" style={{ color: "var(--admin-text-muted)" }}>
                                    {formatCurrency(product.compare_at_price)}
                                </p>
                            </div>
                        )}
                        <div className="border-l pl-6" style={{ borderColor: "var(--admin-border)" }}>
                            <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                Stock
                            </p>
                            <p className="text-xl font-bold" style={{ color: "var(--admin-text)" }}>
                                {product.total_stock}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                Low Alert
                            </p>
                            <p className="text-xl font-bold" style={{ color: "var(--admin-warning)" }}>
                                {product.low_stock_threshold}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                Variants
                            </p>
                            <p className="text-xl font-bold" style={{ color: "var(--admin-text)" }}>
                                {product.variants?.length || 0}
                            </p>
                        </div>
                    </div>

                    {/* Attributes */}
                    {(product.gender?.length > 0 ||
                        product.age_group?.length > 0 ||
                        product.theme?.length > 0 ||
                        product.tags?.length > 0) && (
                        <div>
                            <h4 className="font-medium mb-3" style={{ color: "var(--admin-text)" }}>
                                Specifications
                            </h4>
                            <div className="space-y-2">
                                {product.gender?.length > 0 && (
                                    <p className="text-sm">
                                        <span style={{ color: "var(--admin-text-muted)" }}>Gender: </span>
                                        <span className="capitalize" style={{ color: "var(--admin-text)" }}>{product.gender.join(", ")}</span>
                                    </p>
                                )}
                                {product.age_group?.length > 0 && (
                                    <p className="text-sm">
                                        <span style={{ color: "var(--admin-text-muted)" }}>Age Group: </span>
                                        <span className="capitalize" style={{ color: "var(--admin-text)" }}>{product.age_group.join(", ")}</span>
                                    </p>
                                )}
                                {product.theme?.length > 0 && (
                                    <p className="text-sm">
                                        <span style={{ color: "var(--admin-text-muted)" }}>Theme: </span>
                                        <span className="capitalize" style={{ color: "var(--admin-text)" }}>{product.theme.join(", ")}</span>
                                    </p>
                                )}
                                {product.tags?.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                        {product.tags.map((tag, i) => (
                                            <span
                                                key={i}
                                                className="px-2 py-1 rounded text-xs"
                                                style={{
                                                    background: "var(--admin-secondary-light)",
                                                    color: "var(--admin-secondary)",
                                                }}
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Variants */}
                    {product.variants && product.variants.length > 0 && (
                        <div>
                            <h4 className="font-medium mb-3" style={{ color: "var(--admin-text)" }}>
                                Variants ({product.variants.length})
                            </h4>
                            <div
                                className="border rounded-lg overflow-hidden"
                                style={{ borderColor: "var(--admin-border)" }}
                            >
                                <table className="w-full text-sm">
                                    <thead style={{ background: "var(--admin-bg)" }}>
                                        <tr>
                                            <th
                                                className="px-3 py-2 text-left font-medium"
                                                style={{ color: "var(--admin-text-muted)" }}
                                            >
                                                Name
                                            </th>
                                            <th
                                                className="px-3 py-2 text-left font-medium"
                                                style={{ color: "var(--admin-text-muted)" }}
                                            >
                                                Size
                                            </th>
                                            <th
                                                className="px-3 py-2 text-left font-medium"
                                                style={{ color: "var(--admin-text-muted)" }}
                                            >
                                                Color
                                            </th>
                                            <th
                                                className="px-3 py-2 text-right font-medium"
                                                style={{ color: "var(--admin-text-muted)" }}
                                            >
                                                Price
                                            </th>
                                            <th
                                                className="px-3 py-2 text-right font-medium"
                                                style={{ color: "var(--admin-text-muted)" }}
                                            >
                                                Stock
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {product.variants.map((variant) => (
                                            <tr key={variant.id} style={{ borderTop: "1px solid var(--admin-border)" }}>
                                                <td className="px-3 py-2" style={{ color: "var(--admin-text)" }}>
                                                    {variant.name || "-"}
                                                </td>
                                                <td className="px-3 py-2" style={{ color: "var(--admin-text)" }}>
                                                    {variant.size || "-"}
                                                </td>
                                                <td className="px-3 py-2" style={{ color: "var(--admin-text)" }}>
                                                    {variant.color || "-"}
                                                </td>
                                                <td className="px-3 py-2 text-right" style={{ color: "var(--admin-text)" }}>
                                                    {formatCurrency(variant.price)}
                                                </td>
                                                <td className="px-3 py-2 text-right" style={{ color: "var(--admin-text)" }}>
                                                    {variant.stock_quantity}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {/* Metadata */}
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
                        <div>
                            <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                Created on:
                            </p>
                            <p className="text-sm" style={{ color: "var(--admin-text)" }}>
                                {new Date(product.created_at).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                })}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div
                    className="sticky bottom-0 flex justify-end gap-3 p-6 border-t"
                    style={{ background: "var(--admin-bg-card)", borderColor: "var(--admin-border)" }}
                >
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg cursor-pointer"
                        style={{ border: "1px solid var(--admin-border)", color: "var(--admin-text)" }}
                    >
                        Close
                    </button>
                    <Link
                        href={`/dashboard/products/${product.id}`}
                        className="px-4 py-2 rounded-lg font-medium"
                        style={{ background: "var(--admin-primary)", color: "#fff" }}
                    >
                        Edit Product
                    </Link>
                </div>
            </div>
        </div>
    );
}

// Stock Management Modal Component
function StockManagementModal({
    product,
    stockValue,
    onStockValueChange,
    onClose,
    onIncrement,
    onDecrement,
    onSave,
    updating,
}: {
    product: Product;
    stockValue: string;
    onStockValueChange: (value: string) => void;
    onClose: () => void;
    onIncrement?: () => void;
    onDecrement?: () => void;
    onSave?: () => void;
    updating?: boolean;
}) {
    const currentStock = parseInt(stockValue) || 0;
    const showLowStock = product.track_inventory && product.low_stock_threshold && currentStock > 0 && currentStock <= product.low_stock_threshold;
    const isOutOfStock = product.track_inventory && currentStock === 0;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
            <div
                className="rounded-xl w-full max-w-sm overflow-hidden"
                style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow-lg)" }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="px-6 pt-6 pb-4 border-b" style={{ borderColor: "var(--admin-border)" }}>
                    <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                            <h3 className="text-lg font-semibold truncate" style={{ color: "var(--admin-text)" }}>
                                Manage Stock
                            </h3>
                            <p className="text-sm mt-1 truncate" style={{ color: "var(--admin-text-muted)" }}>
                                {product.name}
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className="ml-4 p-1.5 rounded-lg hover:bg-gray-100 transition-colors flex-shrink-0"
                            style={{ color: "var(--admin-text-muted)" }}
                            aria-label="Close"
                        >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                </div>

                {/* Stock Management */}
                <div className="px-6 py-6">
                    {!product.track_inventory ? (
                        <div className="text-center py-8">
                            <svg className="w-12 h-12 mx-auto mb-4" style={{ color: "var(--admin-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <h4 className="text-lg font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                                Inventory Tracking Disabled
                            </h4>
                            <p className="text-sm mb-4" style={{ color: "var(--admin-text-muted)" }}>
                                This product is set to always be available for purchase. Stock tracking is not enabled.
                            </p>
                            <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                To enable stock tracking, go to the product edit page and enable "Track Inventory".
                            </p>
                        </div>
                    ) : (
                        <>
                            <label className="block text-sm font-medium mb-4" style={{ color: "var(--admin-text)" }}>
                                Stock Quantity
                            </label>
                            
                            {/* Stock Input with +/- buttons */}
                            <div className="flex items-center gap-2 mb-4 w-full">
                        <button
                            onClick={onDecrement}
                            disabled={updating || currentStock <= 0}
                            className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg border-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 active:scale-95 flex items-center justify-center flex-shrink-0"
                            style={{ 
                                borderColor: "var(--admin-border)",
                                color: "var(--admin-text)"
                            }}
                            aria-label="Decrease stock"
                        >
                            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M20 12H4" />
                            </svg>
                        </button>
                        
                        <input
                            type="number"
                            value={stockValue}
                            onChange={(e) => onStockValueChange(e.target.value)}
                            min="0"
                            className="flex-1 min-w-0 px-4 py-3 sm:py-4 rounded-lg border-2 outline-none text-center text-xl sm:text-2xl font-bold transition-all focus:ring-2 focus:ring-offset-0"
                            style={{
                                borderColor: showLowStock 
                                    ? "#D97706" 
                                    : isOutOfStock 
                                    ? "var(--admin-accent)" 
                                    : "var(--admin-border)",
                                background: "var(--admin-bg)",
                                color: "var(--admin-text)",
                            }}
                            onFocus={(e) => {
                                e.target.style.borderColor = "var(--admin-secondary)";
                                e.target.style.boxShadow = "0 0 0 2px rgba(45, 51, 148, 0.1)";
                            }}
                            onBlur={(e) => {
                                e.target.style.borderColor = showLowStock 
                                    ? "#D97706" 
                                    : isOutOfStock 
                                    ? "var(--admin-accent)" 
                                    : "var(--admin-border)";
                                e.target.style.boxShadow = "none";
                            }}
                            placeholder="0"
                            disabled={updating}
                        />
                        
                        <button
                            onClick={onIncrement}
                            disabled={updating}
                            className="w-10 h-10 sm:w-12 sm:h-12 rounded-lg border-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50 active:scale-95 flex items-center justify-center flex-shrink-0"
                            style={{ 
                                borderColor: "var(--admin-border)",
                                color: "var(--admin-text)"
                            }}
                            aria-label="Increase stock"
                        >
                            <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                            </svg>
                        </button>
                    </div>

                            {/* Status Indicator */}
                            {product.low_stock_threshold && (
                                <div className="mb-6">
                                    {isOutOfStock ? (
                                        <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: "var(--admin-accent-light)" }}>
                                            <svg className="w-4 h-4 flex-shrink-0" style={{ color: "var(--admin-accent)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                            </svg>
                                            <span className="text-xs font-medium" style={{ color: "var(--admin-accent)" }}>
                                                Out of Stock
                                            </span>
                                        </div>
                                    ) : showLowStock ? (
                                        <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: "#FEF3C7" }}>
                                            <svg className="w-4 h-4 flex-shrink-0" style={{ color: "#D97706" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                            </svg>
                                            <span className="text-xs font-medium" style={{ color: "#D97706" }}>
                                                Low Stock Alert (Threshold: {product.low_stock_threshold})
                                            </span>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: "#D1FAE5" }}>
                                            <svg className="w-4 h-4 flex-shrink-0" style={{ color: "#059669" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                            </svg>
                                            <span className="text-xs font-medium" style={{ color: "#059669" }}>
                                                In Stock
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Action Buttons */}
                            <div className="flex gap-3 pt-4 border-t" style={{ borderColor: "var(--admin-border)" }}>
                                <button
                                    onClick={onClose}
                                    disabled={updating}
                                    className="flex-1 px-4 py-2.5 rounded-lg border transition-all hover:bg-gray-50 disabled:opacity-50 font-medium"
                                    style={{ 
                                        borderColor: "var(--admin-border)", 
                                        color: "var(--admin-text)" 
                                    }}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={onSave}
                                    disabled={updating}
                                    className="flex-1 px-4 py-2.5 rounded-lg font-medium text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 active:scale-98"
                                    style={{ background: "var(--admin-secondary)" }}
                                >
                                    {updating ? (
                                        <span className="flex items-center justify-center gap-2">
                                            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                            </svg>
                                            Saving...
                                        </span>
                                    ) : (
                                        "Save"
                                    )}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
