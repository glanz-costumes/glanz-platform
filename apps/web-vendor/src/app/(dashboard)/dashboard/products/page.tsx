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
    const [viewProduct, setViewProduct] = React.useState<Product | null>(null);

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
                                onView={() => setViewProduct(product)}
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

            {/* View Product Modal */}
            {viewProduct && (
                <ProductViewModal
                    product={viewProduct}
                    formatCurrency={formatCurrency}
                    onClose={() => setViewProduct(null)}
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
}: {
    product: Product;
    formatCurrency: (n: number) => string;
    onView: () => void;
    onDelete: () => void;
}) {
    return (
        <div
            className="rounded-xl overflow-hidden cursor-pointer transition-transform hover:scale-[1.02]"
            style={{ background: "var(--admin-bg-card)", boxShadow: "var(--admin-shadow)" }}
            onClick={onView}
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
                <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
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
                                style={{ border: "2px solid var(--admin-primary)" }}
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
                            <p className="text-xl font-bold" style={{ color: "var(--admin-primary)" }}>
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
                                Attributes
                            </h4>
                            <div className="space-y-2">
                                {product.gender?.length > 0 && (
                                    <p className="text-sm">
                                        <span style={{ color: "var(--admin-text-muted)" }}>Gender: </span>
                                        <span style={{ color: "var(--admin-text)" }}>{product.gender.join(", ")}</span>
                                    </p>
                                )}
                                {product.age_group?.length > 0 && (
                                    <p className="text-sm">
                                        <span style={{ color: "var(--admin-text-muted)" }}>Age Group: </span>
                                        <span style={{ color: "var(--admin-text)" }}>{product.age_group.join(", ")}</span>
                                    </p>
                                )}
                                {product.theme?.length > 0 && (
                                    <p className="text-sm">
                                        <span style={{ color: "var(--admin-text-muted)" }}>Theme: </span>
                                        <span style={{ color: "var(--admin-text)" }}>{product.theme.join(", ")}</span>
                                    </p>
                                )}
                                {product.tags?.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                        {product.tags.map((tag, i) => (
                                            <span
                                                key={i}
                                                className="px-2 py-1 rounded text-xs"
                                                style={{
                                                    background: "var(--admin-primary-light)",
                                                    color: "var(--admin-primary)",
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
                                Created
                            </p>
                            <p className="text-sm" style={{ color: "var(--admin-text)" }}>
                                {new Date(product.created_at).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                })}
                            </p>
                        </div>
                        <div>
                            <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                Last Updated
                            </p>
                            <p className="text-sm" style={{ color: "var(--admin-text)" }}>
                                {new Date(product.updated_at).toLocaleDateString("en-IN", {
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
