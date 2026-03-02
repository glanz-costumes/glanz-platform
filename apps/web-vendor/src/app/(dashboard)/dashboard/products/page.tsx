/**
 * Vendor Products Page - Shopify-style Table Layout
 * List, filter, and manage products with table-first design
 */

"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useProductsQuery, productKeys, usePrefetchProductsNextPage, useCategoriesQuery, useUpdateProductMutation, useDeleteProductMutation, usePrefetchProduct } from "@/lib/hooks/use-products-query";
import { useVendorIdStore } from "@/stores/use-vendor-id-store";
import { toast } from "@/stores/use-toast-store";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { Product } from "@/domain/products";
import { ProductsService } from "@/domain/products";
import { ProductsToolbar } from "./_components/products-toolbar";
import { ProductsTable } from "./_components/products-table";
import { ProductsEmpty } from "./_components/products-empty";
import { ProductsSkeleton } from "./_components/products-skeleton";
import { BulkActions } from "./_components/bulk-actions";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ITEMS_PER_PAGE = 12;

// Lazy load heavy components
const StockManagementModalLazy = React.lazy(() =>
    import("./_components/stock-management-modal").then((m) => ({ default: m.StockManagementModal }))
);

const ProductsTableLazy = React.lazy(() =>
    import("./_components/products-table").then((m) => ({ default: m.ProductsTable }))
);

