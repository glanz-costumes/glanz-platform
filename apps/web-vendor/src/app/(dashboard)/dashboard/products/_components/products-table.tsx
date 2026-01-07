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
        <div className="overflow-x-auto">
            <table className="w-full border-collapse">
                <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                        <th className="w-12 px-4 py-3 text-left">
                            <input
                                type="checkbox"
                                checked={allSelected}
                                ref={(input) => {
                                    if (input) input.indeterminate = someSelected && !allSelected;
                                }}
                                onChange={(e) => onSelectAll(e.target.checked)}
                                className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Product
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Status
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Inventory
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Category
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Price
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                            Updated
                        </th>
                        <th className="w-12 px-4 py-3 text-left"></th>
                    </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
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
                                className={`hover:bg-gray-50 transition-colors ${isSelected ? "bg-blue-50" : ""}`}
                                style={{ height: "56px" }}
                            >
                                {/* Checkbox */}
                                <td className="px-4 py-3 align-middle">
                                    <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => onSelectProduct(product.id)}
                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                    />
                                </td>

                                {/* Product */}
                                <td className="px-4 py-3 align-middle">
                                    <div className="flex items-center gap-3 min-w-0">
                                        {/* Thumbnail */}
                                        <div className="relative w-10 h-10 rounded-md overflow-hidden bg-gray-100 flex-shrink-0">
                                            {product.primary_image_url ? (
                                                <img
                                                    src={product.primary_image_url}
                                                    alt={product.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center text-xs font-medium text-gray-400">
                                                    {product.name.charAt(0).toUpperCase()}
                                                </div>
                                            )}
                                        </div>

                                        {/* Name and SKU */}
                                        <div className="min-w-0 flex-1">
                                            <div className="font-medium text-sm text-gray-900 truncate">{product.name}</div>
                                            {product.variants && product.variants.length > 0 && (
                                                <div className="text-xs text-gray-500 mt-0.5">
                                                    {product.variants.length} variant{product.variants.length > 1 ? "s" : ""}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </td>

                                {/* Status */}
                                <td className="px-4 py-3 align-middle">
                                    <span
                                        className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                                            product.is_active
                                                ? "bg-green-100 text-green-800"
                                                : "bg-gray-100 text-gray-800"
                                        }`}
                                    >
                                        {product.is_active ? "Active" : "Draft"}
                                    </span>
                                </td>

                                {/* Inventory */}
                                <td className="px-4 py-3 align-middle">
                                    {product.track_inventory ? (
                                        <div className="text-sm">
                                            {isOutOfStock ? (
                                                <span className="text-red-600 font-medium">Out of stock</span>
                                            ) : isLowStock ? (
                                                <span className="text-amber-600">
                                                    Low stock ({product.total_stock || 0})
                                                </span>
                                            ) : (
                                                <span className="text-gray-900">In stock: {product.total_stock || 0}</span>
                                            )}
                                        </div>
                                    ) : (
                                        <span className="text-sm text-gray-500">Always available</span>
                                    )}
                                </td>

                                {/* Category */}
                                <td className="px-4 py-3 align-middle">
                                    <span className="text-sm text-gray-900">
                                        {product.category?.name || "Uncategorized"}
                                    </span>
                                </td>

                                {/* Price */}
                                <td className="px-4 py-3 align-middle">
                                    <span className="text-sm font-medium text-gray-900">
                                        {formatCurrency(product.base_price)}
                                    </span>
                                </td>

                                {/* Updated */}
                                <td className="px-4 py-3 align-middle">
                                    <span className="text-sm text-gray-500">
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

    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener("mousedown", handleClickOutside);
        }

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [isOpen]);

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-1 rounded-md hover:bg-gray-100 transition-colors"
                aria-label="Actions"
            >
                <svg className="w-5 h-5 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                </svg>
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-1 w-48 rounded-md shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20">
                    <div className="py-1">
                        <button
                            onClick={() => {
                                onEdit();
                                setIsOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        >
                            Edit
                        </button>
                        {product.track_inventory && (
                            <button
                                onClick={() => {
                                    onStockManage();
                                    setIsOpen(false);
                                }}
                                className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                            >
                                Manage stock
                            </button>
                        )}
                        <button
                            onClick={() => {
                                onStatusToggle();
                                setIsOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        >
                            {product.is_active ? "Set inactive" : "Set active"}
                        </button>
                        <div className="border-t border-gray-100 my-1" />
                        <button
                            onClick={() => {
                                onDelete();
                                setIsOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                        >
                            Delete
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

