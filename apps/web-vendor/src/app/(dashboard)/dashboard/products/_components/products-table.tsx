"use client";

import * as React from "react";
import { Product } from "@/stores/use-products-store";

interface ProductsTableProps {
    products: Product[];
    selectedProducts: Set<string>;
    onSelectProduct: (id: string) => void;
    onSelectAll: (selected: boolean) => void;
    onEdit: (id: string) => void;
    onDelete: (id: string) => void;
    onStatusToggle: (product: Product) => void;
    onStockManage: (product: Product) => void;
    formatCurrency: (n: number) => string;
    formatDate: (date: string | Date) => string;
}

export function ProductsTable({
    products,
    selectedProducts,
    onSelectProduct,
    onSelectAll,
    onEdit,
    onDelete,
    onStatusToggle,
    onStockManage,
    formatCurrency,
    formatDate,
}: ProductsTableProps) {
    const allSelected = products.length > 0 && products.every((p) => selectedProducts.has(p.id));
    const someSelected = products.some((p) => selectedProducts.has(p.id));

    return (
        <div className="overflow-x-auto overflow-y-visible">
            <table className="w-full border-collapse">
                <thead>
                    <tr
                        className="border-b"
                        style={{
                            borderColor: "var(--admin-border)",
                            background: "var(--admin-bg)",
                        }}
                    >
                        <th className="w-12 px-4 py-3 text-left">
                            <input
                                type="checkbox"
                                checked={allSelected}
                                ref={(input) => {
                                    if (input) input.indeterminate = someSelected && !allSelected;
                                }}
                                onChange={(e) => onSelectAll(e.target.checked)}
                                className="w-4 h-4 rounded"
                                style={{
                                    borderColor: "var(--admin-border)",
                                    color: "var(--admin-secondary)",
                                }}
                            />
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                            Product
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                            Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                            Inventory
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                            Category
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                            Price
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--admin-text-muted)" }}>
                            Updated
                        </th>
                        <th className="w-12 px-4 py-3 text-left"></th>
                    </tr>
                </thead>
                <tbody
                    className="divide-y"
                    style={{
                        background: "var(--admin-bg-card)",
                        borderColor: "var(--admin-border)",
                    }}
                >
                    {products.map((product) => {
                        const isSelected = selectedProducts.has(product.id);
                        const isOutOfStock = product.track_inventory && (product.total_stock || 0) === 0;
                        const isLowStock =
                            product.track_inventory &&
                            product.low_stock_threshold &&
                            product.total_stock !== null &&
                            product.total_stock > 0 &&
                            product.total_stock <= product.low_stock_threshold;

                        return (
                            <tr
                                key={product.id}
                                className="transition-colors"
                                style={{
                                    height: "56px",
                                    background: isSelected ? "var(--admin-secondary-light)" : "var(--admin-bg-card)",
                                }}
                                onMouseEnter={(e) => {
                                    if (!isSelected) {
                                        e.currentTarget.style.background = "var(--admin-bg-hover)";
                                    }
                                }}
                                onMouseLeave={(e) => {
                                    if (!isSelected) {
                                        e.currentTarget.style.background = "var(--admin-bg-card)";
                                    }
                                }}
                            >
                                {/* Checkbox */}
                                <td className="px-4 py-3 align-middle">
                                    <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => onSelectProduct(product.id)}
                                        className="w-4 h-4 rounded"
                                        style={{
                                            borderColor: "var(--admin-border)",
                                            color: "var(--admin-secondary)",
                                        }}
                                    />
                                </td>

                                {/* Product */}
                                <td className="px-4 py-3 align-middle">
                                    <div className="flex items-center gap-3 min-w-0">
                                        {/* Thumbnail */}
                                        <div
                                            className="relative w-10 h-10 rounded-md overflow-hidden flex-shrink-0"
                                            style={{ background: "var(--admin-bg)" }}
                                        >
                                            {product.primary_image_url ? (
                                                <img
                                                    src={product.primary_image_url}
                                                    alt={product.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div
                                                    className="w-full h-full flex items-center justify-center text-xs font-medium"
                                                    style={{ color: "var(--admin-text-muted)" }}
                                                >
                                                    {product.name.charAt(0).toUpperCase()}
                                                </div>
                                            )}
                                        </div>

                                        {/* Name and SKU */}
                                        <div className="min-w-0 flex-1">
                                            <div className="font-medium text-sm truncate" style={{ color: "var(--admin-text)" }}>
                                                {product.name}
                                            </div>
                                            {product.variants && product.variants.length > 0 && (
                                                <div className="text-xs mt-0.5" style={{ color: "var(--admin-text-muted)" }}>
                                                    {product.variants.length} variant{product.variants.length > 1 ? "s" : ""}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </td>

                                {/* Status */}
                                <td className="px-4 py-3 align-middle">
                                    <span
                                        className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium"
                                        style={{
                                            background: product.is_active ? "var(--admin-success-light)" : "var(--admin-bg)",
                                            color: product.is_active ? "var(--admin-success-dark)" : "var(--admin-text-muted)",
                                        }}
                                    >
                                        {product.is_active ? "Active" : "Draft"}
                                    </span>
                                </td>

                                {/* Inventory */}
                                <td className="px-4 py-3 align-middle">
                                    {product.track_inventory ? (
                                        <div className="text-sm">
                                            {isOutOfStock ? (
                                                <span className="font-medium" style={{ color: "var(--admin-accent)" }}>
                                                    Out of stock
                                                </span>
                                            ) : isLowStock ? (
                                                <span style={{ color: "var(--admin-warning)" }}>
                                                    Low stock ({product.total_stock || 0})
                                                </span>
                                            ) : (
                                                <span style={{ color: "var(--admin-text)" }}>
                                                    In stock: {product.total_stock || 0}
                                                </span>
                                            )}
                                        </div>
                                    ) : (
                                        <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                            Always available
                                        </span>
                                    )}
                                </td>

                                {/* Category */}
                                <td className="px-4 py-3 align-middle">
                                    <span className="text-sm" style={{ color: "var(--admin-text)" }}>
                                        {product.category?.name || "Uncategorized"}
                                    </span>
                                </td>

                                {/* Price */}
                                <td className="px-4 py-3 align-middle">
                                    <span className="text-sm font-medium" style={{ color: "var(--admin-text)" }}>
                                        {formatCurrency(product.base_price)}
                                    </span>
                                </td>

                                {/* Updated */}
                                <td className="px-4 py-3 align-middle">
                                    <span className="text-sm" style={{ color: "var(--admin-text-muted)" }}>
                                        {product.updated_at ? formatDate(product.updated_at) : "—"}
                                    </span>
                                </td>

                                {/* Actions */}
                                <td className="px-4 py-3 align-middle">
                                    <ProductActionsMenu
                                        product={product}
                                        onEdit={() => onEdit(product.id)}
                                        onDelete={() => onDelete(product.id)}
                                        onStatusToggle={() => onStatusToggle(product)}
                                        onStockManage={() => onStockManage(product)}
                                    />
                                </td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
        </div>
    );
}

// Actions Menu Component
function ProductActionsMenu({
    product,
    onEdit,
    onDelete,
    onStatusToggle,
    onStockManage,
}: {
    product: Product;
    onEdit: () => void;
    onDelete: () => void;
    onStatusToggle: () => void;
    onStockManage: () => void;
}) {
    const [isOpen, setIsOpen] = React.useState(false);
    const menuRef = React.useRef<HTMLDivElement>(null);
    const buttonRef = React.useRef<HTMLButtonElement>(null);
    const [menuPosition, setMenuPosition] = React.useState<"bottom" | "top">("bottom");

    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
            
            // Calculate position to prevent going off-screen
            if (buttonRef.current) {
                const rect = buttonRef.current.getBoundingClientRect();
                const spaceBelow = window.innerHeight - rect.bottom;
                const spaceAbove = rect.top;
                // If there's less than 200px below, show menu above
                setMenuPosition(spaceBelow < 200 && spaceAbove > spaceBelow ? "top" : "bottom");
            }
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isOpen]);

    return (
        <div className="relative" ref={menuRef}>
            <button
                ref={buttonRef}
                onClick={() => setIsOpen(!isOpen)}
                className="p-1 rounded-md transition-colors"
                style={{
                    color: "var(--admin-text-muted)",
                }}
                onMouseEnter={(e) => {
                    e.currentTarget.style.background = "var(--admin-bg-hover)";
                }}
                onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                }}
                aria-label="Actions"
            >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                </svg>
            </button>

            {isOpen && (
                <div
                    className={`absolute right-0 w-48 rounded-md shadow-lg z-[100] ${
                        menuPosition === "top" ? "bottom-full mb-1" : "top-full mt-1"
                    }`}
                    style={{
                        background: "var(--admin-bg-card)",
                        boxShadow: "var(--admin-shadow-lg)",
                        border: "1px solid var(--admin-border)",
                    }}
                >
                    <div className="py-1">
                        <button
                            onClick={() => {
                                onEdit();
                                setIsOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm transition-colors"
                            style={{ color: "var(--admin-text)" }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = "var(--admin-bg-hover)";
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = "transparent";
                            }}
                        >
                            Edit
                        </button>
                        {product.track_inventory === true && (
                            <button
                                onClick={() => {
                                    onStockManage();
                                    setIsOpen(false);
                                }}
                                className="w-full text-left px-4 py-2 text-sm transition-colors"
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
                                setIsOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm transition-colors"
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
                                setIsOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm transition-colors"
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
    );
}