export default function ProductsPage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const fetchVendorId = useVendorIdStore((state) => state.fetchVendorId);

    React.useEffect(() => {
        fetchVendorId();
    }, [fetchVendorId]);

    // Local state for filters (no Zustand dependency)
    const [search, setSearch] = React.useState("");
    const [debouncedSearch, setDebouncedSearch] = React.useState("");
    const [categoryFilter, setCategoryFilter] = React.useState("");
    const [statusFilter, setStatusFilter] = React.useState("");
    const [listingModeFilter, setListingModeFilter] = React.useState("");
    const [sortOrder, setSortOrder] = React.useState("newest");
    const [currentPage, setCurrentPage] = React.useState(1);
    
    // TanStack Query hooks
    const { data: categoriesData } = useCategoriesQuery();
    const categories = categoriesData || [];
    const prefetchProduct = usePrefetchProduct();
    
    // Mutations
    const updateProductMutation = useUpdateProductMutation();
    const deleteProductMutation = useDeleteProductMutation();

    const filters = React.useMemo(
        () => ({
            search: debouncedSearch.trim() || undefined,
            categoryId: categoryFilter || undefined,
            isActive: statusFilter === "" ? undefined : statusFilter === "true",
            listingMode: (listingModeFilter as any) || undefined,
            sort: sortOrder,
            page: currentPage,
            limit: ITEMS_PER_PAGE,
        }),
        [debouncedSearch, categoryFilter, statusFilter, listingModeFilter, sortOrder, currentPage]
    );

    const { data, isLoading, isPlaceholderData } = useProductsQuery(filters);
    const prefetchNextPage = usePrefetchProductsNextPage();

    const products = data?.products ?? [];
    const totalCount = data?.total ?? 0;
    const loading = isLoading && !isPlaceholderData;

    React.useEffect(() => {
        if (data?.products?.length && data.totalPages > currentPage) {
            prefetchNextPage(filters);
        }
    }, [data?.products?.length, data?.totalPages, currentPage, prefetchNextPage, filters]);

    const [viewMode, setViewMode] = React.useState<"table" | "grid">("table");
    const [selectedProducts, setSelectedProducts] = React.useState<Set<string>>(new Set());
    const [deleteConfirmId, setDeleteConfirmId] = React.useState<string | null>(null);
    const [stockManageProduct, setStockManageProduct] = React.useState<Product | null>(null);
    const [updatingStock, setUpdatingStock] = React.useState<string | null>(null);
    const [updatingStatus, setUpdatingStatus] = React.useState<string | null>(null);
    const [deletingProduct, setDeletingProduct] = React.useState<string | null>(null);

    // Debounce search
    React.useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(search), 500);
        return () => clearTimeout(timer);
    }, [search]);

    // Clear selection when filters change
    React.useEffect(() => {
        setSelectedProducts(new Set());
    }, [search, categoryFilter, statusFilter, listingModeFilter, sortOrder, currentPage]);

    const handleDelete = async (id: string) => {
        if (deletingProduct) return;
        setDeletingProduct(id);
        setDeleteConfirmId(null);
        try {
            setSelectedProducts((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
            await deleteProductMutation.mutateAsync(id);
            toast.success("Product deleted successfully");
        } catch {
            // Error handled by mutation
        } finally {
            setDeletingProduct(null);
        }
    };

    const handleStatusToggle = async (product: Product) => {
        if (updatingStatus) return;
        setUpdatingStatus(product.id);
        try {
            await updateProductMutation.mutateAsync({
                id: product.id,
                updates: { is_active: !product.is_active },
            });
        } catch {
            // Error handled by mutation
        } finally {
            setUpdatingStatus(null);
        }
    };

    const handleBulkActivate = async () => {
        const ids = Array.from(selectedProducts);
        try {
            await Promise.all(ids.map((id) => updateProductMutation.mutateAsync({ id, updates: { is_active: true } })));
            setSelectedProducts(new Set());
            toast.success(`${ids.length} products activated`);
        } catch {
            toast.error("Failed to activate products");
        }
    };

    const handleBulkDeactivate = async () => {
        const ids = Array.from(selectedProducts);
        try {
            await Promise.all(ids.map((id) => updateProductMutation.mutateAsync({ id, updates: { is_active: false } })));
            setSelectedProducts(new Set());
            toast.success(`${ids.length} products deactivated`);
        } catch {
            toast.error("Failed to deactivate products");
        }
    };

    const handleBulkDelete = async () => {
        const ids = Array.from(selectedProducts);
        if (!confirm(`Are you sure you want to delete ${ids.length} product(s)?`)) return;
        try {
            await Promise.all(ids.map((id) => deleteProductMutation.mutateAsync(id)));
            setSelectedProducts(new Set());
            toast.success(`${ids.length} products deleted`);
        } catch {
            toast.error("Failed to delete products");
        }
    };

    const handleOpenStockModal = (product: Product) => {
        setStockManageProduct(product);
    };

    const handlePrefetchProductDetail = React.useCallback(
        (productId: string) => {
            if (!productId) return;
            prefetchProduct(productId);
            router.prefetch(`/dashboard/products/${productId}`);
        },
        [prefetchProduct, router]
    );

    const handleCloseStockModal = () => {
        setStockManageProduct(null);
    };

    const handleStockSave = async (updates: { variantId?: string; stock: number }[]) => {
        if (!stockManageProduct) return;
        const productId = stockManageProduct.id;
        const hasVariantInventory = (stockManageProduct.variants?.length ?? 0) > 0;
        const updatesToApply = hasVariantInventory
            ? updates.filter((update) => Boolean(update.variantId))
            : updates.filter((update) => !update.variantId);

        const applyStockUpdates = (product: Product): Product => {
            let nextProduct = { ...product };

            for (const update of updatesToApply) {
                if (update.variantId) {
                    nextProduct = {
                        ...nextProduct,
                        variants: (nextProduct.variants || []).map((variant) =>
                            variant.id === update.variantId
                                ? { ...variant, stock_quantity: update.stock }
                                : variant
                        ),
                    };
                } else {
                    nextProduct = {
                        ...nextProduct,
                        total_stock: update.stock,
                    };
                }
            }

            if ((nextProduct.variants?.length ?? 0) > 0) {
                const recalculatedTotal = (nextProduct.variants || []).reduce(
                    (sum, variant) => sum + (variant.stock_quantity || 0),
                    0
                );
                nextProduct = { ...nextProduct, total_stock: recalculatedTotal };
            }

            return nextProduct;
        };

        const previousDetail = queryClient.getQueryData(productKeys.detail(productId));
        const previousListEntries = queryClient.getQueriesData({ queryKey: productKeys.lists() });
        
        setUpdatingStock(productId);
        try {
            const optimisticProduct = applyStockUpdates(stockManageProduct);

            queryClient.setQueryData(productKeys.detail(productId), optimisticProduct);
            queryClient.setQueriesData({ queryKey: productKeys.lists() }, (oldData: any) => {
                if (!oldData || !Array.isArray(oldData.products)) return oldData;
                return {
                    ...oldData,
                    products: oldData.products.map((product: Product) =>
                        product.id === productId ? { ...product, ...optimisticProduct } : product
                    ),
                };
            });

            handleCloseStockModal();

            await Promise.all(
                updatesToApply.map((update) => {
                    if (update.variantId) {
                        return ProductsService.updateVariant(productId, update.variantId, {
                            stock_quantity: update.stock,
                        });
                    }

                    return ProductsService.updateProduct(productId, {
                        total_stock: update.stock,
                    });
                })
            );

            const refreshedProduct = await ProductsService.getProduct(productId);
            if (refreshedProduct) {
                queryClient.setQueryData(productKeys.detail(productId), refreshedProduct);
                queryClient.setQueriesData({ queryKey: productKeys.lists() }, (oldData: any) => {
                    if (!oldData || !Array.isArray(oldData.products)) return oldData;
                    return {
                        ...oldData,
                        products: oldData.products.map((product: Product) =>
                            product.id === productId
                                ? {
                                      ...product,
                                      total_stock: refreshedProduct.total_stock,
                                      track_inventory: refreshedProduct.track_inventory,
                                      low_stock_threshold: refreshedProduct.low_stock_threshold,
                                      variants: refreshedProduct.variants,
                                      updated_at: refreshedProduct.updated_at,
                                  }
                                : product
                        ),
                    };
                });
            }

            toast.success("Stock updated successfully");
        } catch (error) {
            queryClient.setQueryData(productKeys.detail(productId), previousDetail);
            previousListEntries.forEach(([queryKey, queryData]) => {
                queryClient.setQueryData(queryKey, queryData);
            });
            console.error("Stock update error:", error);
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
        setListingModeFilter("");
        setSortOrder("newest");
    };

    const formatCurrency = React.useCallback((n: number) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 0,
        }).format(n);
    }, []);

    const formatDate = React.useCallback((date: string | Date) => {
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
    }, []);

    const hasActiveFilters = Boolean(search || categoryFilter || statusFilter);
    const totalPages = data?.totalPages ?? Math.ceil(totalCount / ITEMS_PER_PAGE);

    return (
        <div className="space-y-5 pb-8">
            {/* Page Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl md:text-[40px] md:leading-[1.1] font-semibold" style={{ color: "var(--admin-text)" }}>
                        Products
                    </h1>
                    <p className="text-sm mt-1" style={{ color: "var(--admin-text-muted)" }}>
                        Manage your catalog ({totalCount} {totalCount === 1 ? "product" : "products"})
                    </p>
                </div>
            </div>

            {/* Main Content Card */}
            <Card
                className="overflow-hidden rounded-2xl"
                style={{ borderColor: "var(--admin-border)", boxShadow: "var(--admin-shadow-sm)" }}
            >
                {/* Toolbar */}
                <ProductsToolbar
                    search={search}
                    onSearchChange={setSearch}
                    statusFilter={statusFilter}
                    onStatusFilterChange={setStatusFilter}
                    categoryFilter={categoryFilter}
                    onCategoryFilterChange={setCategoryFilter}
                    listingModeFilter={listingModeFilter}
                    onListingModeFilterChange={setListingModeFilter}
                    sortOrder={sortOrder}
                    onSortOrderChange={setSortOrder}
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
                    <React.Suspense fallback={<ProductsSkeleton />}>
                            <ProductsTableLazy
                                products={products}
                                selectedProducts={selectedProducts}
                                onSelectProduct={handleSelectProduct}
                                onSelectAll={handleSelectAll}
                                onEdit={(id) => router.push(`/dashboard/products/${id}`)}
                                onPrefetchDetail={handlePrefetchProductDetail}
                                onDelete={(id) => {
                                    if (!deletingProduct) {
                                        setDeleteConfirmId(id);
                                    }
                                }}
                                onStatusToggle={handleStatusToggle}
                                onStockManage={handleOpenStockModal}
                                formatCurrency={formatCurrency}
                                formatDate={formatDate}
                                updatingProductId={updatingStock}
                            />
                    </React.Suspense>
                ) : (
                    <div className="p-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {products.map((product) => (
                                <ProductGridCard
                                    key={product.id}
                                    product={product}
                                    formatCurrency={formatCurrency}
                                    onEdit={() => router.push(`/dashboard/products/${product.id}`)}
                                    onPrefetchDetail={() => handlePrefetchProductDetail(product.id)}
                                    onDelete={() => {
                                        if (!deletingProduct) {
                                            setDeleteConfirmId(product.id);
                                        }
                                    }}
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
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                disabled={currentPage === 1}
                            >
                                Previous
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                disabled={currentPage === totalPages}
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                )}
            </Card>

            {/* Delete Confirmation Modal */}
            <ConfirmDialog
                open={!!deleteConfirmId}
                title="Delete Product?"
                message="This product and all its variants will be removed from your active list. You can restore them later if needed."
                confirmText={deletingProduct === deleteConfirmId ? "Deleting..." : "Delete"}
                cancelText="Cancel"
                variant="danger"
                onConfirm={() => deleteConfirmId && handleDelete(deleteConfirmId)}
                onCancel={() => setDeleteConfirmId(null)}
            />

            {/* Stock Management Modal - lazy loaded */}
            {stockManageProduct && (
                <React.Suspense fallback={null}>
                    <StockManagementModalLazy
                        product={stockManageProduct}
                        onClose={handleCloseStockModal}
                        onSave={handleStockSave}
                        updating={updatingStock === stockManageProduct.id}
                    />
                </React.Suspense>
            )}
        </div>
    );
}

