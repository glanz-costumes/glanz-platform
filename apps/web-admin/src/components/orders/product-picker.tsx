/**
 * Product Picker Component
 * Searchable product selection with images and variant selection
 * Adapted for web-admin from web-vendor
 */

"use client";

import * as React from "react";
import Image from "next/image";

export interface ProductVariant {
    id: string;
    name: string;
    size: string | null;
    color: string | null;
    price: number;
    compare_at_price: number | null;
    image_url: string | null;
    stock_quantity: number | null;
    is_available?: boolean;
    color_id?: string | null;
}

export interface Product {
    id: string;
    name: string;
    base_price: number;
    compare_at_price: number | null;
    primary_image_url: string | null;
    image_urls?: string[] | null;
    short_description?: string | null;
    description?: string | null;
    total_stock?: number;
    variants: ProductVariant[];
    low_stock_threshold?: number | null;
    colors?: Array<{
        id: string;
        color_name: string;
        images: Array<{
            image_url: string;
        }>;
    }>;
    vendor: {
        id: string;
        store_name: string;
    };
}

interface ProductPickerProps {
    products: Product[];
    isLoading?: boolean;
    onSelectProduct: (product: Product, variant?: ProductVariant) => void;
}

export function ProductPicker({ products, isLoading = false, onSelectProduct }: ProductPickerProps) {
    const [searchQuery, setSearchQuery] = React.useState("");
    const [selectedProductId, setSelectedProductId] = React.useState<string | null>(null);

    const filteredProducts = React.useMemo(() => {
        if (!searchQuery.trim()) return products;
        const query = searchQuery.trim().toLowerCase();
        return products.filter((product) => 
            product.name.toLowerCase().includes(query) || 
            product.vendor.store_name.toLowerCase().includes(query)
        );
    }, [searchQuery, products]);

    const handleProductSelect = (product: Product) => {
        setSelectedProductId(product.id === selectedProductId ? null : product.id);
    };

    const handleVariantSelect = (product: Product, variant?: ProductVariant) => {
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
                    className="w-full pl-10 pr-3 py-2 rounded-lg text-sm transition-all"
                    style={{
                        background: "var(--admin-bg)",
                        border: "1px solid var(--admin-border)",
                        color: "var(--admin-text)",
                    }}
                    onFocus={(e) => {
                        e.target.style.borderColor = "var(--admin-secondary)";
                        e.target.style.outline = "none";
                        e.target.style.boxShadow = "0 0 0 2px var(--admin-secondary-light)";
                    }}
                    onBlur={(e) => {
                        e.target.style.borderColor = "var(--admin-border)";
                        e.target.style.boxShadow = "none";
                    }}
                />
            </div>

            {/* Products Grid */}
            {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <div
                            key={i}
                            className="animate-pulse rounded-xl border p-4"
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
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[500px] overflow-y-auto p-1 custom-scrollbar">
                    {filteredProducts.map((product) => {
                        const hasVariants = product.variants && product.variants.length > 0;
                        const isSelected = selectedProductId === product.id;
                        
                        // Robust image fallback: 
                        // 1. primary_image_url
                        // 2. first image in image_urls
                        // 3. first image from any color
                        // 4. null
                        const firstColorImage = product.colors?.[0]?.images?.[0]?.image_url;
                        const productImage = product.primary_image_url || 
                                           (product.image_urls && product.image_urls.length > 0 ? product.image_urls[0] : null) ||
                                           firstColorImage;

                        return (
                            <div key={product.id} className="space-y-2">
                                {/* Product Card */}
                                <button
                                    type="button"
                                    onClick={() => handleProductSelect(product)}
                                    className="w-full text-left rounded-xl border p-4 transition-all duration-300"
                                    style={{
                                        background: isSelected ? "var(--admin-secondary-light)" : "var(--admin-bg-card)",
                                        borderColor: isSelected ? "var(--admin-secondary)" : "var(--admin-border)",
                                        borderWidth: isSelected ? "2px" : "1px",
                                        boxShadow: isSelected ? "var(--admin-shadow-md)" : "var(--admin-shadow-sm)",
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
                                                            strokeWidth={1.5}
                                                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                                                        />
                                                    </svg>
                                                </div>
                                            )}
                                        </div>

                                        {/* Product Details */}
                                        <div className="flex-1 min-w-0">
                                            <h3
                                                className="font-medium mb-1 truncate text-sm"
                                                style={{
                                                    color: isSelected ? "var(--admin-secondary-dark)" : "var(--admin-text)",
                                                }}
                                            >
                                                {product.name}
                                            </h3>
                                            <p className="text-base font-bold mb-1" style={{ color: "var(--admin-secondary)" }}>
                                                {formatCurrency(product.base_price)}
                                            </p>
                                            <div className="flex items-center gap-2">
                                                <p className="text-[10px] font-medium px-1.5 py-0.5 rounded" style={{ background: "var(--admin-bg)", color: "var(--admin-text-muted)" }}>
                                                    {hasVariants ? `${product.variants.length} Variants` : "No Variants"}
                                                </p>
                                                {(() => {
                                                    const stock = product.total_stock || 0;
                                                    const isOutOfStock = stock === 0;
                                                    const isLowStock = !isOutOfStock && stock <= (product.low_stock_threshold || 5);
                                                    
                                                    if (isOutOfStock) {
                                                        return (
                                                            <p className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700">
                                                                Out of Stock
                                                            </p>
                                                        );
                                                    }
                                                    if (isLowStock) {
                                                        return (
                                                            <p className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700">
                                                                Low Stock ({stock})
                                                            </p>
                                                        );
                                                    }
                                                    return (
                                                        <p className="text-[10px] font-medium px-1.5 py-0.5 rounded" style={{ background: "var(--admin-bg)", color: "var(--admin-text-muted)" }}>
                                                            Stock: {stock}
                                                        </p>
                                                    );
                                                })()}
                                            </div>
                                        </div>

                                        {/* Selection Indicator */}
                                        {isSelected && (
                                            <div className="flex-shrink-0">
                                                <div
                                                    className="w-6 h-6 rounded-full flex items-center justify-center shadow-sm"
                                                    style={{
                                                        background: "var(--admin-secondary)",
                                                    }}
                                                >
                                                    <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                                    </svg>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </button>

                                {/* Variants Selection (shown when product is selected) */}
                                {isSelected && (
                                    <div
                                        className="mt-2 p-3 rounded-xl border space-y-2 animate-in fade-in slide-in-from-top-2 duration-200"
                                        style={{
                                            background: "var(--admin-bg-hover)",
                                            borderColor: "var(--admin-border)",
                                        }}
                                    >
                                        <p className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: "var(--admin-text-muted)" }}>
                                            Select Variant:
                                        </p>
                                        <div className="space-y-2">
                                            {/* Default variant (product base) - only if no variants or to explicitly select base */}
                                            {!hasVariants && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleVariantSelect(product)}
                                                    className="w-full text-left p-3 rounded-lg border transition-all hover:scale-[1.01]"
                                                    style={{
                                                        background: "var(--admin-bg-card)",
                                                        borderColor: "var(--admin-border)",
                                                    }}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-medium text-sm">Add standard product</span>
                                                        <span className="font-bold" style={{ color: "var(--admin-secondary)" }}>
                                                            {formatCurrency(product.base_price)}
                                                        </span>
                                                    </div>
                                                </button>
                                            )}

                                            {/* Product variants */}
                                             {hasVariants && product.variants.map((variant) => {
                                                // Find color-specific image if variant has color_id or color name
                                                const variantColor = product.colors?.find(c => 
                                                    (variant.color_id && c.id === variant.color_id) || 
                                                    (variant.color && c.color_name.toLowerCase() === variant.color.toLowerCase())
                                                );
                                                const variantColorImages = variantColor?.images;
                                                const colorImage = variantColorImages && variantColorImages.length > 0 
                                                    ? variantColorImages[0].image_url 
                                                    : null;

                                                // Image resolution: 
                                                // 1. variant.image_url
                                                // 2. colorImage (from product_color_images)
                                                // 3. product.primary_image_url
                                                // 4. next fallback (image_urls[0])
                                                const variantImage = variant.image_url || 
                                                                    colorImage || 
                                                                    product.primary_image_url || 
                                                                    (product.image_urls && product.image_urls.length > 0 ? product.image_urls[0] : null);
                                                
                                                // Construction of variant name: prioritize explicit labels over generic "Variant X" names
                                                const variantLabel = [
                                                    variant.size ? `Size: ${variant.size}` : null,
                                                    variant.color ? `Color: ${variant.color}` : null
                                                ].filter(Boolean).join(" | ");

                                                // If name is just "Variant X" or "Standard", use the label instead
                                                const isGenericName = !variant.name || 
                                                                    variant.name.toLowerCase().startsWith("variant") || 
                                                                    variant.name.toLowerCase() === "standard";
                                                
                                                const variantName = isGenericName ? (variantLabel || "Standard Variant") : `${variant.name} (${variantLabel})`;

                                                return (
                                                    <button
                                                        key={variant.id}
                                                        type="button"
                                                        onClick={() => handleVariantSelect(product, variant)}
                                                        className="w-full text-left p-2.5 rounded-lg border transition-all hover:scale-[1.01] flex items-center gap-3"
                                                        style={{
                                                            background: "var(--admin-bg-card)",
                                                            borderColor: "var(--admin-border)",
                                                        }}
                                                    >
                                                        {variantImage ? (
                                                            <div className="w-10 h-10 rounded overflow-hidden flex-shrink-0 border" style={{ borderColor: "var(--admin-border)" }}>
                                                                <Image
                                                                    src={variantImage}
                                                                    alt={variantName}
                                                                    width={40}
                                                                    height={40}
                                                                    className="w-full h-full object-cover"
                                                                    unoptimized
                                                                />
                                                            </div>
                                                        ) : (
                                                            <div className="w-10 h-10 rounded flex items-center justify-center flex-shrink-0 border bg-gray-50" style={{ borderColor: "var(--admin-border)" }}>
                                                                <svg className="w-5 h-5 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                                                </svg>
                                                            </div>
                                                        )}
                                                        <div className="flex-1 min-w-0">
                                                            <div className="flex justify-between items-start">
                                                                <p className="font-medium text-xs truncate">{variantName}</p>
                                                                <p className="font-bold text-xs" style={{ color: "var(--admin-secondary)" }}>
                                                                    {formatCurrency(variant.price)}
                                                                </p>
                                                            </div>
                                                            <div className="flex items-center gap-2 mt-0.5">
                                                                <span className="text-[10px]" style={{ color: "var(--admin-text-muted)" }}>
                                                                    Stock: {variant.stock_quantity ?? 0}
                                                                </span>
                                                                {variant.is_available === false && (
                                                                    <span className="text-[10px] text-red-500 font-medium">Out of Stock</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            ) : (
                <div className="text-center py-12 rounded-xl border border-dashed" style={{ borderColor: "var(--admin-border)", background: "var(--admin-bg-card)" }}>
                    <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center mx-auto mb-3">
                        <svg className="w-6 h-6 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                        </svg>
                    </div>
                    <p className="text-sm font-medium" style={{ color: "var(--admin-text)" }}>No products found</p>
                    <p className="text-xs mt-1" style={{ color: "var(--admin-text-muted)" }}>Try a different search term or vendor</p>
                </div>
            )}
        </div>
    );
}
