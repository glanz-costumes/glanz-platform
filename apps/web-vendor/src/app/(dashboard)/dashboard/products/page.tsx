/**
 * Vendor Products Page - Shopify-style Table Layout
 * List, filter, and manage products with table-first design
 */

"use client";

import * as React from "react";
import Link from "next/link";
import { useProductsStore, Product } from "@/stores/use-products-store";
import { toast } from "@/stores/use-toast-store";
import { ProductsToolbar } from "./_components/products-toolbar";
import { ProductsTable } from "./_components/products-table";
import { ProductsEmpty } from "./_components/products-empty";
import { ProductsSkeleton } from "./_components/products-skeleton";
import { BulkActions } from "./_components/bulk-actions";
import { StockManagementModal } from "./_components/stock-management-modal";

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

    const [viewMode, setViewMode] = React.useState<"table" | "grid">("table");
    const [selectedProducts, setSelectedProducts] = React.useState<Set<string>>(new Set());
    const [deleteConfirmId, setDeleteConfirmId] = React.useState<string | null>(null);
    const [stockManageProduct, setStockManageProduct] = React.useState<Product | null>(null);
    const [stockInputValue, setStockInputValue] = React.useState<string>("");
    const [updatingStock, setUpdatingStock] = React.useState<string | null>(null);
    const [updatingStatus, setUpdatingStatus] = React.useState<string | null>(null);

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

    // Clear selection when filters change
    React.useEffect(() => {
        setSelectedProducts(new Set());
    }, [search, categoryFilter, statusFilter, currentPage]);

    const handleDelete = async (id: string) => {
        try {
            await deleteProduct(id);
            setDeleteConfirmId(null);
            setSelectedProducts((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        } catch {
            // Error handled in store
        }
    };

    const handleStatusToggle = async (product: Product) => {
        if (updatingStatus) return;

        setUpdatingStatus(product.id);
        try {
            await updateProduct(product.id, { is_active: !product.is_active });
            await fetchProducts();
        } catch (error) {
            console.error("Failed to update status:", error);
        } finally {
            setUpdatingStatus(null);
        }
    };

    const handleBulkActivate = async () => {
        const ids = Array.from(selectedProducts);
        try {
            await Promise.all(ids.map((id) => updateProduct(id, { is_active: true })));
            await fetchProducts();
            setSelectedProducts(new Set());
            toast.success(`${ids.length} products activated`);
        } catch (error) {
            toast.error("Failed to activate products");
        }
    };

    const handleBulkDeactivate = async () => {
        const ids = Array.from(selectedProducts);
        try {
            await Promise.all(ids.map((id) => updateProduct(id, { is_active: false })));
            await fetchProducts();
            setSelectedProducts(new Set());
            toast.success(`${ids.length} products deactivated`);
        } catch (error) {
            toast.error("Failed to deactivate products");
        }
    };

    const handleBulkDelete = async () => {
        const ids = Array.from(selectedProducts);
        if (!confirm(`Are you sure you want to delete ${ids.length} product(s)?`)) return;

        try {
            await Promise.all(ids.map((id) => deleteProduct(id)));
            await fetchProducts();
            setSelectedProducts(new Set());
            toast.success(`${ids.length} products deleted`);
        } catch (error) {
            toast.error("Failed to delete products");
        }
    };

    const handleOpenStockModal = (product: Product) => {
        if (product.track_inventory !== true) {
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
        setStockInputValue(Math.max(0, currentValue - 1).toString());
    };

    const handleStockInputChange = (value: string) => {
        setStockInputValue(value);
    };

    const handleStockSave = async () => {
        if (!stockManageProduct) return;

        const parsedValue = parseInt(stockInputValue);
        if (isNaN(parsedValue) || parsedValue < 0) {
            toast.error("Please enter a valid stock quantity");
            return;
        }

        setUpdatingStock(stockManageProduct.id);
        try {
            await updateProduct(stockManageProduct.id, { stock_quantity: parsedValue });
            await fetchProducts();
            handleCloseStockModal();
            toast.success("Stock updated successfully");
        } catch (error) {
            toast.error("Failed to update stock");
        } finally {
            setUpdatingStock(null);
        }
    };

    const handleSelectProduct = (id: string) => {
        setSelectedProducts((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    const handleSelectAll = (selected: boolean) => {
        if (selected) {
            setSelectedProducts(new Set(products.map((p) => p.id)));
        } else {
            setSelectedProducts(new Set());
        }
    };

    const handleClearFilters = () => {
        setSearch("");
        setCategoryFilter("");
        setStatusFilter("");
    };

    const formatCurrency = (n: number) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(n);
    };

    const formatDate = (date: string | Date) => {
        const d = typeof date === "string" ? new Date(date) : date;
        const now = new Date();
        const diffMs = now.getTime() - d.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return "Today";
        if (diffDays === 1) return "Yesterday";
        if (diffDays < 7) return `${diffDays} days ago`;
        if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
        if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
        return `${Math.floor(diffDays / 365)} years ago`;
    };

    const hasActiveFilters = Boolean(search || categoryFilter || statusFilter);
    const totalPages = Math.ceil(totalCount / 12);

    return (
        <div className="mx-auto w-full max-w-6xl px-4 md:px-6 py-6">
            {/* Page Header */}
            <div className="mb-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold" style={{ color: "var(--admin-text)" }}>
                            Products
                        </h1>
                        <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                            Manage your product catalog ({totalCount} {totalCount === 1 ? "product" : "products"})
                        </p>
                    </div>
                </div>
            </div>

            {/* Main Content Card */}
            <div
                className="rounded-xl border overflow-visible"
                style={{
                    borderColor: "var(--admin-border)",
                    background: "var(--admin-bg-card)",
                    boxShadow: "var(--admin-shadow)",
                }}
            >
                {/* Toolbar */}
                <ProductsToolbar
                    search={search}
                    onSearchChange={setSearch}
                    statusFilter={statusFilter}
                    onStatusFilterChange={setStatusFilter}
                    categoryFilter={categoryFilter}
                    onCategoryFilterChange={setCategoryFilter}
                    categories={categories}
                    viewMode={viewMode}
                    onViewModeChange={setViewMode}
                    hasActiveFilters={hasActiveFilters}
                    onClearFilters={handleClearFilters}
                    productCount={totalCount}
                    selectedCount={selectedProducts.size}
                />

                {/* Bulk Actions */}
                <BulkActions
                    selectedCount={selectedProducts.size}
                    onActivate={handleBulkActivate}
                    onDeactivate={handleBulkDeactivate}
                    onDelete={handleBulkDelete}
                    onClearSelection={() => setSelectedProducts(new Set())}
                />

                {/* Table Content */}
                {loading ? (
                    <ProductsSkeleton />
                ) : products.length === 0 ? (
                    <ProductsEmpty hasFilters={hasActiveFilters} onClearFilters={handleClearFilters} />
                ) : viewMode === "table" ? (
                    <ProductsTable
                        products={products}
                        selectedProducts={selectedProducts}
                        onSelectProduct={handleSelectProduct}
                        onSelectAll={handleSelectAll}
                        onEdit={(id) => (window.location.href = `/dashboard/products/${id}`)}
                        onDelete={(id) => setDeleteConfirmId(id)}
                        onStatusToggle={handleStatusToggle}
                        onStockManage={handleOpenStockModal}
                        formatCurrency={formatCurrency}
                        formatDate={formatDate}
                    />
                ) : (
                    <div className="p-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {products.map((product) => (
                                <ProductGridCard
                                    key={product.id}
                                    product={product}
                                    formatCurrency={formatCurrency}
                                    onEdit={() => (window.location.href = `/dashboard/products/${product.id}`)}
                                    onDelete={() => setDeleteConfirmId(product.id)}
                                    onStatusToggle={() => handleStatusToggle(product)}
                                    onStockManage={() => handleOpenStockModal(product)}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {/* Pagination */}
                {!loading && products.length > 0 && totalPages > 1 && (
                    <div
                        className="flex items-center justify-between px-4 py-4 border-t"
                        style={{ borderColor: "var(--admin-border)" }}
                    >
                        <div className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                            Page {currentPage} of {totalPages}
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                disabled={currentPage === 1}
                                className="px-3 py-1.5 text-sm font-medium rounded border transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                style={{
                                    background: "var(--admin-bg-card)",
                                    borderColor: "var(--admin-border)",
                                    color: "var(--admin-text)",
                                }}
                                onMouseEnter={(e) => {
                                    if (!e.currentTarget.disabled) {
                                        e.currentTarget.style.background = "var(--admin-bg-hover)";
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = "var(--admin-bg-card)";
                                }}
                            >
                                Previous
                            </button>
                            <button
                                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                disabled={currentPage === totalPages}
                                className="px-3 py-1.5 text-sm font-medium rounded border transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                                style={{
                                    background: "var(--admin-bg-card)",
                                    borderColor: "var(--admin-border)",
                                    color: "var(--admin-text)",
                                }}
                                onMouseEnter={(e) => {
                                    if (!e.currentTarget.disabled) {
                                        e.currentTarget.style.background = "var(--admin-bg-hover)";
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = "var(--admin-bg-card)";
                                }}
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Delete Confirmation Modal */}
            {deleteConfirmId && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4"
                    style={{ background: "rgba(0, 0, 0, 0.5)" }}
                    onClick={() => setDeleteConfirmId(null)}
                >
                    <div
                        className="rounded-xl p-6 w-full max-w-md"
                        style={{
                            background: "var(--admin-bg-card)",
                            boxShadow: "var(--admin-shadow-lg)",
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <h3 className="text-lg font-semibold mb-2" style={{ color: "var(--admin-text)" }}>
                            Delete Product?
                        </h3>
                        <p className="text-sm mb-6" style={{ color: "var(--admin-text-muted)" }}>
                            This product will be deactivated and hidden from your store. This action can be undone.
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setDeleteConfirmId(null)}
                                className="px-4 py-2 text-sm font-medium rounded border transition-colors"
                                style={{
                                    background: "var(--admin-bg-card)",
                                    borderColor: "var(--admin-border)",
                                    color: "var(--admin-text)",
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.background = "var(--admin-bg-hover)";
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.background = "var(--admin-bg-card)";
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => handleDelete(deleteConfirmId)}
                                className="px-4 py-2 text-sm font-medium text-white rounded transition-colors hover:opacity-90"
                                style={{ background: "var(--admin-accent)" }}
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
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

// Grid Card Component (for optional grid view)
function ProductGridCard({
    product,
    formatCurrency,
    onEdit,
    onDelete,
    onStatusToggle,
    onStockManage,
}: {
    product: Product;
    formatCurrency: (n: number) => string;
    onEdit: () => void;
    onDelete: () => void;
    onStatusToggle: () => void;
    onStockManage: () => void;
}) {
    const [isMenuOpen, setIsMenuOpen] = React.useState(false);
    const menuRef = React.useRef<HTMLDivElement>(null);
    const buttonRef = React.useRef<HTMLButtonElement>(null);
    const [menuPosition, setMenuPosition] = React.useState<"bottom" | "top">("bottom");

    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };

        if (isMenuOpen) {
            document.addEventListener("mousedown", handleClickOutside);
            
            // Calculate position to prevent going off-screen
            if (buttonRef.current) {
                const rect = buttonRef.current.getBoundingClientRect();
                const spaceBelow = window.innerHeight - rect.bottom;
                const spaceAbove = rect.top;
                setMenuPosition(spaceBelow < 200 && spaceAbove > spaceBelow ? "top" : "bottom");
            }
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isMenuOpen]);

    return (
        <div
            className="border rounded-lg overflow-hidden transition-all hover:shadow-md"
            style={{
                borderColor: "var(--admin-border)",
                background: "var(--admin-bg-card)",
                boxShadow: "var(--admin-shadow-sm)",
            }}
        >
            <div className="relative h-48" style={{ background: "var(--admin-bg)" }}>
                {product.primary_image_url ? (
                    <img
                        src={product.primary_image_url}
                        alt={product.name}
                        className="w-full h-full object-cover"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center" style={{ color: "var(--admin-text-muted)" }}>
                        <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                    </div>
                )}
                <span
                    className="absolute top-2 right-2 px-2 py-0.5 rounded text-xs font-medium"
                    style={{
                        background: product.is_active ? "var(--admin-success-light)" : "var(--admin-bg)",
                        color: product.is_active ? "var(--admin-success-dark)" : "var(--admin-text-muted)",
                    }}
                >
                    {product.is_active ? "Active" : "Draft"}
                </span>
            </div>
            <div className="p-4">
                <h3 className="font-medium text-sm mb-1 truncate" style={{ color: "var(--admin-text)" }}>
                    {product.name}
                </h3>
                <p className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    {product.category?.name || "Uncategorized"}
                </p>
                <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold" style={{ color: "var(--admin-text)" }}>
                        {formatCurrency(product.base_price)}
                    </span>
                    {product.track_inventory === true ? (
                        <button
                            onClick={() => onStockManage()}
                            className="text-xs transition-colors hover:opacity-80 underline"
                            style={{ color: "var(--admin-secondary)" }}
                        >
                            {product.total_stock || 0} in stock
                        </button>
                    ) : (
                        <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                            Always available
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <button
                        onClick={onEdit}
                        className="flex-1 px-3 py-1.5 text-xs font-medium text-white rounded transition-colors hover:opacity-90"
                        style={{ background: "var(--admin-secondary)" }}
                    >
                        Edit
                    </button>
                    <div className="relative" ref={menuRef}>
                        <button
                            ref={buttonRef}
                            onClick={() => setIsMenuOpen(!isMenuOpen)}
                            className="p-1.5 rounded transition-colors"
                            style={{
                                color: "var(--admin-text-muted)",
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = "var(--admin-bg-hover)";
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = "transparent";
                            }}
                            aria-label="More actions"
                        >
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                            </svg>
                        </button>

                        {isMenuOpen && (
                            <div
                                className={`absolute right-0 w-40 rounded-md shadow-lg z-[100] ${
                                    menuPosition === "top" ? "bottom-full mb-1" : "top-full mt-1"
                                }`}
                                style={{
                                    background: "var(--admin-bg-card)",
                                    boxShadow: "var(--admin-shadow-lg)",
                                    border: "1px solid var(--admin-border)",
                                }}
                            >
                                <div className="py-1">
                                    {product.track_inventory === true && (
                                        <button
                                            onClick={() => {
                                                onStockManage();
                                                setIsMenuOpen(false);
                                            }}
                                            className="w-full text-left px-3 py-2 text-xs transition-colors"
                                            style={{ color: "var(--admin-text)" }}
                                            onMouseEnter={(e) => {
                                                e.currentTarget.style.background = "var(--admin-bg-hover)";
                                            }}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.style.background = "transparent";
                                            }}
                                        >
                                            Manage stock
                                        </button>
                                    )}
                                    <button
                                        onClick={() => {
                                            onStatusToggle();
                                            setIsMenuOpen(false);
                                        }}
                                        className="w-full text-left px-3 py-2 text-xs transition-colors"
                                        style={{ color: "var(--admin-text)" }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = "var(--admin-bg-hover)";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = "transparent";
                                        }}
                                    >
                                        {product.is_active ? "Set inactive" : "Set active"}
                                    </button>
                                    <div className="my-1" style={{ borderColor: "var(--admin-border)", borderTopWidth: "1px" }} />
                                    <button
                                        onClick={() => {
                                            onDelete();
                                            setIsMenuOpen(false);
                                        }}
                                        className="w-full text-left px-3 py-2 text-xs transition-colors"
                                        style={{ color: "var(--admin-accent)" }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = "var(--admin-accent-light)";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = "transparent";
                                        }}
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
