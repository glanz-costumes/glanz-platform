"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { Product } from "@/stores/use-products-store";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ProductsTableProps {
    products: Product[];
    selectedProducts: Set<string>;
    onSelectProduct: (id: string) => void;
    onSelectAll: (selected: boolean) => void;
    onEdit: (id: string) => void;
    onPrefetchDetail: (id: string) => void;
    onDelete: (id: string) => void;
    onStatusToggle: (product: Product) => void;
    onStockManage: (product: Product) => void;
    formatCurrency: (n: number) => string;
    formatDate: (date: string | Date) => string;
    updatingProductId?: string | null;
}

export const ProductsTable = React.memo(function ProductsTable({
    products,
    selectedProducts,
    onSelectProduct,
    onSelectAll,
    onEdit,
    onPrefetchDetail,
    onDelete,
    onStatusToggle,
    onStockManage,
    formatCurrency,
    formatDate,
    updatingProductId,
}: ProductsTableProps) {
    const allSelected = products.length > 0 && products.every((p) => selectedProducts.has(p.id));
    const someSelected = products.some((p) => selectedProducts.has(p.id));

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead className="w-12">
                        <input
                            type="checkbox"
                            checked={allSelected}
                            ref={(input) => {
                                if (input) input.indeterminate = someSelected && !allSelected;
                            }}
                            onChange={(e) => onSelectAll(e.target.checked)}
                            className="w-4 h-4 rounded border-input"
                        />
                    </TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Listing</TableHead>
                    <TableHead>Inventory</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="w-[150px]"></TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                    {products.map((product) => {
                        const variantStock = (product.variants || []).reduce(
                            (sum, variant) => sum + (variant.stock_quantity || 0),
                            0
                        );
                        const hasVariantInventory = (product.variants?.length ?? 0) > 0;
                        const effectiveStock = hasVariantInventory
                            ? variantStock
                            : (product.total_stock || 0);
                        const isSelected = selectedProducts.has(product.id);
                        const isOutOfStock = product.track_inventory && effectiveStock === 0;
                        const isLowStock =
                            product.track_inventory &&
                            product.low_stock_threshold &&
                            effectiveStock > 0 &&
                            effectiveStock <= product.low_stock_threshold;
                        const isUpdating = updatingProductId === product.id;

                        return (
                            <TableRow
                                key={product.id}
                                data-state={isSelected ? "selected" : undefined}
                                className={isSelected ? "bg-secondary/50" : ""}
                            >
                                {/* Checkbox */}
                                <TableCell>
                                    <Checkbox
                                        checked={isSelected}
                                        onCheckedChange={() => onSelectProduct(product.id)}
                                    />
                                </TableCell>

                                {/* Product */}
                                <TableCell>
                                    <div className="flex items-center gap-3 min-w-0 py-1">
                                        {/* Thumbnail with fallback */}
                                        <div className="relative w-12 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-muted border">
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
                                                            sizes="64px"
                                                            unoptimized
                                                        />
                                                    );
                                                }
                                                return (
                                                    <div className="w-full h-full flex items-center justify-center text-xs font-medium text-muted-foreground">
                                                        {product.name.charAt(0).toUpperCase()}
                                                    </div>
                                                );
                                            })()}
                                        </div>

                                        {/* Name and SKU */}
                                        <div className="min-w-0 flex-1">
                                            <Link
                                                href={`/dashboard/products/${product.id}`}
                                                prefetch
                                                className="font-medium text-sm truncate hover:underline block"
                                                onClick={(e) => e.stopPropagation()}
                                                onMouseEnter={() => onPrefetchDetail(product.id)}
                                                onFocus={() => onPrefetchDetail(product.id)}
                                                onTouchStart={() => onPrefetchDetail(product.id)}
                                            >
                                                {product.name}
                                            </Link>
                                            <div className="flex flex-wrap gap-x-2 gap-y-0.5 mt-0.5 text-[10px] uppercase font-bold tracking-tight text-muted-foreground">
                                                {product.material && <span>{product.material}</span>}
                                                {product.style && <span>• {product.style}</span>}
                                            </div>
                                            <div className="text-[10px] mt-0.5 text-muted-foreground">
                                                Variants: {product.variants?.length ?? 0}
                                            </div>
                                        </div>
                                    </div>
                                </TableCell>

                                {/* Listing & Status */}
                                <TableCell>
                                    <div className="space-y-1">
                                        <Badge
                                            className="h-6 px-2.5 text-[11px] font-medium rounded-full"
                                            style={{
                                                background: product.is_active ? "#18181b" : "var(--admin-bg)",
                                                color: product.is_active ? "#fff" : "var(--admin-text-muted)",
                                                borderColor: "transparent",
                                            }}
                                        >
                                            {product.is_active ? "Active" : "Draft"}
                                        </Badge>
                                        <div className="text-[10px] font-medium text-muted-foreground capitalize">
                                            {product.listing_mode === "split_by_color" ? "Split Mode" : "Single Mode"}
                                        </div>
                                    </div>
                                </TableCell>

                                {/* Inventory */}
                                <TableCell>
                                    {product.track_inventory ? (
                                        <div className="text-sm min-h-[32px] flex items-center">
                                            {isUpdating ? (
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <div className="w-3 h-3 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                                                    <span className="text-[10px] font-medium">Syncing...</span>
                                                </div>
                                            ) : isOutOfStock ? (
                                                <Badge variant="destructive">Out of stock</Badge>
                                            ) : isLowStock ? (
                                                <Badge variant="outline" className="border-yellow-500 text-yellow-700">
                                                    Low stock ({effectiveStock})
                                                </Badge>
                                            ) : (
                                                <span className="font-medium">In stock: {effectiveStock}</span>
                                            )}
                                        </div>
                                    ) : (
                                        <span className="text-sm text-muted-foreground">Always available</span>
                                    )}
                                </TableCell>

                                {/* Category */}
                                <TableCell>
                                    <div className="space-y-0.5">
                                        <div className="text-sm font-medium">{product.category?.name || "Uncategorized"}</div>
                                        <div className="text-xs font-medium">{formatCurrency(product.base_price)}</div>
                                    </div>
                                </TableCell>

                                {/* Updated */}
                                <TableCell>
                                    <span className="text-sm text-muted-foreground">
                                        {product.updated_at ? formatDate(product.updated_at) : "—"}
                                    </span>
                                </TableCell>

                                {/* Actions */}
                                <TableCell>
                                    <div className="flex items-center justify-end gap-1">
                                        <button
                                            className="px-3 py-1.5 text-xs rounded-lg border transition-colors hover:bg-accent"
                                            style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                            onMouseEnter={() => onPrefetchDetail(product.id)}
                                            onFocus={() => onPrefetchDetail(product.id)}
                                            onTouchStart={() => onPrefetchDetail(product.id)}
                                            onClick={() => onEdit(product.id)}
                                        >
                                            Edit
                                        </button>
                                        {product.track_inventory === true && (
                                            <button
                                                className="px-3 py-1.5 text-xs rounded-lg border transition-colors hover:bg-accent"
                                                style={{ borderColor: "var(--admin-border)", color: "var(--admin-text)" }}
                                                onClick={() => onStockManage(product)}
                                            >
                                                Stock
                                            </button>
                                        )}
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <button
                                                    className="p-1 rounded-md transition-colors hover:bg-accent"
                                                    aria-label="Actions"
                                                >
                                                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                                                    </svg>
                                                </button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem
                                                    onClick={() => {
                                                        onStatusToggle(product);
                                                    }}
                                                >
                                                    {product.is_active ? "Set inactive" : "Set active"}
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    variant="destructive"
                                                    onClick={() => {
                                                        onDelete(product.id);
                                                    }}
                                                >
                                                    Delete
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </TableCell>
                            </TableRow>
                        );
                    })}
            </TableBody>
        </Table>
    );
});