const ProductGridCard = React.memo(function ProductGridCard({
    product,
    formatCurrency,
    onEdit,
    onPrefetchDetail,
    onDelete,
    onStatusToggle,
    onStockManage,
}: {
    product: Product;
    formatCurrency: (n: number) => string;
    onEdit: () => void;
    onPrefetchDetail: () => void;
    onDelete: () => void;
    onStatusToggle: () => void;
    onStockManage: () => void;
}) {
    const variantStock = (product.variants || []).reduce(
        (sum, variant) => sum + (variant.stock_quantity || 0),
        0
    );
    const hasVariantInventory = (product.variants?.length ?? 0) > 0;
    const effectiveStock = hasVariantInventory
        ? variantStock
        : (product.total_stock || 0);

    return (
        <div
            className="border rounded-lg overflow-hidden transition-all hover:shadow-md"
            style={{
                borderColor: "var(--admin-border)",
                background: "var(--admin-bg-card)",
                boxShadow: "var(--admin-shadow-sm)",
            }}
        >
            <div className="relative aspect-[3/4] w-full" style={{ background: "var(--admin-bg)" }}>
                {(() => {
                    const thumb = product.primary_image_url || 
                                product.colors?.[0]?.images?.[0]?.image_url || 
                                product.image_urls?.[0];
                    
                    if (thumb) {
                        return (
                            <Image
                                src={thumb}
                                alt={product.name}
                                fill
                                className="object-contain"
                                loading="lazy"
                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                unoptimized
                            />
                        );
                    }
                    return (
                        <div className="w-full h-full flex items-center justify-center" style={{ color: "var(--admin-text-muted)" }}>
                            <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </div>
                    );
                })()}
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
                <Link
                    href={`/dashboard/products/${product.id}`}
                    prefetch
                    className="font-medium text-sm mb-1 truncate hover:underline block"
                    style={{ color: "var(--admin-text)" }}
                    onMouseEnter={onPrefetchDetail}
                    onFocus={onPrefetchDetail}
                    onTouchStart={onPrefetchDetail}
                >
                    {product.name}
                </Link>
                <p className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    {product.category?.name || "Uncategorized"}
                </p>
                <p className="text-xs mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    Variants: {product.variants?.length ?? 0}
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
                            {effectiveStock} in stock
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
                        onMouseEnter={onPrefetchDetail}
                        onFocus={onPrefetchDetail}
                        onTouchStart={onPrefetchDetail}
                        className="flex-1 px-3 py-1.5 text-xs font-medium text-white rounded transition-colors hover:opacity-90"
                        style={{ background: "var(--admin-secondary)" }}
                    >
                        Edit
                    </button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button
                                className="p-1.5 rounded transition-colors hover:bg-accent"
                                aria-label="More actions"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                                </svg>
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            {product.track_inventory === true && (
                                <DropdownMenuItem onClick={() => onStockManage()}>
                                    Manage stock
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={() => onStatusToggle()}>
                                {product.is_active ? "Set inactive" : "Set active"}
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem variant="destructive" onClick={() => onDelete()}>
                                Delete
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </div>
    );
});
