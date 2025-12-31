/**
 * Vendor Products Page
 * List, filter, and manage products
 */

"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useProductsStore, Product } from "@/stores/use-products-store";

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
    } = useProductsStore();

    const [deleteConfirmId, setDeleteConfirmId] = React.useState<string | null>(null);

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
                <Link
                    href="/dashboard/products/new"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-white"
                    style={{ background: "var(--admin-primary)" }}
                >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Product
                </Link>
            </div>

            {/* Filters */}
            <div
                className="rounded-xl p-4 mb-6"
                style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
            >
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* Search */}
                    <div className="md:col-span-2">
                        <div className="relative">
                            <svg
                                className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5"
                                style={{ color: "var(--admin-text-muted)" }}
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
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
                                placeholder="Search products..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 rounded-lg border outline-none transition-all focus:ring-2"
                                style={{
                                    borderColor: "var(--admin-border)",
                                    background: "var(--admin-bg)",
                                }}
                            />
                        </div>
                    </div>

                    {/* Category Filter */}
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="px-4 py-2.5 rounded-lg border outline-none"
                        style={{
                            borderColor: "var(--admin-border)",
                            background: "var(--admin-bg)",
                            color: "var(--admin-text)",
                        }}
                    >
                        <option value="">All Categories</option>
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
                        className="px-4 py-2.5 rounded-lg border outline-none"
                        style={{
                            borderColor: "var(--admin-border)",
                            background: "var(--admin-bg)",
                            color: "var(--admin-text)",
                        }}
                    >
                        <option value="">All Status</option>
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                    </select>
                </div>
            </div>

            {/* Products Grid */}
            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <div
                        className="w-8 h-8 border-4 rounded-full animate-spin"
                        style={{ borderColor: "var(--admin-border)", borderTopColor: "var(--admin-primary)" }}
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
                            style={{ background: "var(--admin-primary)" }}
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
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {products.map((product) => (
                            <ProductCard
                                key={product.id}
                                product={product}
                                formatCurrency={formatCurrency}
                                onDelete={() => setDeleteConfirmId(product.id)}
                            />
                        ))}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 mt-8">
                            <button
                                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                                disabled={currentPage === 1}
                                className="px-3 py-2 rounded-lg disabled:opacity-50"
                                style={{ border: "1px solid var(--admin-border)" }}
                            >
                                Previous
                            </button>
                            <span className="px-4" style={{ color: "var(--admin-text-muted)" }}>
                                Page {currentPage} of {totalPages}
                            </span>
                            <button
                                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                                disabled={currentPage === totalPages}
                                className="px-3 py-2 rounded-lg disabled:opacity-50"
                                style={{ border: "1px solid var(--admin-border)" }}
                            >
                                Next
                            </button>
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
        </div>
    );
}

// Product Card Component
function ProductCard({
    product,
    formatCurrency,
    onDelete,
}: {
    product: Product;
    formatCurrency: (n: number) => string;
    onDelete: () => void;
}) {
    return (
        <div
            className="rounded-xl overflow-hidden"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
        >
            {/* Image */}
            <div className="relative h-48 bg-gray-100">
                {product.primary_image_url ? (
                    <Image
                        src={product.primary_image_url}
                        alt={product.name}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center">
                        <svg
                            className="w-12 h-12"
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
                {/* Status Badge */}
                <span
                    className="absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-medium"
                    style={{
                        background: product.is_active ? "var(--admin-success)" : "var(--admin-text-muted)",
                        color: "#fff",
                    }}
                >
                    {product.is_active ? "Active" : "Inactive"}
                </span>
            </div>

            {/* Content */}
            <div className="p-4">
                <h3 className="font-semibold truncate mb-1" style={{ color: "var(--admin-text)" }}>
                    {product.name}
                </h3>
                <p className="text-sm mb-2" style={{ color: "var(--admin-text-muted)" }}>
                    {product.category?.name || "No category"}
                </p>
                <div className="flex items-center justify-between mb-3">
                    <span className="text-lg font-bold" style={{ color: "var(--admin-primary)" }}>
                        {formatCurrency(product.base_price)}
                    </span>
                    <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                        Stock: {product.total_stock}
                    </span>
                </div>
                {product.variants && product.variants.length > 0 && (
                    <p className="text-xs mb-3" style={{ color: "var(--admin-text-muted)" }}>
                        {product.variants.length} variant{product.variants.length > 1 ? "s" : ""}
                    </p>
                )}
                {/* Actions */}
                <div className="flex gap-2">
                    <Link
                        href={`/dashboard/products/${product.id}`}
                        className="flex-1 text-center py-2 rounded-lg text-sm font-medium"
                        style={{ background: "var(--admin-primary)", color: "#fff" }}
                    >
                        Edit
                    </Link>
                    <button
                        onClick={onDelete}
                        className="px-3 py-2 rounded-lg cursor-pointer"
                        style={{ border: "1px solid var(--admin-border)", color: "var(--admin-danger)" }}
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
    );
}
