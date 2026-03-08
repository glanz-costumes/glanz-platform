/**
 * Product Picker Component
 * Searchable product selection with images and variant selection
 * Matches vendor dashboard theme
 */

"use client";

import * as React from "react";
import Image from "next/image";
import type { Product, ProductVariant } from "@/domain/products";

interface ProductPickerProps {
    products: Product[];
    isLoading?: boolean;
    onSelectProduct: (product: Product, variant?: ProductVariant) => void;
    onSearchChange?: (query: string) => void; // Optional callback for search-based loading
}

export function ProductPicker({ products, isLoading = false, onSelectProduct, onSearchChange }: ProductPickerProps) {
    const [searchQuery, setSearchQuery] = React.useState("");
    const [selectedProductId, setSelectedProductId] = React.useState<string | null>(null);
    const [filteredProducts, setFilteredProducts] = React.useState<Product[]>(products);

    // Debounce search for server-side filtering
    React.useEffect(() => {
        const timer = setTimeout(() => {
            if (onSearchChange) {
                onSearchChange(searchQuery);
            }
        }, 300);
        return () => clearTimeout(timer);
    }, [searchQuery, onSearchChange]);

    // Filter products based on search (client-side fallback)
    React.useEffect(() => {
        if (!searchQuery.trim()) {
            setFilteredProducts(products);
            return;
        }

        const query = searchQuery.trim().toLowerCase();
        const filtered = products.filter((product) => product.name.toLowerCase().includes(query));
        setFilteredProducts(filtered);
    }, [searchQuery, products]);

    const handleProductSelect = (product: Product) => {
        setSelectedProductId(product.id === selectedProductId ? null : product.id);
    };

    const handleVariantSelect = (product: Product, variant: ProductVariant | undefined) => {
        onSelectProduct(product, variant);
        setSelectedProductId(null);
        setSearchQuery("");
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(amount);
    };

    return (
        <div className="space-y-4">
            {/* Search Bar */}
            <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2">
                    <svg className="w-5 h-5" style={{ color: "var(--admin-text-muted)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                </div>
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products by name..."
                    className="w-full pl-10 pr-3 py-2 rounded-lg"
                    style={{
                        background: "var(--admin-bg-card)",
                        border: "1px solid var(--admin-border)",
                        color: "var(--admin-text)",
                    }}
                    onFocus={(e) => {
                        e.target.style.borderColor = "var(--admin-secondary)";
                        e.target.style.outline = "none";
                    }}
                    onBlur={(e) => {
                        e.target.style.borderColor = "var(--admin-border)";
                    }}
                />
            </div>

            {/* Products Grid */}
            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div
                            key={i}
                            className="animate-pulse rounded-lg border p-4"
                            style={{
                                background: "var(--admin-bg-card)",
                                borderColor: "var(--admin-border)",
                            }}
                        >
                            <div className="w-full h-32 bg-gray-200 rounded-lg mb-3" />
                            <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                            <div className="h-4 bg-gray-200 rounded w-1/2" />
                        </div>
                    ))}
                </div>
            ) : filteredProducts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[500px] overflow-y-auto p-1">
                    {filteredProducts.map((product) => {
                        const hasVariants = product.variants && product.variants.filter((v) => !v.is_deleted && v.is_available).length > 0;
                        const isSelected = selectedProductId === product.id;
                        const productImage = product.primary_image_url;

                        return (
                            <div key={product.id} className="space-y-2">
                                {/* Product Card */}
                                <button
                                    type="button"
                                    onClick={() => handleProductSelect(product)}
                                    className="w-full text-left rounded-lg border p-4 transition-all"
                                    style={{
                                        background: isSelected ? "var(--admin-secondary-light)" : "var(--admin-bg-card)",
                                        borderColor: isSelected ? "var(--admin-secondary)" : "var(--admin-border)",
                                        borderWidth: isSelected ? "2px" : "1px",
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!isSelected) {
                                            e.currentTarget.style.borderColor = "var(--admin-secondary)";
                                            e.currentTarget.style.background = "var(--admin-bg-hover)";
                                        }
                                    }}
                                    onMouseLeave={(e) => {
                                        if (!isSelected) {
                                            e.currentTarget.style.borderColor = "var(--admin-border)";
                                            e.currentTarget.style.background = "var(--admin-bg-card)";
                                        }
                                    }}
                                >
                                    <div className="flex gap-4">
                                        {/* Product Image */}
                                        <div
                                            className="w-20 h-20 rounded-lg overflow-hidden flex-shrink-0 border"
                                            style={{
                                                background: "var(--admin-bg)",
                                                borderColor: "var(--admin-border)",
                                            }}
                                        >
                                            {productImage ? (
                                                <Image
                                                    src={productImage}
                                                    alt={product.name}
                                                    width={80}
                                                    height={80}
                                                    className="w-full h-full object-cover"
                                                    unoptimized
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center" style={{ color: "var(--admin-text-muted)" }}>
                                                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            strokeWidth={2}
                                                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                        />
                                                    </svg>
                                                </div>
                                            )}
                                        </div>

                                        {/* Product Details */}
                                        <div className="flex-1 min-w-0">
                                            <h3
                                                className="font-medium mb-1 truncate"
                                                style={{
                                                    color: isSelected ? "var(--admin-secondary-dark)" : "var(--admin-text)",
                                                }}
                                            >
                                                {product.name}
                                            </h3>
                                            <p className="text-lg font-semibold mb-1" style={{ color: "var(--admin-secondary)" }}>
                                                {formatCurrency(product.base_price)}
                                            </p>
                                            {hasVariants && (
                                                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                                    {product.variants?.filter((v) => !v.is_deleted && v.is_available).length} variants available
                                                </p>
                                            )}
                                            {!hasVariants && (
                                                <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                                    No variants
                                                </p>
                                            )}
                                        </div>

                                        {/* Selection Indicator */}
                                        {isSelected && (
                                            <div className="flex-shrink-0">
                                                <div
                                                    className="w-6 h-6 rounded-full flex items-center justify-center"
                                                    style={{
                                                        background: "var(--admin-secondary)",
                                                    }}
                                                >
                                                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </button>

                                {/* Product Details Panel (shown when product is selected) */}
                                {isSelected && (
                                    <div
                                        className="mt-2 p-4 rounded-lg border space-y-4"
                                        style={{
                                            background: "var(--admin-bg-card)",
                                            borderColor: "var(--admin-border)",
                                        }}
                                    >
                                        {/* Product Description */}
                                        {product.short_description && (
                                            <div>
                                                <p className="text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
                                                    Description
                                                </p>
                                                <p className="text-sm" style={{ color: "var(--admin-text)" }}>
                                                    {product.short_description}
                                                </p>
                                            </div>
                                        )}
                                        {product.description && (
                                            <div>
                                                <p className="text-xs font-medium mb-1" style={{ color: "var(--admin-text-muted)" }}>
                                                    Full Description
                                                </p>
                                                <p className="text-sm line-clamp-3" style={{ color: "var(--admin-text)" }}>
                                                    {product.description}
                                                </p>
                                            </div>
                                        )}

                                        {/* Product Info */}
                                        <div className="grid grid-cols-2 gap-3 text-xs">
                                            {product.category && (
                                                <div>
                                                    <span style={{ color: "var(--admin-text-muted)" }}>Category: </span>
                                                    <span style={{ color: "var(--admin-text)" }}>{product.category.name}</span>
                                                </div>
                                            )}
                                            <div>
                                                <span style={{ color: "var(--admin-text-muted)" }}>Stock: </span>
                                                <span style={{ color: "var(--admin-text)" }}>{product.total_stock || 0}</span>
                                            </div>
                                            {product.compare_at_price && (
                                                <div>
                                                    <span style={{ color: "var(--admin-text-muted)" }}>MRP: </span>
                                                    <span className="line-through" style={{ color: "var(--admin-text-muted)" }}>
                                                        {formatCurrency(product.compare_at_price)}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Size Chart Preview */}
                                        {((product as any).size_chart_table || (product as any).size_chart_url) && (
                                            <div className="pt-3 border-t" style={{ borderColor: "var(--admin-border)" }}>
                                                <p className="text-xs font-medium mb-2" style={{ color: "var(--admin-text-muted)" }}>
                                                    Size Chart
                                                </p>
                                                {(product as any).size_chart_url && (
                                                    <div className="relative w-full h-32 rounded overflow-hidden border mb-2" style={{ borderColor: "var(--admin-border)" }}>
                                                        <Image
                                                            src={(product as any).size_chart_url}
                                                            alt="Size Chart"
                                                            fill
                                                            className="object-contain"
                                                            unoptimized
                                                        />
                                                    </div>
                                                )}
                                                {(product as any).size_chart_table && Array.isArray((product as any).size_chart_table) && (product as any).size_chart_table.length > 0 && (
                                                    <div className="overflow-x-auto rounded border" style={{ borderColor: "var(--admin-border)" }}>
                                                        <table className="w-full text-xs border-collapse">
                                                            <thead>
                                                                <tr style={{ background: "var(--admin-bg)" }}>
                                                                    <th className="px-2 py-1.5 text-left font-medium border-b" style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}>
                                                                        Size
                                                                    </th>
                                                                    {((product as any).size_chart_columns || []).slice(0, 3).map((col: any) => (
                                                                        <th
                                                                            key={col.key}
                                                                            className="px-2 py-1.5 text-left font-medium border-b"
                                                                            style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                                                        >
                                                                            {col.label}
                                                                        </th>
                                                                    ))}
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {((product as any).size_chart_table || []).slice(0, 3).map((row: any, idx: number) => (
                                                                    <tr key={idx} style={{ background: idx % 2 === 0 ? "var(--admin-bg-card)" : "var(--admin-bg)" }}>
                                                                        <td className="px-2 py-1.5 border-b" style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}>
                                                                            {row.size}
                                                                        </td>
                                                                        {((product as any).size_chart_columns || []).slice(0, 3).map((col: any) => (
                                                                            <td
                                                                                key={col.key}
                                                                                className="px-2 py-1.5 border-b"
                                                                                style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                                                            >
                                                                                {row[col.key]}
                                                                            </td>
                                                                        ))}
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </table>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Variants Selection (shown when product is selected) */}
                                {isSelected && hasVariants && (
                                    <div
                                        className="mt-2 p-3 rounded-lg border space-y-2"
                                        style={{
                                            background: "var(--admin-bg)",
                                            borderColor: "var(--admin-border)",
                                        }}
                                    >
                                        <p className="text-sm font-medium mb-2" style={{ color: "var(--admin-text)" }}>
                                            Select Variant:
                                        </p>
                                        <div className="space-y-2">
                                            {/* Default variant (product base) */}
                                            <button
                                                type="button"
                                                onClick={() => handleVariantSelect(product, undefined)}
                                                className="w-full text-left p-2 rounded border transition-colors"
                                                style={{
                                                    background: "var(--admin-bg-card)",
                                                    borderColor: "var(--admin-border)",
                                                }}
                                                onMouseEnter={(e) => {
                                                    e.currentTarget.style.borderColor = "var(--admin-secondary)";
                                                    e.currentTarget.style.background = "var(--admin-bg-hover)";
                                                }}
                                                onMouseLeave={(e) => {
                                                    e.currentTarget.style.borderColor = "var(--admin-border)";
                                                    e.currentTarget.style.background = "var(--admin-bg-card)";
                                                }}
                                            >
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="font-medium text-sm" style={{ color: "var(--admin-text)" }}>
                                                            Default
                                                        </p>
                                                        <p className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                                            {formatCurrency(product.base_price)}
                                                        </p>
                                                    </div>
                                                </div>
                                            </button>

                                            {/* Product variants */}
                                            {product.variants
                                                ?.filter((v) => !v.is_deleted && v.is_available)
                                                .map((variant) => {
                                                    const variantImage = variant.image_url || product.primary_image_url;
                                                    const variantName = variant.name || `${variant.size || ""} ${variant.color || ""}`.trim() || "Default";

                                                    return (
                                                        <button
                                                            key={variant.id}
                                                            type="button"
                                                            onClick={() => handleVariantSelect(product, variant)}
                                                            className="w-full text-left p-2 rounded border transition-colors"
                                                            style={{
                                                                background: "var(--admin-bg-card)",
                                                                borderColor: "var(--admin-border)",
                                                            }}
                                                            onMouseEnter={(e) => {
                                                                e.currentTarget.style.borderColor = "var(--admin-secondary)";
                                                                e.currentTarget.style.background = "var(--admin-bg-hover)";
                                                            }}
                                                            onMouseLeave={(e) => {
                                                                e.currentTarget.style.borderColor = "var(--admin-border)";
                                                                e.currentTarget.style.background = "var(--admin-bg-card)";
                                                            }}
                                                        >
                                                            <div className="flex items-center gap-3">
                                                                {variantImage && (
                                                                    <div
                                                                        className="w-12 h-12 rounded overflow-hidden flex-shrink-0 border"
                                                                        style={{
                                                                            borderColor: "var(--admin-border)",
                                                                        }}
                                                                    >
                                                                        <Image
                                                                            src={variantImage}
                                                                            alt={variantName}
                                                                            width={48}
                                                                            height={48}
                                                                            className="w-full h-full object-cover"
                                                                            unoptimized
                                                                        />
                                                                    </div>
                                                                )}
                                                                <div className="flex-1 min-w-0">
                                                                    <p className="font-medium text-sm truncate" style={{ color: "var(--admin-text)" }}>
                                                                        {variantName}
                                                                    </p>
                                                                    <div className="flex flex-wrap items-center gap-2 mt-1">
                                                                        {variant.size && (
                                                                            <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: "var(--admin-bg)", color: "var(--admin-text-muted)" }}>
                                                                                Size: {variant.size}
                                                                            </span>
                                                                        )}
                                                                        {variant.color && (
                                                                            <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: "var(--admin-bg)", color: "var(--admin-text-muted)" }}>
                                                                                Color: {variant.color}
                                                                            </span>
                                                                        )}
                                                                        {variant.material && (
                                                                            <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: "var(--admin-bg)", color: "var(--admin-text-muted)" }}>
                                                                                {variant.material}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <div className="flex items-center gap-2 mt-1">
                                                                        <p className="text-xs font-semibold" style={{ color: "var(--admin-secondary)" }}>
                                                                            {formatCurrency(variant.price)}
                                                                        </p>
                                                                        <span className="text-xs" style={{ color: "var(--admin-text-muted)" }}>
                                                                            • Stock: {variant.stock_quantity}
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                        </div>
                                    </div>
                                )}

                                {/* No variants - direct select */}
                                {isSelected && !hasVariants && (
                                    <button
                                        type="button"
                                        onClick={() => handleVariantSelect(product, undefined)}
                                        className="w-full mt-2 px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors"
                                        style={{
                                            background: "var(--admin-secondary)",
                                        }}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.background = "var(--admin-secondary-hover)";
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.background = "var(--admin-secondary)";
                                        }}
                                    >
                                        Add to Order
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="text-center py-12 rounded-lg border" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
                    <svg
                        className="w-12 h-12 mx-auto mb-3"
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
                    <p className="text-sm font-medium mb-1" style={{ color: "var(--admin-text)" }}>
                        No products found
                    </p>
                    <p className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                        {searchQuery ? "Try a different search term" : "No active products available"}
                    </p>
                </div>
            )}
        </div>
    );
}
